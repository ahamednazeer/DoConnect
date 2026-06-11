'use client';

import { useState } from 'react';
import MarkdownEditor from './MarkdownEditor';
import { LoadingButton } from './LoadingSpinner';
import toast from 'react-hot-toast';

interface AnswerFormProps {
  questionId: string;
  onSuccess?: () => void;
  initialData?: {
    id?: string;
    content: string;
  };
  isEdit?: boolean;
}

export default function AnswerForm({
  questionId,
  onSuccess,
  initialData,
  isEdit = false,
}: AnswerFormProps) {
  const [content, setContent] = useState(initialData?.content || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      toast.error('Answer content is required');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/answers/${initialData?.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/answers`;

      const response = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          questionId: isEdit ? undefined : questionId,
          content,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(isEdit ? 'Answer updated!' : 'Answer submitted for approval!');
        setContent('');
        if (onSuccess) onSuccess();
      } else {
        toast.error(data.message || data.error?.message || 'Failed to submit answer');
      }
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Failed to submit answer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">Your Answer</label>
        <MarkdownEditor value={content} onChange={setContent} minHeight="250px" />
      </div>

      <div className="flex gap-3">
        <LoadingButton loading={loading}>
          {isEdit ? 'Update Answer' : 'Submit Answer'}
        </LoadingButton>
        {isEdit && (
          <button
            type="button"
            onClick={() => onSuccess && onSuccess()}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
