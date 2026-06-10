'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.requestPasswordReset(email);
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send reset email');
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
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" />
            </svg>
          </div>
          <h1 className="font-chivo font-bold text-2xl uppercase tracking-widest text-[#e8f4fd] mb-2">
            Forgot Password
          </h1>
          <p className="text-[#7aa3c8] text-sm">
            Enter your email and we'll send you a reset link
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
              <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-2">Check Your Email</h2>
              <p className="text-[#7aa3c8] text-sm mb-6">
                If an account exists with {email}, you'll receive a password reset link shortly.
              </p>
              <button
                onClick={() => router.push('/')}
                className="btn-primary w-full"
              >
                Back to Login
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
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="your.email@example.com"
                required
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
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
