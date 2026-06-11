'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import MarkdownDisplay from '@/components/MarkdownDisplay';
import api from '@/lib/api';

type TabType = 'approval' | 'rejected' | 'reports' | 'users';

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('approval');
  const [queue, setQueue] = useState<any>({ questions: [], answers: [] });
  const [rejectedQueue, setRejectedQueue] = useState<any>({ questions: [], answers: [] });
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'approval') {
      fetchApprovalQueue();
    } else if (activeTab === 'rejected') {
      fetchRejectedQueue();
    } else if (activeTab === 'reports') {
      fetchReports();
    }
  }, [activeTab]);

  const fetchApprovalQueue = async () => {
    setLoading(true);
    try {
      const response: any = await api.getApprovalQueue('all');
      if (response.success) {
        setQueue(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch approval queue:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRejectedQueue = async () => {
    setLoading(true);
    try {
      // Fetch with status=rejected parameter
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/admin/approval-queue?status=rejected`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      console.log('Rejected queue response:', data); // Debug log
      if (data.success) {
        setRejectedQueue(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch rejected queue:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response: any = await api.getReports({ status: 'pending' });
      setReports(response.reports || []);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveQuestion = async (questionId: string) => {
    try {
      await api.approveQuestion(questionId, 'approved');
      fetchApprovalQueue();
      fetchRejectedQueue(); // Refresh rejected queue too
    } catch (error) {
      console.error('Failed to approve question:', error);
    }
  };

  const handleRejectQuestion = async (questionId: string) => {
    try {
      await api.approveQuestion(questionId, 'rejected');
      fetchApprovalQueue();
      fetchRejectedQueue(); // Refresh rejected queue too
    } catch (error) {
      console.error('Failed to reject question:', error);
    }
  };

  const handleApproveAnswer = async (answerId: string) => {
    try {
      await api.approveAnswer(answerId, 'approved');
      fetchApprovalQueue();
      fetchRejectedQueue(); // Refresh rejected queue too
    } catch (error) {
      console.error('Failed to approve answer:', error);
    }
  };

  const handleRejectAnswer = async (answerId: string) => {
    try {
      await api.approveAnswer(answerId, 'rejected');
      fetchApprovalQueue();
      fetchRejectedQueue(); // Refresh rejected queue too
    } catch (error) {
      console.error('Failed to reject answer:', error);
    }
  };

  const handleReportAction = async (reportId: string, action: 'delete_content' | 'dismiss') => {
    try {
      const status = action === 'delete_content' ? 'resolved' : 'dismissed';
      await api.updateReportStatus(reportId, { status, action });
      fetchReports();
    } catch (error) {
      console.error('Failed to handle report:', error);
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

  return (
    <DoConnectLayout title="Admin Dashboard">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd] mb-2">Admin Dashboard</h1>
          <p className="text-[#7aa3c8] text-sm">Manage content, approvals, and reports</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[#1e3a5f]">
          <button
            onClick={() => setActiveTab('approval')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'approval'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Pending ({queue.questions.length + queue.answers.length})
          </button>
          <button
            onClick={() => setActiveTab('rejected')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'rejected'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Rejected ({rejectedQueue.questions.length + rejectedQueue.answers.length})
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'reports'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Reports ({reports.length})
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-pulse text-[#7aa3c8]">Loading...</div>
          </div>
        ) : (
          <>
            {/* Approval Queue Tab */}
            {activeTab === 'approval' && (
              <div className="space-y-6">
                {/* Pending Questions */}
                <div>
                  <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">
                    Pending Questions ({queue.questions.length})
                  </h2>
                  {queue.questions.length === 0 ? (
                    <div className="card text-center py-8">
                      <p className="text-[#7aa3c8]">No pending questions</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {queue.questions.map((question: any) => {
                        const isExpanded = expandedQuestion === question.questionId;
                        return (
                          <div key={question.questionId} className="card">
                            <h3 className="font-chivo font-bold text-lg text-[#e8f4fd] mb-2">
                              {question.title}
                            </h3>
                            
                            {/* Content - Collapsible */}
                            <div className="mb-3">
                              {isExpanded ? (
                                <div className="border border-gray-700 rounded-lg p-4 bg-gray-900/50">
                                  <MarkdownDisplay content={question.content} />
                                </div>
                              ) : (
                                <p className="text-[#7aa3c8] text-sm line-clamp-3">
                                  {question.content}
                                </p>
                              )}
                            </div>

                            {/* Images */}
                            {question.images && question.images.length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs text-gray-400 mb-2">Attached Images ({question.images.length}):</p>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                  {question.images.map((img: string, idx: number) => (
                                    <img
                                      key={idx}
                                      src={img}
                                      alt={`Question image ${idx + 1}`}
                                      className="w-full h-32 object-cover rounded-lg border-2 border-gray-700 hover:border-blue-500 transition-colors cursor-pointer"
                                      onClick={() => window.open(img, '_blank')}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Tags */}
                            {question.tags && question.tags.length > 0 && (
                              <div className="flex gap-2 mb-3">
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

                            <div className="flex flex-wrap items-center gap-3 text-sm text-[#3d6080] mb-4">
                              <span>by <span className="text-[#0ea5e9]">{question.author.username}</span></span>
                              <span>•</span>
                              <span>{timeAgo(question.createdAt)}</span>
                            </div>

                            <div className="flex gap-2 flex-wrap">
                              <button
                                onClick={() => setExpandedQuestion(isExpanded ? null : question.questionId)}
                                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors text-sm font-medium"
                              >
                                {isExpanded ? 'Show Less' : 'Show Full Details'}
                              </button>
                              <button
                                onClick={() => handleApproveQuestion(question.questionId)}
                                className="btn-primary"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleRejectQuestion(question.questionId)}
                                className="px-4 py-2 bg-[rgba(240,62,62,0.1)] text-[#f03e3e] border border-[#f03e3e] rounded hover:bg-[rgba(240,62,62,0.2)] transition-colors text-sm font-medium"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Pending Answers */}
                <div>
                  <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">
                    Pending Answers ({queue.answers.length})
                  </h2>
                  {queue.answers.length === 0 ? (
                    <div className="card text-center py-8">
                      <p className="text-[#7aa3c8]">No pending answers</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {queue.answers.map((answer: any) => (
                        <div key={answer.answerId} className="card">
                          <div className="text-xs text-[#3d6080] mb-2">
                            Answer to: <span className="text-[#0ea5e9]">{answer.questionTitle}</span>
                          </div>
                          <p className="text-[#7aa3c8] text-sm mb-3">{answer.content}</p>
                          <div className="flex flex-wrap items-center gap-3 text-sm text-[#3d6080] mb-4">
                            <span>by <span className="text-[#0ea5e9]">{answer.author.username}</span></span>
                            <span>•</span>
                            <span>{timeAgo(answer.createdAt)}</span>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveAnswer(answer.answerId)}
                              className="btn-primary"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectAnswer(answer.answerId)}
                              className="px-4 py-2 bg-[rgba(240,62,62,0.1)] text-[#f03e3e] border border-[#f03e3e] rounded hover:bg-[rgba(240,62,62,0.2)] transition-colors text-sm font-medium"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Rejected Queue Tab */}
            {activeTab === 'rejected' && (
              <div className="space-y-6">
                {/* Rejected Questions */}
                <div>
                  <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">
                    Rejected Questions ({rejectedQueue.questions.length})
                  </h2>
                  {rejectedQueue.questions.length === 0 ? (
                    <div className="card text-center py-8">
                      <p className="text-[#7aa3c8]">No rejected questions</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {rejectedQueue.questions.map((question: any) => {
                        const isExpanded = expandedQuestion === question.questionId;
                        return (
                          <div key={question.questionId} className="card border-2 border-red-900/50">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="px-2 py-1 bg-red-900/20 text-red-400 rounded text-xs font-bold">
                                REJECTED
                              </span>
                            </div>
                            <h3 className="font-chivo font-bold text-lg text-[#e8f4fd] mb-2">
                              {question.title}
                            </h3>
                            
                            {/* Content - Collapsible */}
                            <div className="mb-3">
                              {isExpanded ? (
                                <div className="border border-gray-700 rounded-lg p-4 bg-gray-900/50">
                                  <MarkdownDisplay content={question.content} />
                                </div>
                              ) : (
                                <p className="text-[#7aa3c8] text-sm line-clamp-3">
                                  {question.content}
                                </p>
                              )}
                            </div>

                            {/* Images */}
                            {question.images && question.images.length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs text-gray-400 mb-2">Attached Images ({question.images.length}):</p>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                  {question.images.map((img: string, idx: number) => (
                                    <img
                                      key={idx}
                                      src={img}
                                      alt={`Question image ${idx + 1}`}
                                      className="w-full h-32 object-cover rounded-lg border-2 border-gray-700 hover:border-blue-500 transition-colors cursor-pointer"
                                      onClick={() => window.open(img, '_blank')}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Tags */}
                            {question.tags && question.tags.length > 0 && (
                              <div className="flex gap-2 mb-3">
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

                            <div className="flex flex-wrap items-center gap-3 text-sm text-[#3d6080] mb-4">
                              <span>by <span className="text-[#0ea5e9]">{question.author.username}</span></span>
                              <span>•</span>
                              <span>{timeAgo(question.createdAt)}</span>
                            </div>

                            <div className="flex gap-2 flex-wrap">
                              <button
                                onClick={() => setExpandedQuestion(isExpanded ? null : question.questionId)}
                                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors text-sm font-medium"
                              >
                                {isExpanded ? 'Show Less' : 'Show Full Details'}
                              </button>
                              <button
                                onClick={() => handleApproveQuestion(question.questionId)}
                                className="btn-primary"
                              >
                                Approve Now
                              </button>
                              <button
                                onClick={() => {/* TODO: Add delete permanently */}}
                                className="px-4 py-2 bg-red-900/20 text-red-400 border border-red-700 rounded hover:bg-red-900/30 transition-colors text-sm font-medium"
                              >
                                Delete Permanently
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Rejected Answers */}
                <div>
                  <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">
                    Rejected Answers ({rejectedQueue.answers.length})
                  </h2>
                  {rejectedQueue.answers.length === 0 ? (
                    <div className="card text-center py-8">
                      <p className="text-[#7aa3c8]">No rejected answers</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {rejectedQueue.answers.map((answer: any) => (
                        <div key={answer.answerId} className="card border-2 border-red-900/50">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-1 bg-red-900/20 text-red-400 rounded text-xs font-bold">
                              REJECTED
                            </span>
                          </div>
                          <div className="text-xs text-[#3d6080] mb-2">
                            Answer to: <span className="text-[#0ea5e9]">{answer.questionTitle}</span>
                          </div>
                          <p className="text-[#7aa3c8] text-sm mb-3">{answer.content}</p>
                          <div className="flex flex-wrap items-center gap-3 text-sm text-[#3d6080] mb-4">
                            <span>by <span className="text-[#0ea5e9]">{answer.author.username}</span></span>
                            <span>•</span>
                            <span>{timeAgo(answer.createdAt)}</span>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveAnswer(answer.answerId)}
                              className="btn-primary"
                            >
                              Approve Now
                            </button>
                            <button
                              onClick={() => {/* TODO: Add delete permanently */}}
                              className="px-4 py-2 bg-red-900/20 text-red-400 border border-red-700 rounded hover:bg-red-900/30 transition-colors text-sm font-medium"
                            >
                              Delete Permanently
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div>
                <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">
                  Pending Reports ({reports.length})
                </h2>
                {reports.length === 0 ? (
                  <div className="card text-center py-12">
                    <p className="text-[#7aa3c8]">No pending reports</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reports.map((report: any) => (
                      <div key={report._id} className="card">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="px-2 py-1 bg-[rgba(240,62,62,0.1)] text-[#f03e3e] rounded text-xs font-bold uppercase">
                                {report.contentType}
                              </span>
                              <span className="px-2 py-1 bg-[rgba(245,158,11,0.1)] text-[#f59e0b] rounded text-xs font-bold uppercase">
                                {report.reason}
                              </span>
                            </div>
                            <p className="text-sm text-[#7aa3c8] mb-2">{report.description || 'No description provided'}</p>
                            <div className="text-xs text-[#3d6080]">
                              Reported by {report.reporterId?.username || 'Unknown'} • {timeAgo(report.createdAt)}
                            </div>
                          </div>
                        </div>

                        {/* Reported Content */}
                        {report.content && (
                          <div className="p-3 bg-[rgba(240,62,62,0.05)] border border-[rgba(240,62,62,0.2)] rounded mb-3">
                            <div className="text-xs text-[#3d6080] mb-2">
                              {report.contentType === 'question' && `Question: ${report.content.title}`}
                              {report.contentType === 'answer' && 'Answer content:'}
                              {report.contentType === 'comment' && 'Comment content:'}
                            </div>
                            <p className="text-sm text-[#7aa3c8] line-clamp-3">
                              {report.content.content || report.content.title}
                            </p>
                            {report.content.authorId && (
                              <div className="text-xs text-[#3d6080] mt-2">
                                by {report.content.authorId.username}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReportAction(report._id, 'delete_content')}
                            className="px-4 py-2 bg-[rgba(240,62,62,0.1)] text-[#f03e3e] border border-[#f03e3e] rounded hover:bg-[rgba(240,62,62,0.2)] transition-colors text-sm font-medium"
                          >
                            Delete Content
                          </button>
                          <button
                            onClick={() => handleReportAction(report._id, 'dismiss')}
                            className="btn-secondary"
                          >
                            Dismiss Report
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </DoConnectLayout>
  );
}
