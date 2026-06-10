'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import api from '@/lib/api';

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const response: any = await api.getBookmarks({ limit: 50 });
      setBookmarks(response.bookmarks || []);
    } catch (error) {
      console.error('Failed to fetch bookmarks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (questionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.removeBookmark(questionId);
      setBookmarks(prev => prev.filter(b => b.questionId._id !== questionId));
    } catch (error) {
      console.error('Failed to remove bookmark:', error);
    }
  };

  const timeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    return `${months}mo ago`;
  };

  return (
    <DoConnectLayout title="Bookmarks">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd] mb-2">Saved Questions</h1>
          <p className="text-[#7aa3c8] text-sm">{bookmarks.length} bookmarked question{bookmarks.length !== 1 ? 's' : ''}</p>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="card text-center py-12">
              <div className="animate-pulse text-[#7aa3c8]">Loading bookmarks...</div>
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="card text-center py-12 space-y-4">
              <svg className="w-16 h-16 mx-auto text-[#3d6080]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                  d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-5-7 5V5z" />
              </svg>
              <div>
                <p className="text-[#7aa3c8] text-lg mb-2">No bookmarks yet</p>
                <p className="text-[#3d6080] text-sm">Save questions to read them later</p>
              </div>
              <button
                onClick={() => router.push('/questions')}
                className="btn-primary mx-auto"
              >
                Browse Questions
              </button>
            </div>
          ) : (
            bookmarks.map((bookmark) => {
              const question = bookmark.questionId;
              if (!question) return null;
              
              return (
                <button
                  key={bookmark._id}
                  onClick={() => router.push(`/questions/${question._id}`)}
                  className="w-full card hover:border-[#0ea5e9] transition-all text-left"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-chivo font-bold text-lg text-[#e8f4fd] mb-2 hover:text-[#0ea5e9] transition-colors">
                        {question.title}
                      </h3>
                      <p className="text-[#7aa3c8] text-sm mb-3 line-clamp-2">
                        {question.content}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#3d6080]">
                        <span>by {question.authorId?.username || 'Unknown'}</span>
                        <span>•</span>
                        <span>{timeAgo(question.createdAt)}</span>
                        {question.views > 0 && (
                          <>
                            <span>•</span>
                            <span>{question.views} view{question.views !== 1 ? 's' : ''}</span>
                          </>
                        )}
                        {question.tags && question.tags.length > 0 && (
                          <>
                            <span>•</span>
                            <div className="flex gap-1">
                              {question.tags.slice(0, 3).map((tag: string, i: number) => (
                                <span key={i} className="px-2 py-0.5 bg-[rgba(14,165,233,0.1)] text-[#0ea5e9] rounded">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleRemove(question._id, e)}
                      className="p-2 text-[#f59e0b] hover:text-[#f03e3e] transition-colors flex-shrink-0"
                      title="Remove bookmark"
                    >
                      <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" 
                        stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
                      </svg>
                    </button>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </DoConnectLayout>
  );
}
