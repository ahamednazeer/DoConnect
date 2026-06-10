'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/api';

interface FollowButtonProps {
  userId: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function FollowButton({ userId, size = 'md' }: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkFollowing();
  }, [userId]);

  const checkFollowing = async () => {
    try {
      const response: any = await api.isFollowing(userId);
      setIsFollowing(response.isFollowing);
    } catch (error) {
      console.error('Failed to check follow status:', error);
    }
  };

  const handleToggle = async () => {
    if (loading) return;
    setLoading(true);

    try {
      if (isFollowing) {
        await api.unfollowUser(userId);
        setIsFollowing(false);
      } else {
        await api.followUser(userId);
        setIsFollowing(true);
      }
    } catch (error: any) {
      console.error('Failed to toggle follow:', error);
      alert(error.response?.data?.message || 'Failed to update follow status');
    } finally {
      setLoading(false);
    }
  };

  const sizes = {
    sm: 'px-3 py-1 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-2.5 text-base',
  };

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`${sizes[size]} rounded font-medium transition-all ${
        isFollowing
          ? 'bg-[rgba(14,165,233,0.1)] text-[#0ea5e9] border border-[#0ea5e9] hover:bg-[rgba(14,165,233,0.2)]'
          : 'bg-gradient-to-r from-[#0ea5e9] to-[#00d97e] text-white hover:opacity-90'
      } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {loading ? 'Loading...' : isFollowing ? 'Following' : 'Follow'}
    </button>
  );
}
