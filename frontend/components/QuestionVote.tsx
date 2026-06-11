'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

interface QuestionVoteProps {
  questionId: string;
  initialUpvotes: number;
  initialDownvotes: number;
  initialVoteScore: number;
}

export default function QuestionVote({
  questionId,
  initialUpvotes = 0,
  initialDownvotes = 0,
  initialVoteScore = 0,
}: QuestionVoteProps) {
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [downvotes, setDownvotes] = useState(initialDownvotes);
  const [voteScore, setVoteScore] = useState(initialVoteScore);
  const [userVote, setUserVote] = useState<'upvote' | 'downvote' | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch user's current vote
  useEffect(() => {
    const fetchUserVote = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/question-votes/${questionId}/vote`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();
        if (data.success) {
          setUserVote(data.data.voteType);
        }
      } catch (error) {
        console.error('Failed to fetch user vote:', error);
      }
    };

    fetchUserVote();
  }, [questionId]);

  const handleVote = async (voteType: 'upvote' | 'downvote') => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please login to vote');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/question-votes/${questionId}/vote`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ voteType }),
        }
      );

      const data = await response.json();

      if (data.success) {
        setUpvotes(data.data.upvotes);
        setDownvotes(data.data.downvotes);
        setVoteScore(data.data.voteScore);
        setUserVote(data.data.userVote);
      } else {
        toast.error(data.message || 'Failed to vote');
      }
    } catch (error) {
      console.error('Vote error:', error);
      toast.error('Failed to vote');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        onClick={() => handleVote('upvote')}
        disabled={loading}
        className={`p-2 rounded hover:bg-gray-700 disabled:opacity-50 ${
          userVote === 'upvote' ? 'text-green-500' : 'text-gray-400'
        }`}
        title="Upvote"
      >
        <svg
          className="w-6 h-6"
          fill={userVote === 'upvote' ? 'currentColor' : 'none'}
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

      <div className="text-xl font-bold text-white">{voteScore}</div>

      <button
        onClick={() => handleVote('downvote')}
        disabled={loading}
        className={`p-2 rounded hover:bg-gray-700 disabled:opacity-50 ${
          userVote === 'downvote' ? 'text-red-500' : 'text-gray-400'
        }`}
        title="Downvote"
      >
        <svg
          className="w-6 h-6"
          fill={userVote === 'downvote' ? 'currentColor' : 'none'}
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

      <div className="text-xs text-gray-500 mt-1">
        <span className="text-green-500">{upvotes}↑</span>
        {' / '}
        <span className="text-red-500">{downvotes}↓</span>
      </div>
    </div>
  );
}
