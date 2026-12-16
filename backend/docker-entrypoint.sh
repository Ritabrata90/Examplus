#!/usr/bin/env sh
set -eu

cd /var/www/html

mkdir -p \
  storage/app/private \
  storage/app/public \
  storage/framework/cache/data \
  storage/framework/sessions \
  storage/framework/views \
  storage/logs \
  bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache

if [ "${DB_CONNECTION:-mysql}" = "mysql" ] && [ -n "${DB_HOST:-}" ]; then
  echo "Waiting for MySQL at ${DB_HOST}:${DB_PORT:-3306}..."
  attempt=0
  until php -r '
    $host = getenv("DB_HOST");
    $port = getenv("DB_PORT") ?: "3306";
    $db   = getenv("DB_DATABASE");
    $user = getenv("DB_USERNAME");
    $pass = getenv("DB_PASSWORD");
    try {
      new PDO("mysql:host={$host};port={$port};dbname={$db}", $user, $pass, [PDO::ATTR_TIMEOUT => 3]);
      exit(0);
    } catch (Throwable $e) {
      fwrite(STDERR, $e->getMessage() . PHP_EOL);
      exit(1);
    }
  ' 2>/dev/null; do
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 30 ]; then
      echo "MySQL did not become reachable in time."
      exit 1
    fi
    sleep 2
  done
  echo "MySQL connection established."
fi

php artisan package:discover --ansi || true
php artisan storage:link --force || php artisan storage:link || true
php artisan migrate --force

USER_COUNT=$(php -r '
  require "vendor/autoload.php";
  $app = require "bootstrap/app.php";
  $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
  echo \App\Models\User::count();
' 2>/dev/null || echo "0")

if [ "$USER_COUNT" = "0" ]; then
  echo "Database has no users; running RbacSeeder and DemoDataSeeder..."
  php artisan db:seed --force
fi

php artisan config:cache
php artisan route:cache
php artisan view:cache

chown -R www-data:www-data storage bootstrap/cache

# Run scheduler and queue worker in the background
(
  while true; do
    sleep 60
    php artisan schedule:run --no-interaction >/dev/null 2>&1 || true
  done
) &

(
  while true; do
    php artisan queue:work --sleep=3 --tries=3 --max-time=3600 --no-interaction >/dev/null 2>&1 || true
    sleep 5
  done
) &

APP_PORT="${PORT:-5000}"
sed -ri "s/Listen [0-9]+/Listen ${APP_PORT}/g" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${APP_PORT}>/g" /etc/apache2/sites-available/000-default.conf

echo "Starting Apache on port ${APP_PORT}..."
exec apache2-foreground
