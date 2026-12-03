import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center px-6 py-12">
      <div className="max-w-md w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-[#726961] hover:text-[#2E2925] mb-8 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Mindwell
        </Link>

        <div className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-8 shadow-xs">
          <h1 className="font-serif text-3xl font-medium text-[#2E2925]">Welcome back</h1>
          <p className="text-sm text-[#726961] mt-1.5">
            Step back into your quiet space whenever you are ready.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-2xl bg-[#F6E9E9] border border-[#ECD4D5] text-sm text-[#8F5558]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#4B443E] mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] focus:outline-none focus:border-[#8D81AC] text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#4B443E] mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] focus:outline-none focus:border-[#8D81AC] text-sm"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 rounded-full bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Opening your space...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#726961]">
            New to Mindwell?{' '}
            <Link to="/register" className="text-[#577362] font-medium hover:underline">
              Create your space
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
