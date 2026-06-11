'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import api from '@/lib/api';

interface Question {
  questionId: string;
  title: string;
  content: string;
  author: { username: string };
  tags?: string[];
  images?: string[];
  answerCount: number;
  isResolved: boolean;
  approvalStatus?: string;
  views?: number;
  createdAt: string;
}

interface Activity {
  type: 'question' | 'answer';
  id: string;
  questionId?: string;
  questionTitle?: string;
  title?: string;
  content: string;
  tags?: string[];
  views?: number;
  likeCount?: number;
  hasAcceptedAnswer?: boolean;
  createdAt: string;
}

interface User {
  userId: string;
  username: string;
  email: string;
  role: string;
  reputation?: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [myQuestions, setMyQuestions] = useState<Question[]>([]);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [recentActivity, setRecentActivity] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'feed' | 'my' | 'recent'>('feed');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch current user
      const userResponse: any = await api.getCurrentUser();
      if (userResponse.success) {
        setUser(userResponse.data.user);
      }

      // Fetch all approved questions for feed
      const allQuestionsResponse: any = await api.getQuestions({ limit: 20 });
      if (allQuestionsResponse.success) {
        setAllQuestions(allQuestionsResponse.data.questions);
      }

      // Fetch user's own questions (including pending)
      const myQuestionsResponse: any = await api.getQuestions({ author: 'me', limit: 10 });
      if (myQuestionsResponse.success) {
        setMyQuestions(myQuestionsResponse.data.questions);
      }

