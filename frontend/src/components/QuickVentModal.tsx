import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { api } from '../services/api';

interface QuickVentModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const QuickVentModal: React.FC<QuickVentModalProps> = ({ open, onClose, onSaved }) => {
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const handleSave = async () => {
    if (!content.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.createJournal({
        title: null,
        content: content.trim(),
        is_quick_vent: true,
        source: 'quick_vent',
      });
      setContent('');
      setConfirmDiscard(false);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your writing.');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (content.trim() && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setContent('');
    setConfirmDiscard(false);
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#10111F] flex flex-col"
        >
          <header className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-[#B8A0F5]/14">
            <span className="font-serif text-xl text-[#F5F2FA]">Just Let Me Write</span>
            <div className="flex items-center gap-3">
              {confirmDiscard ? (
                <div className="flex items-center gap-2.5 bg-[#E4A6C8]/15 border border-[#E4A6C8]/30 px-3.5 py-1.5 rounded-full text-xs text-[#E4A6C8]">
                  <span>Discard this writing?</span>
                  <button
                    type="button"
                    onClick={handleDiscard}
                    className="font-semibold underline hover:opacity-80 cursor-pointer"
                  >
                    Yes, discard
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="text-[#F5F2FA] hover:opacity-80 cursor-pointer"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleDiscard}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm text-[#B5B2C5] hover:bg-[#222440] hover:text-[#F5F2FA] transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  Discard
                </button>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !content.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-medium bg-[#B8A0F5] text-[#10111F] hover:bg-[#C7B3F8] disabled:opacity-45 transition cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save to Journal'}
              </button>
            </div>
          </header>

          <main className="flex-1 flex flex-col max-w-3xl w-full mx-auto px-6 sm:px-10 py-10">
            {error && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-[#E4A6C8]/15 border border-[#E4A6C8]/30 text-[#E4A6C8] text-sm">
                {error}
              </div>
            )}
            <textarea
              autoFocus
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (confirmDiscard) setConfirmDiscard(false);
              }}
              placeholder="Write whatever is on your mind. No prompts, no rules, nothing else here."
              className="flex-1 w-full resize-none bg-transparent border-0 focus:outline-none text-lg leading-relaxed text-[#F5F2FA] placeholder:text-[#84819B]"
            />
          </main>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
