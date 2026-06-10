'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import api from '@/lib/api';

export default function NewQuestionPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    tags: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const tags = formData.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const response: any = await api.createQuestion({
        title: formData.title,
        content: formData.content,
        tags: tags.length > 0 ? tags : undefined,
      });

      if (response.success) {
        // Store success message in sessionStorage
        const approvalStatus = response.data?.approvalStatus || 'pending';
        const questionId = response.data?.questionId;
        
        sessionStorage.setItem('questionSubmitted', JSON.stringify({
          status: approvalStatus,
          questionId: questionId,
          title: formData.title
        }));
        
        router.push('/questions');
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || 'Failed to create question';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DoConnectLayout title="Ask a Question">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd] mb-2">Ask a Question</h1>
          <p className="text-[#7aa3c8] text-sm">
            Your question will be reviewed by admins before being published
          </p>
        </div>

        <div className="card">
          {error && (
            <div className="mb-4 p-3 bg-[rgba(240,62,62,0.1)] border border-[rgba(240,62,62,0.3)] rounded-sm text-[#f03e3e] text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[#e8f4fd] text-sm font-medium mb-2">
                Question Title <span className="text-[#f03e3e]">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="input-field"
                placeholder="e.g., How do I center a div in CSS?"
                required
                minLength={1}
                maxLength={200}
              />
              <p className="text-[#3d6080] text-xs mt-1">
                Be specific and clear. {formData.title.length}/200
              </p>
            </div>

            <div>
              <label className="block text-[#e8f4fd] text-sm font-medium mb-2">
                Question Details <span className="text-[#f03e3e]">*</span>
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="textarea-field"
                placeholder="Provide detailed information about your question..."
                required
                minLength={1}
                maxLength={10000}
                rows={10}
              />
              <p className="text-[#3d6080] text-xs mt-1">
                Include all relevant details. {formData.content.length}/10000
              </p>
            </div>

            <div>
              <label className="block text-[#e8f4fd] text-sm font-medium mb-2">
                Tags (optional)
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                className="input-field"
                placeholder="e.g., javascript, react, css"
              />
              <p className="text-[#3d6080] text-xs mt-1">
                Separate tags with commas
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
              >
                {loading ? 'Submitting...' : 'Post Question'}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* Guidelines */}
        <div className="mt-6 card bg-[rgba(14,165,233,0.05)]">
          <h3 className="font-chivo font-bold text-sm text-[#e8f4fd] mb-3">Question Guidelines</h3>
          <ul className="space-y-2 text-[#7aa3c8] text-sm">
            <li>• Search for similar questions before posting</li>
            <li>• Write a clear and specific title</li>
            <li>• Provide enough context and details</li>
            <li>• Use proper formatting and code blocks if needed</li>
            <li>• Be respectful and professional</li>
            <li>• Your question will be pending until approved by an admin</li>
          </ul>
        </div>
      </div>
    </DoConnectLayout>
  );
}
