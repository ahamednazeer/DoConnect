'use client';
import { useState } from 'react';
import api from '@/lib/api';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  contentType: 'question' | 'answer' | 'comment';
  contentId: string;
}

export default function ReportModal({ isOpen, onClose, contentType, contentId }: ReportModalProps) {
  const [reason, setReason] = useState('spam');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.createReport({
        contentType,
        contentId,
        reason,
        description,
      });
      alert('Report submitted successfully. Our team will review it.');
      onClose();
      setReason('spam');
      setDescription('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-[#0a1628] border border-[#1e3a5f] rounded-sm max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-chivo font-bold text-xl text-[#e8f4fd]">Report Content</h2>
          <button
            onClick={onClose}
            className="text-[#7aa3c8] hover:text-[#e8f4fd] transition-colors"
          >
            <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-[rgba(240,62,62,0.1)] border border-[rgba(240,62,62,0.3)] rounded-sm text-[#f03e3e] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[#e8f4fd] text-sm font-medium mb-2">
              Reason for report
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-field"
              required
            >
              <option value="spam">Spam or advertising</option>
              <option value="inappropriate">Inappropriate content</option>
              <option value="harassment">Harassment or bullying</option>
              <option value="misinformation">Misinformation</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-[#e8f4fd] text-sm font-medium mb-2">
              Additional details (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field min-h-[100px] resize-y"
              placeholder="Provide more context about this report..."
              maxLength={500}
            />
            <p className="text-xs text-[#3d6080] mt-1">{description.length} / 500 characters</p>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>

        <p className="text-xs text-[#3d6080] mt-4">
          Reports are reviewed by our moderation team. False reports may result in account restrictions.
        </p>
      </div>
    </div>
  );
}
