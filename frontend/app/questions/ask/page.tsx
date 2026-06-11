'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import CreateQuestionForm from '@/components/CreateQuestionForm';

export default function AskQuestionPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/');
      return;
    }
    setIsAuthenticated(true);
    setLoading(false);
  }, [router]);

  if (loading) {
    return (
      <DoConnectLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
        </div>
      </DoConnectLayout>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <DoConnectLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Ask a Question</h1>
          <p className="text-gray-400">
            Get help from our community of developers and experts
          </p>
        </div>

        {/* Form */}
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 md:p-8">
          <CreateQuestionForm />
        </div>
      </div>
    </DoConnectLayout>
  );
}
