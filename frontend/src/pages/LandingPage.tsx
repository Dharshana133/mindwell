import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Feather,
  Heart,
  Lock,
  MessageCircleHeart,
  Moon,
  Sparkles,
  Stars,
} from 'lucide-react';
import { MindwellLogo } from '../components/MindwellLogo';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Private Notebook & Quick Vent',
    description:
      'Write freely with optional titles, autosaved drafts, voice-to-text, or open "Just Let Me Write" for an empty, quiet sheet.',
    accent: 'bg-[#8BCFC1]/14 text-[#8BCFC1] border-[#8BCFC1]/25',
  },
  {
    icon: MessageCircleHeart,
    title: 'Talk it out',
    description:
      'A calm AI companion with Listen Mode and Help Me Think Mode—never judging, never diagnosing, never reading your journal unasked.',
    accent: 'bg-[#B8A0F5]/14 text-[#B8A0F5] border-[#B8A0F5]/25',
  },
  {
    icon: Stars,
    title: 'The Little Things Jar',
    description:
      'Collect small positive moments, photos, and kind messages inside a glowing keepsake jar to revisit whenever you need warmth.',
    accent: 'bg-[#F0CD83]/14 text-[#F0CD83] border-[#F0CD83]/25',
  },
  {
    icon: Moon,
    title: 'Comfort Corner & Letters',
    description:
      'Slow down with guided breathing, 5-4-3-2-1 grounding, ambient soundscapes, unsent letters, and time-locked letters to future you.',
    accent: 'bg-[#E4A6C8]/14 text-[#E4A6C8] border-[#E4A6C8]/25',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--mw-bg-main)] text-[var(--mw-text-primary)] flex flex-col relative overflow-hidden">
      {/* Subtle Atmospheric Night Gradients */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(184, 160, 245, 0.14), transparent 46%), radial-gradient(circle at 82% 38%, rgba(228, 166, 200, 0.08), transparent 40%), radial-gradient(circle at 15% 75%, rgba(139, 207, 193, 0.07), transparent 40%)',
        }}
      />

      {/* Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <Link to="/" aria-label="Mindwell home">
          <MindwellLogo size="md" />
        </Link>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8A0F5] text-[#10111F] text-sm font-medium hover:bg-[#C7B3F8] transition"
            >
              Enter My Space
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm text-[#B5B2C5] hover:text-[#F5F2FA] hover:bg-[#222440] transition whitespace-nowrap"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#B8A0F5] text-[#10111F] text-xs sm:text-sm font-medium hover:bg-[#C7B3F8] transition whitespace-nowrap"
              >
                Begin quietly
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 pt-10 pb-20 space-y-16">
        <section className="max-w-4xl mx-auto text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1B1D35] border border-[#B8A0F5]/25 text-[#B8A0F5] text-xs font-medium tracking-wide">
              <Feather className="w-3.5 h-3.5 text-[#F0CD83]" />
              <span>Private emotional journaling &amp; quiet comfort</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.12] text-[#F5F2FA]">
              A little space for{' '}
              <span className="bg-gradient-to-r from-[#B8A0F5] via-[#E4A6C8] to-[#F0CD83] bg-clip-text text-transparent">
                everything you feel.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#B5B2C5] max-w-2xl mx-auto leading-relaxed">
              Mindwell is a calm sanctuary inspired by the quiet habit of putting thoughts on paper.
              No mood scores, no streak pressure, no emotional labels—just room to breathe, talk things out, and keep what comforts you.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#B8A0F5] to-[#E4A6C8] text-[#10111F] text-sm font-semibold hover:opacity-95 transition shadow-lg shadow-[#B8A0F5]/15"
              >
                {user ? 'Go to your dashboard' : 'Create your private space'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#1B1D35] border border-[#B8A0F5]/25 text-[#F5F2FA] text-sm font-medium hover:bg-[#222440] transition"
                >
                  I already have a space
                </Link>
              )}
            </div>
          </motion.div>

          {/* Philosophy Cards */}
          <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <div className="p-5 rounded-3xl mw-card">
              <Heart className="w-5 h-5 text-[#E4A6C8] mb-3" />
              <h2 className="font-serif text-lg font-medium text-[#F5F2FA] mb-1">Never judged or scored</h2>
              <p className="text-xs sm:text-sm text-[#B5B2C5] leading-relaxed">
                Your entries are never classified, graded, or turned into emotional performance charts.
              </p>
            </div>
            <div className="p-5 rounded-3xl mw-card">
              <Lock className="w-5 h-5 text-[#8BCFC1] mb-3" />
              <h2 className="font-serif text-lg font-medium text-[#F5F2FA] mb-1">Truly yours</h2>
              <p className="text-xs sm:text-sm text-[#B5B2C5] leading-relaxed">
                Your journal and unsent letters stay private to your account unless you explicitly share an entry.
              </p>
            </div>
            <div className="p-5 rounded-3xl mw-card">
              <Sparkles className="w-5 h-5 text-[#F0CD83] mb-3" />
              <h2 className="font-serif text-lg font-medium text-[#F5F2FA] mb-1">Gentle by design</h2>
              <p className="text-xs sm:text-sm text-[#B5B2C5] leading-relaxed">
                Return every evening or once a month—no streaks, no reminders guilt, just a quiet room.
              </p>
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-6 sm:p-7 rounded-3xl mw-card hover:border-[#B8A0F5]/30 transition"
              >
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-4 ${feat.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-medium text-[#F5F2FA] mb-2">{feat.title}</h3>
                <p className="text-sm text-[#B5B2C5] leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#B8A0F5]/14 py-6 px-6 text-center text-xs text-[#84819B]">
        Mindwell — A quiet, non-judgmental space for your thoughts. Not a substitute for professional care.
      </footer>
    </div>
  );
};
