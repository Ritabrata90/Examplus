import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api, ApiResponse } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Button, Input, Select } from '@/components/ui';

export interface SubjectItem {
  id: number;
  name: string;
  code: string;
  course_id?: number | null;
  description?: string | null;
  course?: { id: number; name: string } | null;
}

interface QuickAddSubjectFormProps {
  courses?: Array<{ id: number; name: string }>;
  onCreated?: (subject: SubjectItem) => void;
  onCancel?: () => void;
}

export function QuickAddSubjectForm({ courses = [], onCreated, onCancel }: QuickAddSubjectFormProps) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [courseId, setCourseId] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<ApiResponse<SubjectItem>>('/academics/subjects', {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        course_id: courseId ? Number(courseId) : null,
        description: description.trim() || null,
      });
      const created = res.data.data;
      toast(`Subject "${created.name}" added.`, 'success');
      setName('');
      setCode('');
      setCourseId('');
      setDescription('');
      await qc.invalidateQueries({ queryKey: ['academics-overview'] });
      onCreated?.(created);
    } catch (err: any) {
      const firstError = err?.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      toast((firstError as string) || err?.response?.data?.message || 'Failed to add subject.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <Input
          required
          placeholder="Subject Name (e.g. Data Structures)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          required
          placeholder="Subject Code (e.g. CS201)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <Select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="">Optional Course...</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <Input
          placeholder="Short description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="flex gap-2 shrink-0">
          {onCancel && (
            <Button type="button" variant="outline" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm" disabled={submitting}>
            <Plus className="h-4 w-4" />
            {submitting ? 'Adding...' : 'Add Subject'}
          </Button>
        </div>
      </div>
    </form>
  );
}
