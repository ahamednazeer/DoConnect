'use client';
import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import BookmarkButton from '@/components/BookmarkButton';
import MarkdownDisplay from '@/components/MarkdownDisplay';
import MarkdownEditor from '@/components/MarkdownEditor';
import QuestionVoteButton from '@/components/QuestionVoteButton';
import LoadingSpinner, { QuestionCardSkeleton } from '@/components/LoadingSpinner';
import toast from 'react-hot-toast';
import api from '@/lib/api';

interface Answer {
  answerId: string;
  content: string;
  author: { userId: string; username: string };
  likeCount: number;
  isLikedByCurrentUser: boolean;
  commentCount: number;
  isAccepted?: boolean;
  createdAt: string;
}

interface Question {
  questionId: string;
  title: string;
  content: string;
  author: { userId: string; username: string };
  tags?: string[];
  isResolved: boolean;
  views?: number;
  voteScore?: number;
  acceptedAnswerId?: string;
  createdAt: string;
  answers: Answer[];
  images?: string[];
}

function QuestionDetailContent() {
  const params = useParams();
  const router = useRouter();
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [answerContent, setAnswerContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [comments, setComments] = useState<Record<string, any[]>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchCurrentUser();
    if (params.id) {
      fetchQuestion();
    }
  }, [params.id]);

  const fetchCurrentUser = async () => {
    try {
      const response: any = await api.getMe();
      setCurrentUser(response.data);
    } catch (error) {
      console.error('Failed to fetch current user:', error);
    }
  };

  const fetchQuestion = async () => {
    try {
      const response: any = await api.getQuestion(params.id as string);
      if (response.success) {
        setQuestion(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch question:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerContent.trim()) return;

    setSubmitting(true);
    setError('');

    try {
      await api.createAnswer({
        questionId: params.id as string,
        content: answerContent,
      });
      setAnswerContent('');
      toast.success('Answer submitted successfully!');
      fetchQuestion();
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || 'Failed to submit answer';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditQuestion = () => {
    setIsEditing(true);
    setEditedContent(question?.content || '');
  };

  const handleSaveEdit = async () => {
    if (!editedContent.trim()) {
      toast.error('Content cannot be empty');
      return;
    }

    setSubmitting(true);
    try {
      const response: any = await api.updateQuestion(question?.questionId || '', {
        content: editedContent
      });
      
      if (response.success) {
        toast.success('Question updated successfully!');
        setIsEditing(false);
        fetchQuestion();
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.error?.message || error.response?.data?.message || 'Failed to update question';
      toast.error(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuestion = async () => {
    if (!confirm('Are you sure you want to delete this question? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      const response: any = await api.deleteQuestionById(question?.questionId || '');
      
      if (response.success) {
        toast.success('Question deleted successfully');
        router.push('/dashboard');
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.error?.message || error.response?.data?.message || 'Failed to delete question';
      toast.error(errorMsg);
      setDeleting(false);
    }
  };

  const handleLike = async (answerId: string, isLiked: boolean) => {
    try {
      if (isLiked) {
        await api.unlikeAnswer(answerId);
      } else {
        await api.likeAnswer(answerId);
      }
      fetchQuestion();
    } catch (error) {
      console.error('Failed to toggle like:', error);
    }
  };

  const handleAcceptAnswer = async (answerId: string) => {
    try {
      if (question?.acceptedAnswerId === answerId) {
        await api.unacceptAnswer(question.questionId);
      } else {
        await api.acceptAnswer(question!.questionId, answerId);
      }
      fetchQuestion();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to accept answer');
    }
  };

  const toggleComments = async (answerId: string) => {
    if (expandedComments.has(answerId)) {
      setExpandedComments(prev => {
        const newSet = new Set(prev);
        newSet.delete(answerId);
        return newSet;
      });
    } else {
      setExpandedComments(prev => new Set(prev).add(answerId));
      if (!comments[answerId]) {
        await fetchComments(answerId);
      }
    }
  };

  const fetchComments = async (answerId: string) => {
    try {
      const response: any = await api.getComments(answerId);
      if (response.success) {
        setComments(prev => ({ ...prev, [answerId]: response.data.comments }));
      }
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    }
  };

  const handleAddComment = async (answerId: string) => {
    const content = newComment[answerId]?.trim();
    if (!content) return;

    try {
      await api.addComment(answerId, content);
      setNewComment(prev => ({ ...prev, [answerId]: '' }));
      await fetchComments(answerId);
    } catch (error) {
      console.error('Failed to add comment:', error);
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
        <div className="max-w-5xl mx-auto">
          <QuestionCardSkeleton />
        </div>
      </DoConnectLayout>
    );
  }

  if (!question) {
    return (
      <DoConnectLayout title="Not Found">
        <div className="text-center py-12">
          <p className="text-[#7aa3c8] mb-4">Question not found</p>
          <button onClick={() => router.push('/questions')} className="btn-primary">
            Back to Questions
          </button>
        </div>
      </DoConnectLayout>
    );
  }

  const isQuestionAuthor = currentUser?.userId === question.author.userId;

  return (
    <DoConnectLayout title={question.title}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Question Card */}
        <div className="card">
          <div className="flex items-start gap-4">
            {/* Vote Buttons */}
            <QuestionVoteButton
              questionId={question.questionId}
              initialVotes={question.voteScore || 0}
            />

            {/* Question Content */}
            <div className="flex-1">
              <div className="flex items-start justify-between gap-4 mb-4">
                <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd] flex-1">
                  {question.title}
                </h1>
                <div className="flex items-center gap-2">
                  <BookmarkButton questionId={question.questionId} size="md" />
                  
                  {/* Edit/Delete buttons for question author */}
                  {isQuestionAuthor && (
                    <div className="flex gap-2">
                      {!isEditing && (
                        <button
                          onClick={handleEditQuestion}
                          className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                          title="Edit question"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={handleDeleteQuestion}
                        disabled={deleting}
                        className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete question"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm text-[#3d6080] mb-4">
                <span>
                  Asked by{' '}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/users/${question.author.userId}`);
                    }}
                    className="text-[#0ea5e9] hover:text-[#00d97e] transition-colors font-medium underline"
                  >
                    {question.author.username}
                  </button>
                </span>
                <span>•</span>
                <span>{timeAgo(question.createdAt)}</span>
                {question.views !== undefined && question.views > 0 && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      {question.views} view{question.views !== 1 ? 's' : ''}
                    </span>
                  </>
                )}
                {question.isResolved && (
                  <>
                    <span>•</span>
                    <span className="px-2 py-0.5 bg-[rgba(0,217,126,0.1)] text-[#00d97e] rounded text-xs font-bold">
                      RESOLVED
                    </span>
                  </>
                )}
              </div>

              {/* Editable Content */}
              {isEditing ? (
                <div className="space-y-4">
                  <MarkdownEditor
                    value={editedContent}
                    onChange={setEditedContent}
                    minHeight="250px"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveEdit}
                      disabled={submitting}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {submitting && <LoadingSpinner size="sm" />}
                      {submitting ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      disabled={submitting}
                      className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mb-4">
                  <MarkdownDisplay content={question.content} />
                </div>
              )}

              {/* Images */}
              {question.images && question.images.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                  {question.images.map((img, index) => (
                    <img
                      key={index}
                      src={img}
                      alt={`Question image ${index + 1}`}
                      className="w-full h-auto rounded-lg border-2 border-gray-700 cursor-pointer hover:border-blue-500 transition-colors"
                      onClick={() => window.open(img, '_blank')}
                    />
                  ))}
                </div>
              )}

              {question.tags && question.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {question.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-[rgba(14,165,233,0.1)] text-[#0ea5e9] rounded text-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Answers Section */}
        <div className="card">
          <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">
            {question.answers.length} Answer{question.answers.length !== 1 ? 's' : ''}
          </h2>

          <div className="space-y-6">
            {question.answers.map((answer) => (
              <div
                key={answer.answerId}
                className={`pb-6 border-b border-[#1e3a5f] last:border-0 ${
                  answer.isAccepted ? 'border-l-4 border-l-[#00d97e] pl-4 bg-[rgba(0,217,126,0.03)]' : ''
                }`}
              >
                <div className="flex items-start gap-4 mb-3">
                  <div className="flex-1">
                    {answer.isAccepted && (
                      <div className="flex items-center gap-2 mb-2">
                        <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#00d97e" strokeWidth={2.5}>
                          <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                          <path d="M22 4L12 14.01l-3-3" />
                        </svg>
                        <span className="text-[#00d97e] font-bold text-sm">Accepted Answer</span>
                      </div>
                    )}
                    <MarkdownDisplay content={answer.content} className="mb-3" />
                    <div className="flex flex-wrap items-center gap-3 text-sm text-[#3d6080]">
                      <span>
                        by{' '}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/users/${answer.author.userId}`);
                          }}
                          className="text-[#0ea5e9] hover:text-[#00d97e] transition-colors font-medium underline"
                        >
                          {answer.author.username}
                        </button>
                      </span>
                      <span>•</span>
                      <span>{timeAgo(answer.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => handleLike(answer.answerId, answer.isLikedByCurrentUser)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded transition-colors ${
                      answer.isLikedByCurrentUser
                        ? 'bg-[rgba(14,165,233,0.1)] text-[#0ea5e9]'
                        : 'text-[#7aa3c8] hover:text-[#0ea5e9] hover:bg-[rgba(14,165,233,0.05)]'
                    }`}
                  >
                    <svg width={18} height={18} viewBox="0 0 24 24" fill={answer.isLikedByCurrentUser ? 'currentColor' : 'none'} 
                      stroke="currentColor" strokeWidth={2}>
                      <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
                    </svg>
                    <span className="text-sm font-medium">{answer.likeCount}</span>
                  </button>

                  <button
                    onClick={() => toggleComments(answer.answerId)}
                    className="flex items-center gap-2 px-3 py-1.5 text-[#7aa3c8] hover:text-[#0ea5e9] hover:bg-[rgba(14,165,233,0.05)] rounded transition-colors"
                  >
                    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                    </svg>
                    <span className="text-sm font-medium">{answer.commentCount} comment{answer.commentCount !== 1 ? 's' : ''}</span>
                  </button>

                  {isQuestionAuthor && !question.isResolved && (
                    <button
                      onClick={() => handleAcceptAnswer(answer.answerId)}
                      className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                        answer.isAccepted
                          ? 'bg-[rgba(0,217,126,0.1)] text-[#00d97e] border border-[#00d97e]'
                          : 'text-[#7aa3c8] hover:text-[#00d97e] hover:bg-[rgba(0,217,126,0.05)] border border-[#1e3a5f]'
                      }`}
                    >
                      {answer.isAccepted ? '✓ Accepted' : 'Accept Answer'}
                    </button>
                  )}
                </div>

                {/* Comments */}
                {expandedComments.has(answer.answerId) && (
                  <div className="mt-4 ml-6 space-y-3">
                    {comments[answer.answerId]?.map((comment: any) => (
                      <div key={comment.commentId} className="p-3 bg-[rgba(14,165,233,0.03)] rounded border border-[#1e3a5f]">
                        <p className="text-sm text-[#7aa3c8] mb-2">{comment.content}</p>
                        <p className="text-xs text-[#3d6080]">
                          by {comment.author.username} • {timeAgo(comment.createdAt)}
                        </p>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newComment[answer.answerId] || ''}
                        onChange={(e) => setNewComment(prev => ({ ...prev, [answer.answerId]: e.target.value }))}
                        placeholder="Add a comment..."
                        className="input-field flex-1"
                        maxLength={5000}
                      />
                      <button
                        onClick={() => handleAddComment(answer.answerId)}
                        className="btn-primary whitespace-nowrap"
                      >
                        Comment
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Answer Form */}
        {!question.isResolved && (
          <div className="card">
            <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">Your Answer</h2>

            {error && (
              <div className="mb-4 p-3 bg-[rgba(240,62,62,0.1)] border border-[rgba(240,62,62,0.3)] rounded-sm text-[#f03e3e] text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmitAnswer} className="space-y-4">
              <MarkdownEditor
                value={answerContent}
                onChange={setAnswerContent}
                placeholder="Write your answer here... (Markdown supported)"
                minHeight="200px"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#3d6080]">
                  {answerContent.length} characters
                </span>
                <button
                  type="submit"
                  disabled={submitting || !answerContent.trim()}
                  className="btn-primary flex items-center gap-2"
                >
                  {submitting && <LoadingSpinner size="sm" />}
                  {submitting ? 'Submitting...' : 'Post Answer'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </DoConnectLayout>
  );
}

export default function QuestionDetailPage() {
  return (
    <Suspense fallback={
      <DoConnectLayout title="Loading...">
        <div className="text-center py-12">
          <div className="animate-pulse text-[#7aa3c8]">Loading question...</div>
        </div>
      </DoConnectLayout>
    }>
      <QuestionDetailContent />
    </Suspense>
  );
}
