'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';

function VerifyEmailForm() {
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setError('Invalid verification link');
      setLoading(false);
    } else {
      verifyEmail(token);
    }
  }, [searchParams]);

  const verifyEmail = async (token: string) => {
    setLoading(true);
    try {
      const response: any = await api.verifyEmail(token);
      if (response.success) {
        setSuccess(true);
      } else {
        setError(response.error?.message || 'Failed to verify email');
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || 
                       err.response?.data?.message || 
                       err.message ||
                       'Failed to verify email';
      setError(errorMsg);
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
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <path d="M22 6l-10 7L2 6" />
            </svg>
          </div>
          <h1 className="font-chivo font-bold text-2xl uppercase tracking-widest text-[#e8f4fd] mb-2">
            Email Verification
          </h1>
        </div>

        <div className="card">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-pulse text-[#7aa3c8] mb-4">
                Verifying your email...
              </div>
              <div className="w-8 h-8 border-2 border-[#0ea5e9] border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          ) : success ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-[rgba(0,217,126,0.1)] border-2 border-[#00d97e] rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#00d97e"
                  strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <path d="M22 4L12 14.01l-3-3" />
                </svg>
              </div>
              <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-2">Email Verified!</h2>
              <p className="text-[#7aa3c8] text-sm mb-6">
                Your email has been successfully verified. You can now access all features.
              </p>
              <button
                onClick={() => router.push('/dashboard')}
                className="btn-primary w-full"
              >
                Go to Dashboard
              </button>
            </div>
          ) : (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-[rgba(240,62,62,0.1)] border-2 border-[#f03e3e] rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#f03e3e"
                  strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M15 9l-6 6M9 9l6 6" />
                </svg>
              </div>
              <h2 className="font-chivo font-bold text-xl text-[#e8f4fd] mb-2">Verification Failed</h2>
              <p className="text-[#7aa3c8] text-sm mb-6">
                {error}
              </p>
              <button
                onClick={() => router.push('/')}
                className="btn-secondary w-full"
              >
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#060d1a] flex items-center justify-center">
        <div className="text-[#7aa3c8]">Loading...</div>
      </div>
    }>
      <VerifyEmailForm />
    </Suspense>
  );
}
