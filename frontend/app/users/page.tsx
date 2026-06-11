'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import FollowButton from '@/components/FollowButton';
import ReputationBadge from '@/components/ReputationBadge';
import api from '@/lib/api';

interface User {
  userId: string;
  username: string;
  email: string;
  role: string;
  reputation: number;
  bio?: string;
  questionCount?: number;
  answerCount?: number;
}

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchTopUsers();
  }, []);

  const fetchTopUsers = async () => {
    try {
      // Use search with empty query to get all users
      const response: any = await api.searchUsers('');
      if (response.success) {
        setUsers(response.data.users || []);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    
    if (query.trim().length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    try {
      const response: any = await api.searchUsers(query);
      if (response.success) {
        setSearchResults(response.data.users || []);
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setSearching(false);
    }
  };

  const displayUsers = searchQuery.trim().length >= 2 ? searchResults : users;

  return (
    <DoConnectLayout title="Users">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd] mb-2">Community Members</h1>
          <p className="text-[#7aa3c8] text-sm">Connect with other developers</p>
        </div>

        {/* Search */}
        <div className="card">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search users by username or email..."
              className="w-full px-4 py-3 pl-10 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        {/* Users List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-pulse text-[#7aa3c8]">Loading users...</div>
          </div>
        ) : displayUsers.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-[#7aa3c8] mb-2">
              {searchQuery.trim().length >= 2 ? 'No users found' : 'No users available'}
            </p>
            {searchQuery.trim().length >= 2 && (
              <p className="text-sm text-[#3d6080]">Try a different search term</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayUsers.map((user) => (
              <div key={user.userId} className="card card-hover">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div
                    className="w-16 h-16 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold text-xl flex-shrink-0 cursor-pointer"
                    onClick={() => router.push(`/users/${user.userId}`)}
                  >
                    {user.username.charAt(0).toUpperCase()}
                  </div>

                  {/* User Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3
                        className="font-chivo font-bold text-lg text-[#e8f4fd] cursor-pointer hover:text-[#0ea5e9] transition-colors"
                        onClick={() => router.push(`/users/${user.userId}`)}
                      >
                        {user.username}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-sm text-xs font-mono font-bold uppercase tracking-wider border ${
                          user.role === 'Admin'
                            ? 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)] border-[rgba(245,158,11,0.3)]'
                            : 'text-[#0ea5e9] bg-[rgba(14,165,233,0.1)] border-[rgba(14,165,233,0.3)]'
                        }`}
                      >
                        {user.role}
                      </span>
                    </div>

                    {user.bio && (
                      <p className="text-sm text-[#7aa3c8] mb-2 line-clamp-2">{user.bio}</p>
                    )}

                    <div className="flex items-center gap-4 mb-3">
                      <ReputationBadge reputation={user.reputation || 0} size="sm" />
                      {user.questionCount !== undefined && (
                        <span className="text-xs text-[#3d6080]">
                          {user.questionCount} questions
                        </span>
                      )}
                      {user.answerCount !== undefined && (
                        <span className="text-xs text-[#3d6080]">
                          {user.answerCount} answers
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => router.push(`/users/${user.userId}`)}
                        className="text-sm px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                      >
                        View Profile
                      </button>
                      <FollowButton userId={user.userId} size="sm" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DoConnectLayout>
  );
}
