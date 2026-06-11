'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface QuestionVoteButtonProps {
  questionId: string;
  initialVotes: number;
  onVoteChange?: (newVotes: number) => void;
}

export default function QuestionVoteButton({
  questionId,
  initialVotes,
  onVoteChange
}: QuestionVoteButtonProps) {
  const [votes, setVotes] = useState(initialVotes);
  const [userVote, setUserVote] = useState<0 | 1 | -1>(0); // 0: no vote, 1: upvote, -1: downvote
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUserVote();
  }, [questionId]);

  const fetchUserVote = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response: any = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/question-votes/${questionId}/user`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setUserVote(data.data.value);
      }
    } catch (error) {
      console.error('Failed to fetch user vote:', error);
    }
  };

  const handleVote = async (value: 1 | -1) => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please login to vote');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/question-votes/${questionId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ value })
      });
      
      const data = await response.json();
      
      if (data.success) {
        const newVotes = data.data.votes;
        setVotes(newVotes);
        
        // Update user vote state
        if (data.data.action === 'removed') {
          setUserVote(0);
        } else {
          setUserVote(value);
        }

        if (onVoteChange) {
          onVoteChange(newVotes);
        }
        
        toast.success(data.message);
      } else {
        toast.error(data.message || 'Failed to vote');
      }
    } catch (error: any) {
      console.error('Vote error:', error);
      toast.error('Failed to vote');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1">
      {/* Upvote Button */}
      <button
        onClick={() => handleVote(1)}
        disabled={loading}
        className={`p-1 rounded-lg transition-all ${
          userVote === 1
            ? 'text-blue-500 bg-blue-500/10'
            : 'text-gray-400 hover:text-blue-500 hover:bg-blue-500/10'
        } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
        title="Upvote"
      >
        <svg
          className="w-6 h-6"
          fill={userVote === 1 ? 'currentColor' : 'none'}
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 15l7-7 7 7"
          />
        </svg>
      </button>

      {/* Vote Count */}
      <span
        className={`font-bold text-lg min-w-[40px] text-center ${
          userVote === 1
            ? 'text-blue-500'
            : userVote === -1
            ? 'text-red-500'
            : 'text-gray-300'
        }`}
      >
        {votes}
      </span>

      {/* Downvote Button */}
      <button
        onClick={() => handleVote(-1)}
        disabled={loading}
        className={`p-1 rounded-lg transition-all ${
          userVote === -1
            ? 'text-red-500 bg-red-500/10'
            : 'text-gray-400 hover:text-red-500 hover:bg-red-500/10'
        } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
        title="Downvote"
      >
        <svg
          className="w-6 h-6"
          fill={userVote === -1 ? 'currentColor' : 'none'}
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>
    </div>
  );
}
