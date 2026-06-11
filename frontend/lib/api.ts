const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface ApiError {
  code: number;
  message: string;
  details?: Array<{ field: string; message: string }>;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }

  setToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  clearToken() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw {
          response: {
            status: response.status,
            data: data,
          },
        };
      }

      return data;
    } catch (error: any) {
      if (error.response) {
        throw error;
      }
      throw {
        response: {
          status: 0,
          data: {
            error: {
              code: 0,
              message: 'Network error. Please check your connection.',
            },
          },
        },
      };
    }
  }

  // Auth endpoints
  async register(data: {
    username: string;
    email: string;
    password: string;
    role: 'User' | 'Admin';
  }) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(data: { email: string; password: string }) {
    const response: any = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (response.success && response.data.token) {
      this.setToken(response.data.token);
    }
    return response;
  }

  async logout() {
    const response = await this.request('/auth/logout', {
      method: 'POST',
    });
    this.clearToken();
    return response;
  }

  async getMe() {
    return this.request('/auth/me', {
      method: 'GET',
    });
  }

  // Alias for getMe
  async getCurrentUser() {
    return this.getMe();
  }

  // Question endpoints
  async getQuestions(params?: {
    page?: number;
    limit?: number;
    sortBy?: string;
    order?: string;
    author?: string;
  }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/questions${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async getQuestion(id: string) {
    return this.request(`/questions/${id}`, {
      method: 'GET',
    });
  }

  async createQuestion(data: {
    title: string;
    content: string;
    tags?: string[];
  }) {
    return this.request('/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async searchQuestions(query: string, limit?: number) {
    const params = new URLSearchParams({ q: query });
    if (limit) params.append('limit', limit.toString());
    return this.request(`/questions/search?${params.toString()}`, {
      method: 'GET',
    });
  }

  // Answer endpoints
  async createAnswer(data: { questionId: string; content: string }) {
    return this.request('/answers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async likeAnswer(answerId: string) {
    return this.request(`/answers/${answerId}/like`, {
      method: 'POST',
    });
  }

  async unlikeAnswer(answerId: string) {
    return this.request(`/answers/${answerId}/like`, {
      method: 'DELETE',
    });
  }

  async getComments(answerId: string) {
    return this.request(`/answers/${answerId}/comments`, {
      method: 'GET',
    });
  }

  async addComment(answerId: string, content: string) {
    return this.request(`/answers/${answerId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  // Chat endpoints
  async getConversations() {
    return this.request('/chat/conversations', {
      method: 'GET',
    });
  }

  async getMessages(userId: string, params?: { limit?: number; before?: string }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/chat/messages/${userId}${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  // Chat request endpoints
  async sendChatRequest(recipientId: string, message?: string) {
    return this.request('/chat/requests', {
      method: 'POST',
      body: JSON.stringify({ recipientId, message }),
    });
  }

  async getChatRequests() {
    return this.request('/chat/requests', {
      method: 'GET',
    });
  }

  async respondToChatRequest(requestId: string, action: 'accept' | 'decline') {
    return this.request(`/chat/requests/${requestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
  }

  async checkChatStatus(partnerId: string) {
    return this.request(`/chat/status/${partnerId}`, {
      method: 'GET',
    });
  }

  // Admin endpoints
  async getUsers(params?: {
    page?: number;
    limit?: number;
    role?: string;
    isActive?: string;
  }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/admin/users${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async updateUser(userId: string, data: Partial<{
    username: string;
    email: string;
    role: string;
    isActive: boolean;
  }>) {
    return this.request(`/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async getApprovalQueue(type?: 'questions' | 'answers' | 'all') {
    const params = type ? `?type=${type}` : '';
    return this.request(`/admin/approval-queue${params}`, {
      method: 'GET',
    });
  }

  async approveQuestion(questionId: string, status: 'approved' | 'rejected') {
    return this.request(`/admin/questions/${questionId}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus: status }),
    });
  }

  async approveAnswer(answerId: string, status: 'approved' | 'rejected') {
    return this.request(`/admin/answers/${answerId}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus: status }),
    });
  }

  async deleteQuestion(questionId: string) {
    return this.request(`/admin/questions/${questionId}`, {
      method: 'DELETE',
    });
  }

  async deleteAnswer(answerId: string) {
    return this.request(`/admin/answers/${answerId}`, {
      method: 'DELETE',
    });
  }

  async resolveQuestion(questionId: string, isResolved: boolean) {
    return this.request(`/admin/questions/${questionId}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ isResolved }),
    });
  }

  // Notifications endpoints
  async getNotifications(params?: { page?: number; limit?: number; unreadOnly?: boolean }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/notifications${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async getUnreadCount() {
    return this.request('/notifications/unread-count', {
      method: 'GET',
    });
  }

  async markNotificationRead(id: string) {
    return this.request(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  async markAllNotificationsRead() {
    return this.request('/notifications/mark-all-read', {
      method: 'PATCH',
    });
  }

  async deleteNotification(id: string) {
    return this.request(`/notifications/${id}`, {
      method: 'DELETE',
    });
  }

  // Bookmarks endpoints
  async getBookmarks(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/bookmarks${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async createBookmark(questionId: string) {
    return this.request('/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ questionId }),
    });
  }

  async removeBookmark(questionId: string) {
    return this.request(`/bookmarks/${questionId}`, {
      method: 'DELETE',
    });
  }

  async isBookmarked(questionId: string) {
    return this.request(`/bookmarks/${questionId}/check`, {
      method: 'GET',
    });
  }

  // Follow endpoints
  async followUser(userId: string) {
    return this.request(`/follows/${userId}`, {
      method: 'POST',
    });
  }

  async unfollowUser(userId: string) {
    return this.request(`/follows/${userId}`, {
      method: 'DELETE',
    });
  }

  async getFollowing(params?: { userId?: string; page?: number; limit?: number }) {
    const { userId, ...rest } = params || {};
    const query = new URLSearchParams(rest as any).toString();
    const endpoint = userId ? `/follows/following/${userId}` : '/follows/following';
    return this.request(`${endpoint}${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async getFollowers(params?: { userId?: string; page?: number; limit?: number }) {
    const { userId, ...rest } = params || {};
    const query = new URLSearchParams(rest as any).toString();
    const endpoint = userId ? `/follows/followers/${userId}` : '/follows/followers';
    return this.request(`${endpoint}${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async isFollowing(userId: string) {
    return this.request(`/follows/${userId}/check`, {
      method: 'GET',
    });
  }

  async getFollowStats(userId?: string) {
    const endpoint = userId ? `/follows/stats/${userId}` : '/follows/stats';
    return this.request(endpoint, {
      method: 'GET',
    });
  }

  // Reports endpoints
  async createReport(data: {
    contentType: 'question' | 'answer' | 'comment';
    contentId: string;
    reason: string;
    description?: string;
  }) {
    return this.request('/reports', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getReports(params?: {
    page?: number;
    limit?: number;
    status?: string;
    contentType?: string;
  }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/reports${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async getReportById(id: string) {
    return this.request(`/reports/${id}`, {
      method: 'GET',
    });
  }

  async updateReportStatus(id: string, data: { status: string; action?: string }) {
    return this.request(`/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // User profile endpoints
  async getUserProfile(userId?: string) {
    const endpoint = userId ? `/users/profile/${userId}` : '/users/profile';
    return this.request(endpoint, {
      method: 'GET',
    });
  }

  async updateProfile(data: { bio?: string; avatar?: string }) {
    return this.request('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async getUserActivity(params?: { userId?: string; page?: number; limit?: number }) {
    const { userId, ...rest } = params || {};
    const query = new URLSearchParams(rest as any).toString();
    const endpoint = userId ? `/users/activity/${userId}` : '/users/activity';
    return this.request(`${endpoint}${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  }

  async searchUsers(query: string) {
    return this.request(`/users/search?q=${encodeURIComponent(query)}`, {
      method: 'GET',
    });
  }

  async requestPasswordReset(email: string) {
    return this.request('/users/request-password-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token: string, newPassword: string) {
    return this.request('/users/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  }

  async verifyEmail(token: string) {
    return this.request('/users/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }

  async sendVerificationEmail() {
    return this.request('/users/send-verification', {
      method: 'POST',
    });
  }

  // Question actions
  async acceptAnswer(questionId: string, answerId: string) {
    return this.request(`/questions/${questionId}/accept/${answerId}`, {
      method: 'POST',
    });
  }

  async unacceptAnswer(questionId: string) {
    return this.request(`/questions/${questionId}/accept`, {
      method: 'DELETE',
    });
  }

  // Question edit and delete
  async updateQuestion(questionId: string, data: { title?: string; content?: string; tags?: string[] }) {
    return this.request(`/questions/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteQuestionById(questionId: string) {
    return this.request(`/questions/${questionId}`, {
      method: 'DELETE',
    });
  }

  // Upload endpoints
  async uploadAvatar(file: File) {
    const token = this.getToken();
    const formData = new FormData();
    formData.append('avatar', file);

    const response = await fetch(`${this.baseUrl}/upload/avatar`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw {
        response: {
          status: response.status,
          data: error,
        },
      };
    }

    return response.json();
  }

  async uploadImage(file: File) {
    const token = this.getToken();
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${this.baseUrl}/upload/image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw {
        response: {
          status: response.status,
          data: error,
        },
      };
    }

    return response.json();
  }

  // Question votes
  async voteQuestion(questionId: string, value: 1 | -1) {
    return this.request(`/question-votes/${questionId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ value }),
    });
  }

  async getUserVote(questionId: string) {
    return this.request(`/question-votes/${questionId}/user-vote`, {
      method: 'GET',
    });
  }

  async getVoteStats(questionId: string) {
    return this.request(`/question-votes/${questionId}/stats`, {
      method: 'GET',
    });
  }
}

const api = new ApiClient(API_BASE);
export default api;
