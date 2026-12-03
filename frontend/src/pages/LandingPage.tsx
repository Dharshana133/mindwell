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
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[var(--mw-bg-main)] text-[var(--mw-text-primary)] flex flex-col justify-between relative overflow-x-hidden">
      {/* Subtle Atmospheric Gradients */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, var(--mw-glow-a), transparent 46%), radial-gradient(circle at 82% 38%, var(--mw-glow-b), transparent 40%)',
        }}
      />

      {/* Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-4 flex items-center justify-between shrink-0">
        <Link to="/" aria-label="Mindwell home">
          <MindwellLogo size="md" />
        </Link>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 transition whitespace-nowrap"
            >
              Enter My Space
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] hover:bg-[var(--mw-bg-surface)] transition whitespace-nowrap"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-4 sm:px-5 py-2 rounded-full mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 transition whitespace-nowrap"
              >
                Begin quietly
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 flex flex-col justify-center max-w-6xl w-full mx-auto px-6 py-2 space-y-6">
        <section className="max-w-4xl mx-auto text-center space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-3.5"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full mw-card text-[var(--mw-accent-primary)] text-xs font-medium tracking-wide">
              <Feather className="w-3.5 h-3.5 text-[var(--mw-accent-gold)]" />
              <span>Private emotional journaling &amp; quiet comfort</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-semibold leading-[1.12] text-[var(--mw-text-primary)]">
              A little space for{' '}
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, var(--mw-accent-primary), var(--mw-accent-rose), var(--mw-accent-gold))',
                }}
              >
                everything you feel.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[var(--mw-text-secondary)] max-w-2xl mx-auto leading-relaxed">
              Mindwell is a calm sanctuary inspired by the quiet habit of putting thoughts on paper.
              No mood scores, no streak pressure, no emotional labels—just room to breathe, talk things out, and keep what comforts you.
            </p>

            <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full mw-btn-primary text-sm font-semibold hover:opacity-95 transition"
              >
                {user ? 'Go to your dashboard' : 'Create your private space'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-full mw-card text-[var(--mw-text-primary)] text-sm font-medium hover:border-[var(--mw-border-strong)] transition"
                >
                  I already have a space
                </Link>
              )}
            </div>
          </motion.div>

          {/* Philosophy Cards */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left">
            <div className="p-4 rounded-2xl mw-card">
              <Heart className="w-4 h-4 text-[var(--mw-accent-rose)] mb-2" />
              <h2 className="font-serif text-base font-medium text-[var(--mw-text-primary)] mb-0.5">
                Never judged or scored
              </h2>
              <p className="text-xs text-[var(--mw-text-secondary)] leading-relaxed">
                Your entries are never classified, graded, or turned into emotional performance charts.
              </p>
            </div>
            <div className="p-4 rounded-2xl mw-card">
              <Lock className="w-4 h-4 text-[var(--mw-accent-teal)] mb-2" />
              <h2 className="font-serif text-base font-medium text-[var(--mw-text-primary)] mb-0.5">
                Truly yours
              </h2>
              <p className="text-xs text-[var(--mw-text-secondary)] leading-relaxed">
                Your journal and unsent letters stay private to your account unless you explicitly share an entry.
              </p>
            </div>
            <div className="p-4 rounded-2xl mw-card">
              <Sparkles className="w-4 h-4 text-[var(--mw-accent-gold)] mb-2" />
              <h2 className="font-serif text-base font-medium text-[var(--mw-text-primary)] mb-0.5">
                Gentle by design
              </h2>
              <p className="text-xs text-[var(--mw-text-secondary)] leading-relaxed">
                Return every evening or once a month—no streaks, no reminders guilt, just a quiet room.
              </p>
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-4 sm:p-5 rounded-2xl mw-card hover:border-[var(--mw-border-strong)] transition"
              >
                <div className="w-9 h-9 rounded-xl mw-surface flex items-center justify-center mb-3 text-[var(--mw-accent-primary)]">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-serif text-base font-medium text-[var(--mw-text-primary)] mb-1">
                  {feat.title}
                </h3>
                <p className="text-xs text-[var(--mw-text-secondary)] leading-relaxed">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="relative z-10 border-t border-[var(--mw-border)] py-3.5 px-6 text-center text-xs text-[var(--mw-text-muted)] shrink-0">
        Mindwell — A quiet, non-judgmental space for your thoughts. Not a substitute for professional care.
      </footer>
    </div>
  );
};
