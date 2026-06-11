'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import ReputationBadge from '@/components/ReputationBadge';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { getAssetUrl } from '@/lib/utils';

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'activity'>('overview');
  const [formData, setFormData] = useState({
    bio: '',
    avatar: '',
  });
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchProfile();
    fetchActivity();
  }, []);

  const fetchProfile = async () => {
    try {
      const response: any = await api.getUserProfile();
      console.log('Profile response:', response); // Debug log
      if (response.success) {
        setProfile(response.data);
        setFormData({
          bio: response.data?.user?.bio || '',
          avatar: response.data?.user?.avatar || '',
        });
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActivity = async () => {
    try {
      const response: any = await api.getUserActivity({ limit: 20 });
      console.log('Activity response:', response); // Debug log
      if (response.success) {
        setActivity(response.data?.activities || []);
      }
    } catch (error) {
      console.error('Failed to fetch activity:', error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await api.updateProfile(formData);
      setSuccess('Profile updated successfully');
      setEditing(false);
      fetchProfile();
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Failed to update profile';
      setError(errorMsg);
    }
  };

  const handleSendVerification = async () => {
    try {
      await api.sendVerificationEmail();
      setSuccess('Verification email sent! Please check your inbox.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send verification email');
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const response: any = await api.uploadAvatar(file);
      if (response.success) {
        setFormData({ ...formData, avatar: response.data.url });
        setProfile({
          ...profile,
          user: { ...profile.user, avatar: response.data.url }
        });
        toast.success('Avatar uploaded successfully');
      }
    } catch (err: any) {
      console.error('Avatar upload error:', err);
      toast.error(err.response?.data?.message || 'Failed to upload avatar');
    } finally {
      setUploading(false);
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

  if (loading) {
    return (
      <DoConnectLayout title="Profile">
        <div className="text-center py-12">
          <div className="animate-pulse text-[#7aa3c8]">Loading profile...</div>
        </div>
      </DoConnectLayout>
    );
  }

  const user = profile?.user;
  const stats = profile?.stats;

  return (
    <DoConnectLayout title="Profile">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Profile Header */}
        <div className="card">
          <div className="flex flex-col md:flex-row items-start gap-6">
            {/* Avatar */}
            <div className="relative group">
              {user?.avatar ? (
                <img 
                  src={getAssetUrl(user.avatar) || ''} 
                  alt={user.username}
                  className="w-24 h-24 rounded-full object-cover"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold text-3xl flex-shrink-0">
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute inset-0 w-24 h-24 rounded-full bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                title="Change avatar"
              >
                {uploading ? (
                  <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                  </svg>
                ) : (
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd]">{user?.username}</h1>
                <span className={`px-3 py-1 rounded-sm text-xs font-mono font-bold uppercase tracking-widest border
                  ${user?.role === 'Admin' 
                    ? 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)] border-[rgba(245,158,11,0.3)]'
                    : 'text-[#0ea5e9] bg-[rgba(14,165,233,0.1)] border-[rgba(14,165,233,0.3)]'
                  }`}>
                  {user?.role}
                </span>
              </div>
              
              <p className="text-[#7aa3c8] text-sm mb-3">{user?.email}</p>

              {!user?.emailVerified && (
                <div className="mb-3 p-3 bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.3)] rounded-sm">
                  <div className="flex items-start gap-2">
                    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={2}>
                      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                      <path d="M12 9v4M12 17h.01" />
                    </svg>
                    <div className="flex-1">
                      <p className="text-[#f59e0b] text-sm mb-2">Email not verified</p>
                      <button onClick={handleSendVerification} className="text-xs text-[#0ea5e9] hover:text-[#00d97e] underline">
                        Resend verification email
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <ReputationBadge reputation={user?.reputation || 0} size="md" />
                <button
                  onClick={() => router.push('/bookmarks')}
                  className="text-sm text-[#7aa3c8] hover:text-[#0ea5e9] transition-colors"
                >
                  Bookmarks
                </button>
              </div>

              {user?.bio && (
                <p className="mt-3 text-[#7aa3c8] text-sm">{user.bio}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              {!editing && (
                <button onClick={() => setEditing(true)} className="btn-secondary">
                  Edit Profile
                </button>
              )}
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

        {/* Edit Form */}
        {editing && (
          <div className="card">
            <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">Edit Profile</h2>
            
            {error && (
              <div className="mb-4 p-3 bg-[rgba(240,62,62,0.1)] border border-[rgba(240,62,62,0.3)] rounded-sm text-[#f03e3e] text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 p-3 bg-[rgba(0,217,126,0.1)] border border-[rgba(0,217,126,0.3)] rounded-sm text-[#00d97e] text-sm">
                {success}
              </div>
            )}

            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-[#e8f4fd] text-sm font-medium mb-2">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="input-field min-h-[100px] resize-y"
                  placeholder="Tell us about yourself..."
                  maxLength={500}
                />
                <p className="text-xs text-[#3d6080] mt-1">{formData.bio.length} / 500 characters</p>
              </div>

              <div className="flex gap-2">
                <button type="submit" className="btn-primary">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setError('');
                    setSuccess('');
                    setFormData({
                      bio: user?.bio || '',
                      avatar: user?.avatar || '',
                    });
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {success && !editing && (
          <div className="p-3 bg-[rgba(0,217,126,0.1)] border border-[rgba(0,217,126,0.3)] rounded-sm text-[#00d97e] text-sm">
            {success}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[#1e3a5f]">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'overview'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'activity'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Activity
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' ? (
          <div className="card">
            <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-4">Account Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-[#7aa3c8] text-sm font-medium mb-1">Username</label>
                <p className="text-[#e8f4fd]">{user?.username}</p>
              </div>
              <div>
                <label className="block text-[#7aa3c8] text-sm font-medium mb-1">Email</label>
                <div className="flex items-center gap-2">
                  <p className="text-[#e8f4fd]">{user?.email}</p>
                  {user?.emailVerified ? (
                    <span className="text-xs text-[#00d97e]">✓ Verified</span>
                  ) : (
                    <span className="text-xs text-[#f59e0b]">Not verified</span>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-[#7aa3c8] text-sm font-medium mb-1">Role</label>
                <p className="text-[#e8f4fd]">{user?.role}</p>
              </div>
              <div>
                <label className="block text-[#7aa3c8] text-sm font-medium mb-1">Member Since</label>
                <p className="text-[#e8f4fd]">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {activity.length === 0 ? (
              <div className="card text-center py-12">
                <p className="text-[#7aa3c8]">No activity yet</p>
              </div>
            ) : (
              activity.map((item, index) => (
                <div
                  key={index}
                  className="card hover:border-[#0ea5e9] transition-all cursor-pointer"
                  onClick={() => {
                    if (item.type === 'question') {
                      router.push(`/questions/${item.id}`);
                    } else if (item.type === 'answer') {
                      router.push(`/questions/${item.questionId}`);
                    }
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded flex items-center justify-center flex-shrink-0 ${
                      item.type === 'question' 
                        ? 'bg-[rgba(14,165,233,0.1)] text-[#0ea5e9]'
                        : 'bg-[rgba(0,217,126,0.1)] text-[#00d97e]'
                    }`}>
                      {item.type === 'question' ? 'Q' : 'A'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold uppercase ${
                          item.type === 'question' ? 'text-[#0ea5e9]' : 'text-[#00d97e]'
                        }`}>
                          {item.type}
                        </span>
                        <span className="text-xs text-[#3d6080]">{timeAgo(item.createdAt)}</span>
                      </div>
                      <h3 className="font-medium text-[#e8f4fd] mb-1">
                        {item.type === 'question' ? item.title : item.questionTitle}
                      </h3>
                      <p className="text-sm text-[#7aa3c8] line-clamp-2">{item.content}</p>
                      {item.type === 'question' && item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {item.tags.slice(0, 3).map((tag: string, i: number) => (
                            <span key={i} className="text-xs px-2 py-0.5 bg-[rgba(14,165,233,0.1)] text-[#0ea5e9] rounded">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {item.type === 'answer' && (
                        <div className="flex items-center gap-2 mt-2 text-xs text-[#3d6080]">
                          <span>{item.likeCount} like{item.likeCount !== 1 ? 's' : ''}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </DoConnectLayout>
  );
}
