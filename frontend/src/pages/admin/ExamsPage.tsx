import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, MonitorPlay, Send, BookOpen } from 'lucide-react';
import { api, ApiResponse } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { AppShell } from '@/components/layout/AppShell';
import { QuickAddSubjectForm } from '@/components/admin/QuickAddSubjectForm';
import { Badge, Button, Card, Skeleton } from '@/components/ui';
import { formatDateTime } from '@/lib/utils';

export function ExamsPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const canManageAcademics = hasPermission('academics.manage');

  const { data: academics } = useQuery({
    queryKey: ['academics-overview'],
    queryFn: async () => (await api.get<ApiResponse<any>>('/academics/overview')).data.data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-exams', selectedSubjectId],
    queryFn: async () =>
      (
        await api.get<ApiResponse<any[]>>('/exams', {
          params: { subject_id: selectedSubjectId || undefined },
        })
      ).data.data,
  });

  const publishExam = async (id: number) => {
    try {
      await api.post(`/exams/${id}/publish`);
      toast('Examination published.', 'success');
      qc.invalidateQueries({ queryKey: ['admin-exams'] });
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Cannot publish exam.', 'error');
    }
  };

  const subjects = academics?.subjects || [];
  const courses = academics?.courses || [];

  return (
    <AppShell title="Examinations">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-500">
            Manage subjects and configure examinations for your institution.
          </div>
          <Link to="/admin/exams/create">
            <Button><Plus className="h-4 w-4" /> Create Examination (Wizard)</Button>
          </Link>
        </div>

        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">Exam Subjects</h3>
              <Badge tone="sky">{subjects.length}</Badge>
            </div>
            {selectedSubjectId && (
              <button
                type="button"
                onClick={() => setSelectedSubjectId('')}
                className="text-xs text-primary hover:underline font-medium"
              >
                Show all exams
              </button>
            )}
          </div>

          {canManageAcademics && (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Add Subject for Exams
              </p>
              <QuickAddSubjectForm courses={courses} />
            </div>
          )}

          {subjects.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedSubjectId('')}
                className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                  selectedSubjectId === ''
                    ? 'bg-primary text-white border-primary'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                All Subjects
              </button>
              {subjects.map((s: any) => {
                const active = selectedSubjectId === String(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSubjectId(active ? '' : String(s.id))}
                    className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                      active
                        ? 'bg-primary text-white border-primary'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {s.name} <span className={active ? 'opacity-80' : 'text-slate-400'}>({s.code})</span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {isLoading ? (
          <Skeleton className="h-64" />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Title & Code</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Duration / Marks</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {data?.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No examinations found for this filter.
                    </td>
                  </tr>
                ) : (
                  data?.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{e.title}</p>
                        <p className="text-xs text-slate-500">{e.code} • {e.exam_questions_count} Qs</p>
                      </td>
                      <td className="px-4 py-3">
                        {e.subject?.name ? (
                          <Badge tone="indigo">{e.subject.name}</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">General</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><Badge tone="sky">{e.category}</Badge></td>
                      <td className="px-4 py-3">{e.duration_minutes} mins • {e.total_marks} Marks</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(e.starts_at)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={e.status === 'published' ? 'green' : 'amber'}>{e.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {e.status === 'draft' && (
                          <Button size="sm" onClick={() => publishExam(e.id)}>
                            <Send className="h-3.5 w-3.5" /> Publish
                          </Button>
                        )}
                        <Link to={`/admin/monitoring/${e.id}`}>
                          <Button size="sm" variant="outline"><MonitorPlay className="h-3.5 w-3.5" /> Monitor</Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
