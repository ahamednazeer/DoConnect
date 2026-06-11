'use client';

import { useState } from 'react';
import MarkdownEditor from './MarkdownEditor';
import { LoadingButton } from './LoadingSpinner';
import toast from 'react-hot-toast';

interface QuestionFormProps {
  onSuccess?: () => void;
  initialData?: {
    id?: string;
    title: string;
    content: string;
    tags: string[];
  };
  isEdit?: boolean;
}

export default function QuestionForm({ onSuccess, initialData, isEdit = false }: QuestionFormProps) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [content, setContent] = useState(initialData?.content || '');
  const [tagInput, setTagInput] = useState(initialData?.tags.join(', ') || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      toast.error('Title and content are required');
      return;
    }

    setLoading(true);

    const tags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    try {
      const token = localStorage.getItem('token');
      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/questions/${initialData?.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/questions`;

      const response = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, content, tags }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(isEdit ? 'Question updated!' : 'Question submitted for approval!');
        if (onSuccess) onSuccess();
      } else {
        toast.error(data.message || data.error?.message || 'Failed to submit question');
      }
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Failed to submit question');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What's your question?"
          className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-purple-500"
          maxLength={200}
          required
        />
        <div className="text-xs text-gray-500 mt-1">{title.length}/200 characters</div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Content</label>
        <MarkdownEditor value={content} onChange={setContent} minHeight="300px" />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Tags (comma-separated)</label>
        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          placeholder="javascript, react, typescript"
          className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-purple-500"
        />
      </div>

      <div className="flex gap-3">
        <LoadingButton loading={loading}>
          {isEdit ? 'Update Question' : 'Submit Question'}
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
