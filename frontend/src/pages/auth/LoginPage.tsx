import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card, Input } from '@/components/ui';

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [requires2fa, setRequires2fa] = useState(false);
  const [otpHint, setOtpHint] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await login(email, password, requires2fa ? otp : undefined);
      if (res.requires2fa) {
        setRequires2fa(true);
        setOtpHint(res.demoOtpHint);
        toast('Enter the 6-digit 2FA verification code.', 'info');
        return;
      }
      toast('Signed in successfully.', 'success');
      navigate('/');
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Login failed. Check your credentials.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white mb-3">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">ExamPulse</h1>
          <p className="text-sm text-slate-500 mt-1">Online Examination Management System</p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Email Address</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {requires2fa && (
              <div>
                <label className="block text-sm font-medium mb-1">2FA Verification Code</label>
                <Input
                  type="text"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="6-digit OTP"
                />
                {otpHint && <p className="text-xs text-primary mt-1">Local dev OTP: {otpHint}</p>}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : requires2fa ? 'Verify & Sign In' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
            <Link to="/register" className="text-primary hover:underline font-medium">
              Student Registration
            </Link>
            <Link to="/verify-certificate" className="inline-flex items-center gap-1 hover:underline">
              <ShieldCheck className="h-3.5 w-3.5" /> Verify Certificate
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
