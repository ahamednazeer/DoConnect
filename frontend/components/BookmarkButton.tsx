'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/api';

const BookmarkIcon = ({ filled, size = 20 }: { filled?: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} 
    stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
  </svg>
);

interface BookmarkButtonProps {
  questionId: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function BookmarkButton({ questionId, size = 'md', showLabel = false }: BookmarkButtonProps) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkBookmarked();
  }, [questionId]);

  const checkBookmarked = async () => {
    try {
      const response: any = await api.isBookmarked(questionId);
      setIsBookmarked(response.isBookmarked);
    } catch (error) {
      console.error('Failed to check bookmark status:', error);
    }
  };

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (loading) return;
    setLoading(true);

    try {
      if (isBookmarked) {
        await api.removeBookmark(questionId);
        setIsBookmarked(false);
      } else {
        await api.createBookmark(questionId);
        setIsBookmarked(true);
      }
    } catch (error: any) {
      console.error('Failed to toggle bookmark:', error);
      alert(error.response?.data?.message || 'Failed to update bookmark');
    } finally {
      setLoading(false);
    }
  };

  const sizes = {
    sm: { icon: 16, padding: 'p-1.5', text: 'text-xs' },
    md: { icon: 18, padding: 'p-2', text: 'text-sm' },
    lg: { icon: 20, padding: 'p-2.5', text: 'text-base' },
  };

  const s = sizes[size];

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`${s.padding} ${s.text} flex items-center gap-2 rounded transition-colors ${
        isBookmarked
          ? 'text-[#f59e0b] hover:text-[#f59e0b]/80'
          : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
      } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
      title={isBookmarked ? 'Remove bookmark' : 'Bookmark this question'}
    >
      <BookmarkIcon filled={isBookmarked} size={s.icon} />
      {showLabel && (
        <span className="font-medium">
          {isBookmarked ? 'Saved' : 'Save'}
        </span>
      )}
    </button>
  );
}
