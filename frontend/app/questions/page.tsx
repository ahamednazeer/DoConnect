'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import BookmarkButton from '@/components/BookmarkButton';
import api from '@/lib/api';

interface Question {
  questionId: string;
  title: string;
  content: string;
  author: { username: string };
  tags?: string[];
  answerCount: number;
  isResolved: boolean;
  views?: number;
  createdAt: string;
}

export default function QuestionsPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchQuestions();
    
    // Check for success message from question submission
    const submittedData = sessionStorage.getItem('questionSubmitted');
    if (submittedData) {
      try {
        const data = JSON.parse(submittedData);
        if (data.status === 'pending') {
          setSuccessMessage('Your question has been submitted and is pending admin approval. You\'ll be notified once it\'s reviewed.');
        } else if (data.status === 'approved') {
          setSuccessMessage('Your question has been posted successfully!');
        }
        sessionStorage.removeItem('questionSubmitted');
      } catch (e) {
        console.error('Error parsing submitted question data:', e);
      }
    }
  }, [page]);

  // Auto-hide success message after 10 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const response: any = await api.getQuestions({ page, limit: 20 });
      if (response.success) {
        setQuestions(response.data.questions);
        setHasMore(response.data.pagination.hasNext);
      }
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchQuestions();
      return;
    }

    setSearching(true);
    try {
      const response: any = await api.searchQuestions(searchQuery);
      if (response.success) {
        setQuestions(response.data.questions);
        setHasMore(false);
      }
    } catch (error) {
      console.error('Failed to search questions:', error);
    } finally {
      setSearching(false);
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
    <DoConnectLayout title="All Questions">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Success Message */}
        {successMessage && (
          <div className="card bg-[rgba(0,217,126,0.1)] border-l-4 border-[#00d97e]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-[#00d97e] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-[#00d97e] font-medium">{successMessage}</p>
                  <p className="text-[#7aa3c8] text-sm mt-1">
                    Check the <button onClick={() => router.push('/dashboard')} className="text-[#0ea5e9] hover:underline">dashboard</button> to see your pending questions.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSuccessMessage(null)}
                className="text-[#7aa3c8] hover:text-[#e8f4fd] transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd]">All Questions</h1>
            <p className="text-[#7aa3c8] text-sm mt-1">Browse all community questions</p>
          </div>
          <button
            onClick={() => router.push('/questions/new')}
            className="btn-primary flex items-center gap-2"
          >
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M12 5v14m-7-7h14" />
            </svg>
            Ask Question
          </button>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="card">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions..."
              className="input-field flex-1"
              maxLength={500}
            />
            <button
              type="submit"
              disabled={searching}
              className="btn-primary whitespace-nowrap"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  fetchQuestions();
                }}
                className="btn-secondary"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {/* Questions List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-pulse text-[#7aa3c8]">Loading questions...</div>
          </div>
        ) : questions.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-[#7aa3c8] mb-4">
              {searchQuery ? 'No questions found matching your search' : 'No questions available'}
            </p>
            <button onClick={() => router.push('/questions/new')} className="btn-primary">
              Ask a Question
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {questions.map((question) => (
                <div
                  key={question.questionId}
                  className="card hover:border-[#0ea5e9] transition-all cursor-pointer"
                  onClick={() => router.push(`/questions/${question.questionId}`)}
                >
                  <div className="flex gap-4">
                    {/* Stats sidebar */}
                    <div className="flex flex-col items-center gap-2 text-center min-w-[60px]">
                      <div className="text-sm">
                        <div className="font-bold text-[#e8f4fd]">{question.answerCount}</div>
                        <div className="text-[#3d6080] text-xs">answer{question.answerCount !== 1 ? 's' : ''}</div>
                      </div>
                      {question.views !== undefined && question.views > 0 && (
                        <div className="text-sm">
                          <div className="font-bold text-[#7aa3c8]">{question.views}</div>
                          <div className="text-[#3d6080] text-xs">view{question.views !== 1 ? 's' : ''}</div>
                        </div>
                      )}
                    </div>

                    {/* Question content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-chivo font-bold text-lg text-[#e8f4fd] hover:text-[#0ea5e9] transition-colors">
                          {question.title}
                        </h3>
                        {question.isResolved && (
                          <span className="px-2 py-1 bg-[rgba(0,217,126,0.1)] text-[#00d97e] rounded text-xs font-bold whitespace-nowrap">
                            RESOLVED
                          </span>
                        )}
                      </div>

                      <p className="text-[#7aa3c8] text-sm mb-3 line-clamp-2">
                        {question.content}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#3d6080]">
                        <span>by <span className="text-[#0ea5e9]">{question.author.username}</span></span>
                        <span>•</span>
                        <span>{timeAgo(question.createdAt)}</span>
                        {question.tags && question.tags.length > 0 && (
                          <>
                            <span>•</span>
                            <div className="flex flex-wrap gap-1">
                              {question.tags.slice(0, 3).map((tag, index) => (
                                <span
                                  key={index}
                                  className="px-2 py-0.5 bg-[rgba(14,165,233,0.1)] text-[#0ea5e9] rounded"
                                >
                                  {tag}
                                </span>
                              ))}
                              {question.tags.length > 3 && (
                                <span className="text-[#3d6080]">+{question.tags.length - 3} more</span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Bookmark button */}
                    <div className="flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                      <BookmarkButton questionId={question.questionId} size="sm" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {(page > 1 || hasMore) && (
              <div className="flex justify-center gap-2">
                {page > 1 && (
                  <button
                    onClick={() => setPage(p => p - 1)}
                    className="btn-secondary"
                  >
                    Previous
                  </button>
                )}
                <span className="px-4 py-2 text-[#7aa3c8]">Page {page}</span>
                {hasMore && (
                  <button
                    onClick={() => setPage(p => p + 1)}
                    className="btn-secondary"
                  >
                    Next
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </DoConnectLayout>
  );
}
