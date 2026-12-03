import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter the name you would like Mindwell to greet you with.');
      return;
    }
    if (password.length < 8) {
      setError('Please choose a password of at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create your account right now.');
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
          <h1 className="font-serif text-3xl font-medium text-[#2E2925]">Create your space</h1>
          <p className="text-sm text-[#726961] mt-1.5">
            A calm, personal place for everything you want to write down.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-2xl bg-[#F6E9E9] border border-[#ECD4D5] text-sm text-[#8F5558]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-[#4B443E] mb-1.5">
                First name or nickname
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="How should we greet you?"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] focus:outline-none focus:border-[#8D81AC] text-sm"
                required
              />
            </div>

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
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] focus:outline-none focus:border-[#8D81AC] text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-[#4B443E] mb-1.5">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] focus:outline-none focus:border-[#8D81AC] text-sm"
                required
              />
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#E8F0EB]/60 text-xs text-[#3B5244]">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Your journal entries and letters belong solely to your account and are never scored or analyzed.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 rounded-full bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Setting up your space...' : 'Create space'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#726961]">
            Already have a space?{' '}
            <Link to="/login" className="text-[#577362] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
