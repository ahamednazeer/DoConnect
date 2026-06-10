'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function SignUpPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'User' as 'User' | 'Admin',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const { username, email, password, role } = formData;
      await api.register({ username, email, password, role });
      // Auto-login after registration
      await api.login({ email, password });
      router.push('/dashboard');
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || 'Registration failed';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060d1a] grid-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] rounded-lg flex items-center justify-center mx-auto mb-4">
            <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2}>
              <path d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="font-chivo font-bold text-3xl uppercase tracking-wider text-[#e8f4fd] mb-2">DoConnect</h1>
          <p className="text-[#7aa3c8] text-sm">Create Your Account</p>
        </div>

        {/* Signup Form */}
        <div className="card animate-slideUp">
          <h2 className="font-chivo font-bold text-xl uppercase tracking-wide text-[#e8f4fd] mb-6">Sign Up</h2>
          
          {error && (
            <div className="mb-4 p-3 bg-[rgba(240,62,62,0.1)] border border-[rgba(240,62,62,0.3)] rounded-sm text-[#f03e3e] text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[#7aa3c8] text-sm font-medium mb-2">Username</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="input-field"
                placeholder="Choose a username"
                required
                maxLength={50}
              />
            </div>

            <div>
              <label className="block text-[#7aa3c8] text-sm font-medium mb-2">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="input-field"
                placeholder="Enter your email"
                required
                maxLength={255}
              />
            </div>

            <div>
              <label className="block text-[#7aa3c8] text-sm font-medium mb-2">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="input-field"
                placeholder="Create a password"
                required
                minLength={8}
                maxLength={128}
              />
              <p className="text-[#3d6080] text-xs mt-1">
                Min 8 characters with uppercase, lowercase, digit, and special character
              </p>
            </div>

            <div>
              <label className="block text-[#7aa3c8] text-sm font-medium mb-2">Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="input-field"
                placeholder="Confirm your password"
                required
              />
            </div>

            <div>
              <label className="block text-[#7aa3c8] text-sm font-medium mb-2">Role</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="input-field"
              >
                <option value="User">User</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-[#7aa3c8] text-sm">
              Already have an account?{' '}
              <button
                onClick={() => router.push('/')}
                className="text-[#0ea5e9] hover:text-[#38bdf8] font-medium transition-colors"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-[#3d6080] text-xs">
          <p>© 2024 DoConnect. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