      // Fetch user's activity (their answers, bookmarks, etc.)
      const activityResponse: any = await api.getUserActivity({ limit: 10 });
      if (activityResponse.success) {
        setRecentActivity(activityResponse.data.activities || []);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="px-2 py-1 bg-[rgba(0,217,126,0.1)] border border-[rgba(0,217,126,0.3)] rounded-sm text-[#00d97e] text-xs font-medium">Approved</span>;
      case 'pending':
        return <span className="px-2 py-1 bg-[rgba(234,179,8,0.1)] border border-[rgba(234,179,8,0.3)] rounded-sm text-[#eab308] text-xs font-medium">Pending Review</span>;
      case 'rejected':
        return <span className="px-2 py-1 bg-[rgba(240,62,62,0.1)] border border-[rgba(240,62,62,0.3)] rounded-sm text-[#f03e3e] text-xs font-medium">Rejected</span>;
      default:
        return null;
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
    <DoConnectLayout title="Dashboard">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd]">
              {user ? `Welcome back, ${user.username}!` : 'Dashboard'}
            </h1>
            <p className="text-[#7aa3c8] text-sm mt-1">
              {user?.reputation !== undefined && `Reputation: ${user.reputation} points`}
            </p>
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

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[#1e3a52]">
          <button
            onClick={() => setActiveTab('feed')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'feed'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            All Questions ({allQuestions.length})
          </button>
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'my'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            My Questions ({myQuestions.length})
          </button>
          <button
            onClick={() => setActiveTab('recent')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'recent'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            My Activity ({recentActivity.length})
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-pulse text-[#7aa3c8]">Loading...</div>
          </div>
        ) : activeTab === 'feed' ? (
          allQuestions.length === 0 ? (
            <div className="card text-center py-12">
              <svg className="w-16 h-16 mx-auto text-[#3d6080] mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-[#7aa3c8] mb-4">No questions yet. Be the first to ask!</p>
              <button onClick={() => router.push('/questions/new')} className="btn-primary">
                Ask a Question
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {allQuestions.map((question) => (
                <div
                  key={question.questionId}
                  className="card card-hover cursor-pointer"
                  onClick={() => router.push(`/questions/${question.questionId}`)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="font-chivo font-bold text-lg text-[#e8f4fd]">
                          {question.title}
                        </h3>
                        {question.isResolved && (
                          <span className="badge-resolved text-[10px]">RESOLVED</span>
                        )}
                      </div>
                      <p className="text-[#7aa3c8] text-sm mb-3 line-clamp-2">
                        {question.content}
                      </p>
                      
                      {/* Images Preview */}
                      {question.images && question.images.length > 0 && (
                        <div className="flex gap-2 mb-3 overflow-x-auto">
                          {question.images.slice(0, 3).map((img: string, idx: number) => (
                            <img
                              key={idx}
                              src={img}
                              alt={`Preview ${idx + 1}`}
                              className="w-20 h-20 object-cover rounded border-2 border-gray-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(img, '_blank');
                              }}
                            />
                          ))}
                          {question.images.length > 3 && (
                            <div className="w-20 h-20 flex items-center justify-center bg-gray-800 border-2 border-gray-700 rounded text-xs text-gray-400">
                              +{question.images.length - 3} more
                            </div>
                          )}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4 text-xs text-[#3d6080]">
                        <span>by <span className="text-[#0ea5e9]">{question.author.username}</span></span>
                        <span>•</span>
                        <span>{question.answerCount} answers</span>
                        {question.views !== undefined && (
                          <>
                            <span>•</span>
                            <span>{question.views} views</span>
                          </>
                        )}
                        <span>•</span>
                        <span>{timeAgo(question.createdAt)}</span>
                      </div>
                      {question.tags && question.tags.length > 0 && (
                        <div className="flex gap-2 mt-3">
                          {question.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 bg-[rgba(14,165,233,0.1)] border border-[rgba(14,165,233,0.2)] rounded-sm text-[#0ea5e9] text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'my' ? (
          myQuestions.length === 0 ? (
            <div className="card text-center py-12">
              <svg className="w-16 h-16 mx-auto text-[#3d6080] mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-[#7aa3c8] mb-4">You haven't asked any questions yet</p>
              
              {/* Admin-specific message */}
              {user?.role === 'Admin' && (
                <div className="mb-4 p-4 bg-[rgba(14,165,233,0.05)] border border-[rgba(14,165,233,0.2)] rounded-lg max-w-md mx-auto">
                  <p className="text-[#7aa3c8] text-sm mb-3">
                    As an admin, you can:
                  </p>
                  <div className="space-y-2 text-left">
                    <button
                      onClick={() => router.push('/admin')}
                      className="w-full text-left px-4 py-2 bg-[rgba(14,165,233,0.1)] hover:bg-[rgba(14,165,233,0.15)] text-[#0ea5e9] rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Review pending questions & answers
                    </button>
                    <button
                      onClick={() => router.push('/questions')}
                      className="w-full text-left px-4 py-2 bg-[rgba(14,165,233,0.1)] hover:bg-[rgba(14,165,233,0.15)] text-[#0ea5e9] rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                      </svg>
                      Browse all approved questions
                    </button>
                  </div>
                </div>
              )}
              
              <button onClick={() => router.push('/questions/new')} className="btn-primary">
                Ask Your First Question
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {myQuestions.map((question) => (
                <div
                  key={question.questionId}
                  className="card card-hover cursor-pointer"
                  onClick={() => {
                    if (question.approvalStatus === 'approved') {
                      router.push(`/questions/${question.questionId}`);
                    }
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="font-chivo font-bold text-lg text-[#e8f4fd]">
                          {question.title}
                        </h3>
                        {question.approvalStatus && getStatusBadge(question.approvalStatus)}
                        {question.isResolved && (
                          <span className="badge-resolved text-[10px]">RESOLVED</span>
                        )}
                      </div>
                      <p className="text-[#7aa3c8] text-sm mb-3 line-clamp-2">
                        {question.content}
                      </p>
                      
                      {/* Images Preview */}
                      {question.images && question.images.length > 0 && (
                        <div className="flex gap-2 mb-3 overflow-x-auto">
                          {question.images.slice(0, 3).map((img: string, idx: number) => (
                            <img
                              key={idx}
                              src={img}
                              alt={`Preview ${idx + 1}`}
                              className="w-20 h-20 object-cover rounded border-2 border-gray-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(img, '_blank');
                              }}
                            />
                          ))}
                          {question.images.length > 3 && (
                            <div className="w-20 h-20 flex items-center justify-center bg-gray-800 border-2 border-gray-700 rounded text-xs text-gray-400">
                              +{question.images.length - 3} more
                            </div>
                          )}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4 text-xs text-[#3d6080]">
                        <span>{question.answerCount} answers</span>
                        {question.views !== undefined && (
                          <>
                            <span>•</span>
                            <span>{question.views} views</span>
                          </>
                        )}
                        <span>•</span>
                        <span>{timeAgo(question.createdAt)}</span>
                      </div>
                      {question.tags && question.tags.length > 0 && (
                        <div className="flex gap-2 mt-3">
                          {question.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 bg-[rgba(14,165,233,0.1)] border border-[rgba(14,165,233,0.2)] rounded-sm text-[#0ea5e9] text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {question.approvalStatus === 'pending' && (
                        <div className="mt-3 p-3 bg-[rgba(234,179,8,0.05)] border-l-2 border-[#eab308] text-xs text-[#7aa3c8]">
                          This question is awaiting admin approval. You'll be notified once it's reviewed.
                        </div>
                      )}
                      {question.approvalStatus === 'rejected' && (
                        <div className="mt-3 p-3 bg-[rgba(240,62,62,0.05)] border-l-2 border-[#f03e3e] text-xs text-[#7aa3c8]">
                          This question was not approved. Please review our guidelines and try again.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          recentActivity.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-[#7aa3c8]">No recent activity</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div
                  key={`${activity.type}-${activity.id}`}
                  onClick={() => {
                    if (activity.type === 'question') {
                      router.push(`/questions/${activity.id}`);
                    } else if (activity.questionId) {
                      router.push(`/questions/${activity.questionId}`);
                    }
                  }}
                  className="card card-hover cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    {/* Activity Type Icon */}
                    <div className={`mt-1 ${activity.type === 'question' ? 'text-[#0ea5e9]' : 'text-[#00d97e]'}`}>
                      {activity.type === 'question' ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                      )}
                    </div>

                    <div className="flex-1">
                      {/* Activity Type Label */}
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs font-medium ${activity.type === 'question' ? 'text-[#0ea5e9]' : 'text-[#00d97e]'}`}>
                          {activity.type === 'question' ? 'Asked a Question' : 'Posted an Answer'}
                        </span>
                        <span className="text-[#3d6080] text-xs">• {timeAgo(activity.createdAt)}</span>
                      </div>

                      {/* Title */}
                      <h3 className="font-chivo font-bold text-lg text-[#e8f4fd] hover:text-[#0ea5e9] transition-colors mb-2">
                        {activity.type === 'question' ? activity.title : activity.questionTitle}
                      </h3>

                      {/* Content Preview */}
                      <p className="text-[#7aa3c8] text-sm mb-3 line-clamp-2">
                        {activity.content}
                      </p>

                      {/* Stats */}
                      <div className="flex items-center gap-4 text-xs text-[#3d6080]">
                        {activity.type === 'question' ? (
                          <>
                            {activity.views !== undefined && <span>{activity.views} views</span>}
                            {activity.hasAcceptedAnswer && (
                              <>
                                <span>•</span>
                                <span className="text-[#00d97e]">Accepted Answer</span>
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            {activity.likeCount !== undefined && <span>{activity.likeCount} likes</span>}
                          </>
                        )}
                      </div>

                      {/* Tags (for questions) */}
                      {activity.type === 'question' && activity.tags && activity.tags.length > 0 && (
                        <div className="flex gap-2 mt-3">
                          {activity.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 bg-[rgba(14,165,233,0.1)] border border-[rgba(14,165,233,0.2)] rounded-sm text-[#0ea5e9] text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </DoConnectLayout>
  );
}
