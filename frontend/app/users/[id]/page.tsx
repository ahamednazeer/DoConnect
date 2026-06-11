'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import ReputationBadge from '@/components/ReputationBadge';
import FollowButton from '@/components/FollowButton';
import api from '@/lib/api';
import { getAssetUrl } from '@/lib/utils';

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'questions' | 'answers'>('questions');
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<any[]>([]);

  useEffect(() => {
    if (params.id) {
      fetchProfile();
      fetchUserContent();
    }
  }, [params.id]);

  const fetchProfile = async () => {
    try {
      const response: any = await api.getUserProfile(params.id as string);
      if (response.success) {
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserContent = async () => {
    try {
      // Fetch user's questions
      const questionsResponse: any = await api.getQuestions({ 
        author: params.id as string,
        limit: 10 
      });
      if (questionsResponse.success) {
        setQuestions(questionsResponse.data.questions || []);
      }

      // Note: You'd need to add an endpoint to fetch user's answers
      // For now, we'll leave answers empty
    } catch (error) {
      console.error('Failed to fetch user content:', error);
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
    return `${days}d ago`;
  };

  if (loading) {
    return (
      <DoConnectLayout title="Loading...">
        <div className="text-center py-12">
          <div className="animate-pulse text-[#7aa3c8]">Loading profile...</div>
        </div>
      </DoConnectLayout>
    );
  }

  if (!profile) {
    return (
      <DoConnectLayout title="Not Found">
        <div className="text-center py-12">
          <p className="text-[#7aa3c8] mb-4">User not found</p>
          <button onClick={() => router.push('/users')} className="btn-primary">
            Back to Users
          </button>
        </div>
      </DoConnectLayout>
    );
  }

  const user = profile.user;
  const stats = profile.stats;

  return (
    <DoConnectLayout title={user?.username || 'User Profile'}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Profile Header */}
        <div className="card">
          <div className="flex flex-col md:flex-row items-start gap-6">
            {/* Avatar */}
            {user?.avatar ? (
              <img 
                src={getAssetUrl(user.avatar) || ''} 
                alt={user.username}
                className="w-24 h-24 rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold text-3xl flex-shrink-0">
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd]">{user?.username}</h1>
                <span
                  className={`px-3 py-1 rounded-sm text-xs font-mono font-bold uppercase tracking-widest border ${
                    user?.role === 'Admin'
                      ? 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)] border-[rgba(245,158,11,0.3)]'
                      : 'text-[#0ea5e9] bg-[rgba(14,165,233,0.1)] border-[rgba(14,165,233,0.3)]'
                  }`}
                >
                  {user?.role}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 mb-3">
                <ReputationBadge reputation={user?.reputation || 0} size="md" />
                <span className="text-sm text-[#7aa3c8]">
                  Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                </span>
              </div>

              {user?.bio && <p className="text-[#7aa3c8] text-sm mb-3">{user.bio}</p>}

              <div className="flex gap-3">
                <FollowButton userId={params.id as string} size="md" />
                <button
                  onClick={() => router.push(`/chat?userId=${params.id}`)}
                  className="px-4 py-2 bg-[rgba(14,165,233,0.1)] border border-[#0ea5e9] rounded-sm text-[#0ea5e9] hover:bg-[rgba(14,165,233,0.2)] transition-colors flex items-center gap-2"
                >
                  <svg 
                    className="w-4 h-4" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" 
                    />
                  </svg>
                  Message
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card text-center">
            <div className="text-3xl font-bold text-[#0ea5e9] mb-2">{stats?.questions || 0}</div>
            <div className="text-[#7aa3c8] text-sm">Questions</div>
          </div>
          <div className="card text-center">
            <div className="text-3xl font-bold text-[#00d97e] mb-2">{stats?.answers || 0}</div>
            <div className="text-[#7aa3c8] text-sm">Answers</div>
          </div>
          <div className="card text-center">
            <div className="text-3xl font-bold text-[#7aa3c8] mb-2">{stats?.followers || 0}</div>
            <div className="text-[#7aa3c8] text-sm">Followers</div>
          </div>
          <div className="card text-center">
            <div className="text-3xl font-bold text-[#7aa3c8] mb-2">{stats?.following || 0}</div>
            <div className="text-[#7aa3c8] text-sm">Following</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[#1e3a5f]">
          <button
            onClick={() => setActiveTab('questions')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'questions'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Questions ({questions.length})
          </button>
          <button
            onClick={() => setActiveTab('answers')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'answers'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Answers ({answers.length})
          </button>
        </div>

        {/* Content */}
        {activeTab === 'questions' ? (
          questions.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-[#7aa3c8]">No questions yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((question: any) => (
                <div
                  key={question.questionId}
                  className="card card-hover cursor-pointer"
                  onClick={() => router.push(`/questions/${question.questionId}`)}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-chivo font-bold text-lg text-[#e8f4fd] flex-1">
                      {question.title}
                    </h3>
                    {question.isResolved && (
                      <span className="badge-resolved text-[10px]">RESOLVED</span>
                    )}
                  </div>
                  <p className="text-[#7aa3c8] text-sm mb-3 line-clamp-2">{question.content}</p>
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
                      {question.tags.map((tag: string, idx: number) => (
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
              ))}
            </div>
          )
        ) : (
          <div className="card text-center py-12">
            <p className="text-[#7aa3c8]">Answers view coming soon</p>
          </div>
        )}
      </div>
    </DoConnectLayout>
  );
}
