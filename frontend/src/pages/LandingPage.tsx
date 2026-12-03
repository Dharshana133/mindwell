import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Feather,
  Heart,
  Lock,
  MailOpen,
  MessageCircleHeart,
  Sparkles,
  SunMedium,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Private Notebook & Quick Vent',
    description:
      'Write freely with optional titles, autosaved drafts, voice-to-text, or open "Just Let Me Write" for an empty, quiet sheet.',
    accent: 'bg-[#E8F0EB] text-[#3B5244]',
  },
  {
    icon: MessageCircleHeart,
    title: 'Talk it out',
    description:
      'A calm AI companion with Listen Mode and Help Me Think Mode—never judging, never diagnosing, never reading your journal unasked.',
    accent: 'bg-[#EEEAF5] text-[#4E4469]',
  },
  {
    icon: MailOpen,
    title: 'Unsent & Future Letters',
    description:
      'Keep "Letters I Never Sent" private, or seal "Letters to Future Me" until tomorrow, next month, or next year.',
    accent: 'bg-[#F6E9E9] text-[#7E4D50]',
  },
  {
    icon: SunMedium,
    title: 'The Little Things & Comfort',
    description:
      'Keep small positive memories with photos in your Little Things Jar, save favorite quotes, and curate your personal comfort collection.',
    accent: 'bg-[#E7F0F6] text-[#3F5C70]',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2E2925] flex flex-col justify-between">
      {/* Navigation */}
      <header className="max-w-6xl w-full mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-serif text-2xl font-medium tracking-tight text-[#2E2925]">
          Mindwell
        </Link>
        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] transition"
            >
              Enter My Space
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-sm text-[#4B443E] hover:bg-[#F4EFE7] transition"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-5 py-2 rounded-full bg-[#2E2925] text-[#FAF7F2] text-sm font-medium hover:bg-[#4B443E] transition"
              >
                Begin quietly
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero + Features (compact single-screen friendly layout) */}
      <main className="flex-1 flex flex-col justify-center max-w-6xl w-full mx-auto px-6 py-4 space-y-8">
        <section className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EEEAF5] text-[#4E4469] text-xs font-medium tracking-wide">
              <Feather className="w-3.5 h-3.5" />
              <span>Private journaling &amp; quiet comfort</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-medium leading-[1.15] text-[#2E2925] max-w-3xl mx-auto">
              A little space for everything you feel.
            </h1>

            <p className="text-sm sm:text-base text-[#6B635B] max-w-2xl mx-auto leading-relaxed">
              Mindwell is a calm personal notebook and comfort space inspired by putting thoughts on paper.
              No mood scores, no streak pressure, no emotional labels—just room to breathe and write honestly.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] transition shadow-sm"
              >
                {user ? 'Go to your dashboard' : 'Create your private space'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#F4EFE7] text-[#4B443E] text-sm font-medium hover:bg-[#EAE2D6] transition"
                >
                  I already have a space
                </Link>
              )}
            </div>
          </motion.div>

          {/* Philosophy strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left"
          >
            <div className="p-4 rounded-2xl bg-white/75 border border-[#EAE2D6]">
              <Heart className="w-4 h-4 text-[#B98386] mb-2" />
              <h2 className="font-serif text-sm font-medium mb-1">Never judged or scored</h2>
              <p className="text-xs text-[#726961] leading-relaxed">
                Your entries are never classified, graded, or turned into charts.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/75 border border-[#EAE2D6]">
              <Lock className="w-4 h-4 text-[#7091AA] mb-2" />
              <h2 className="font-serif text-sm font-medium mb-1">Truly yours</h2>
              <p className="text-xs text-[#726961] leading-relaxed">
                Your journal and unsent letters stay private to your account unless you explicitly share an entry.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/75 border border-[#EAE2D6]">
              <Sparkles className="w-4 h-4 text-[#8D81AC] mb-2" />
              <h2 className="font-serif text-sm font-medium mb-1">Gentle by design</h2>
              <p className="text-xs text-[#726961] leading-relaxed">
                Come back every evening or once a month—no streaks, no missed-day guilt.
              </p>
            </div>
          </motion.div>
        </section>

        {/* Feature Overview */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-5 rounded-2xl bg-white/80 border border-[#EAE2D6] shadow-xs"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${feat.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-serif text-base font-medium text-[#2E2925] mb-1">{feat.title}</h3>
                <p className="text-xs text-[#6B635B] leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-[#EAE2D6] py-4 px-6 text-center text-xs text-[#968D84]">
        Mindwell — A quiet, non-judgmental space for your thoughts. Not a substitute for professional care.
      </footer>
    </div>
  );
};
