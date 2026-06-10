'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';

function ResetPasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [token, setToken] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const tokenParam = searchParams.get('token');
    if (!tokenParam) {
      setError('Invalid reset link');
    } else {
      setToken(tokenParam);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!token) {
      setError('Invalid reset link');
      return;
    }

    setLoading(true);

    try {
      await api.resetPassword(token, password);
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060d1a] flex items-center justify-center p-4 grid-bg">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] rounded-sm flex items-center justify-center mx-auto mb-4">
            <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="white"
              strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
          </div>
          <h1 className="font-chivo font-bold text-2xl uppercase tracking-widest text-[#e8f4fd] mb-2">
            Reset Password
          </h1>
          <p className="text-[#7aa3c8] text-sm">
            Enter your new password below
          </p>
        </div>

        {success ? (
          <div className="card space-y-4">
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-[rgba(0,217,126,0.1)] border-2 border-[#00d97e] rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#00d97e"
                  strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <path d="M22 4L12 14.01l-3-3" />
                </svg>
              </div>
              <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-2">Password Reset!</h2>
              <p className="text-[#7aa3c8] text-sm mb-6">
                Your password has been successfully reset. You can now log in with your new password.
              </p>
              <button
                onClick={() => router.push('/')}
                className="btn-primary w-full"
              >
                Go to Login
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card space-y-4">
            {error && (
              <div className="p-3 bg-[rgba(240,62,62,0.1)] border border-[rgba(240,62,62,0.3)] rounded-sm text-[#f03e3e] text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[#e8f4fd] text-sm font-medium mb-2">
                New Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Enter new password"
                required
                minLength={6}
                disabled={loading || !token}
              />
              <p className="text-xs text-[#3d6080] mt-1">
                Minimum 6 characters
              </p>
            </div>

            <div>
              <label className="block text-[#e8f4fd] text-sm font-medium mb-2">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
                placeholder="Confirm new password"
                required
                minLength={6}
                disabled={loading || !token}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="btn-primary w-full"
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="text-sm text-[#0ea5e9] hover:text-[#00d97e] transition-colors"
              >
                Back to Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#060d1a] flex items-center justify-center">
        <div className="text-[#7aa3c8]">Loading...</div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
