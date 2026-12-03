import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Edit3,
  Image as ImageIcon,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { MagicalJarIllustration } from '../components/MagicalJarIllustration';
import { PageHeader } from '../components/PageHeader';
import { SecureImage } from '../components/SecureImage';
import { api } from '../services/api';
import type { SavedMemory } from '../types';
import { formatFriendlyDate } from '../utils/dates';

export const LittleThingsPage: React.FC = () => {
  const [memories, setMemories] = useState<SavedMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [revisitMemory, setRevisitMemory] = useState<SavedMemory | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [categoryTag, setCategoryTag] = useState('');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMemories = useCallback(async () => {
    try {
      setError(null);
      const list = await api.listMemories();
      setMemories(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your memories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMemories();
  }, [loadMemories]);

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategoryTag('');
    setImagePath(null);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (mem: SavedMemory) => {
    setEditingId(mem.id);
    setTitle(mem.title || '');
    setContent(mem.content);
    setCategoryTag(mem.category_tag || '');
    setImagePath(mem.image_path);
    setError(null);
    setModalOpen(true);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    try {
      const res = await api.uploadImage(file);
      setImagePath(res.image_path);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        const updated = await api.updateMemory(editingId, {
          title: title.trim() || null,
          content: content.trim(),
          category_tag: categoryTag.trim() || null,
          image_path: imagePath,
        });
        setMemories((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        if (revisitMemory?.id === updated.id) setRevisitMemory(updated);
      } else {
        const created = await api.createMemory({
          title: title.trim() || null,
          content: content.trim(),
          category_tag: categoryTag.trim() || null,
          image_path: imagePath,
        });
        setMemories((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save memory.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteMemory(id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
    if (revisitMemory?.id === id) setRevisitMemory(null);
  };

  const handleRevisitRandom = async () => {
    if (memories.length === 0) return;
    try {
      const picked = await api.getRandomMemory(revisitMemory?.id);
      setRevisitMemory(picked);
    } catch {
      // ignore
    }
  };

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-4">
      <PageHeader
        title="The Little Things"
        subtitle="Little moments that deserve to stay."
        actions={
          <>
            {memories.length > 0 && (
              <button
                type="button"
                onClick={handleRevisitRandom}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full mw-surface text-[var(--mw-accent-gold)] text-xs sm:text-sm font-medium hover:border-[var(--mw-border-strong)] transition cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Revisit a Random Memory
              </button>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add a Little Memory
            </button>
          </>
        }
      />

      {error && (
        <div className="shrink-0 p-3 rounded-2xl mw-surface text-xs text-[var(--mw-accent-rose)]">
          {error}
        </div>
      )}

      {/* Single-Screen Two-Column Layout: Left = Magical Jar Showcase, Right = Saved Memories */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Magical Glass Jar Centerpiece */}
        <section className="lg:col-span-5 relative overflow-hidden rounded-3xl mw-card p-6 flex flex-col items-center justify-center text-center min-h-0">
          <div
            className="absolute inset-0 pointer-events-none opacity-80"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, var(--mw-glow-a), var(--mw-glow-b) 48%, transparent 72%)',
            }}
          />

          <div className="relative z-10 flex flex-col items-center">
            <MagicalJarIllustration
              memoryCount={memories.length}
              onClick={memories.length > 0 ? handleRevisitRandom : openAddModal}
            />

            <p className="font-serif text-xl text-[var(--mw-text-primary)] mt-1">
              {memories.length === 0
                ? 'Waiting for your first golden star'
                : `${memories.length} ${memories.length === 1 ? 'little moment' : 'little moments'} glowing inside`}
            </p>
            <p className="text-xs text-[var(--mw-text-secondary)] mt-1 max-w-xs">
              {memories.length === 0
                ? 'Save a kind text, warm sunlight, or anything that made today feel softer.'
                : 'Tap the jar anytime to pull out a random memory you tucked away.'}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--mw-accent-gold)] text-[#10111F] text-xs font-semibold hover:opacity-95 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add a Little Memory
              </button>
              {memories.length > 0 && (
                <button
                  type="button"
                  onClick={handleRevisitRandom}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-surface text-[var(--mw-text-primary)] text-xs font-medium hover:border-[var(--mw-border-strong)] transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--mw-accent-gold)]" />
                  Pull a Memory
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Spotlight + Scrollable Saved Memories */}
        <section className="lg:col-span-7 flex flex-col gap-3 min-h-0">
          {revisitMemory && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="shrink-0 rounded-3xl mw-card border-[var(--mw-accent-gold)] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--mw-accent-gold)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Picked from your jar
                </span>
                <button
                  type="button"
                  onClick={() => setRevisitMemory(null)}
                  className="text-xs text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              {revisitMemory.title && (
                <h3 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
                  {revisitMemory.title}
                </h3>
              )}
              <p className="text-sm text-[var(--mw-text-secondary)] leading-relaxed">
                {revisitMemory.content}
              </p>
            </motion.div>
          )}

          <div className="flex-1 min-h-0 mw-card rounded-3xl p-5 flex flex-col">
            <h2 className="shrink-0 font-serif text-xl font-medium text-[var(--mw-text-primary)] mb-3">
              Saved memories
            </h2>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-32 rounded-2xl bg-[var(--mw-bg-surface)] animate-pulse" />
                  ))}
                </div>
              ) : memories.length === 0 ? (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center rounded-2xl mw-surface border-dashed p-6 space-y-3">
                  <Sparkles className="w-7 h-7 text-[var(--mw-accent-gold)]" />
                  <h3 className="font-serif text-xl font-medium text-[var(--mw-text-primary)]">
                    No memories in your jar yet
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] max-w-sm">
                    Save a kind message, a warm cup of tea, or a quiet victory so you can revisit it anytime.
                  </p>
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-card text-[var(--mw-accent-gold)] text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save your first memory
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {memories.map((mem) => (
                    <div
                      key={mem.id}
                      className="mw-surface rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-[var(--mw-border-strong)] transition"
                    >
                      <div className="space-y-2">
                        {mem.image_path && (
                          <SecureImage
                            imagePath={mem.image_path}
                            alt={mem.title || 'Saved memory'}
                            className="w-full h-32 rounded-xl object-cover"
                          />
                        )}
                        <div className="flex items-center justify-between gap-2">
                          {mem.category_tag ? (
                            <span className="inline-block px-2 py-0.5 rounded-full mw-card text-[var(--mw-accent-gold)] text-[10px] font-medium">
                              {mem.category_tag}
                            </span>
                          ) : (
                            <span />
                          )}
                          <span className="text-[11px] text-[var(--mw-text-muted)]">
                            {formatFriendlyDate(mem.created_at)}
                          </span>
                        </div>
                        {mem.title && (
                          <h3 className="font-serif text-base font-medium text-[var(--mw-text-primary)]">
                            {mem.title}
                          </h3>
                        )}
                        <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] leading-relaxed whitespace-pre-wrap">
                          {mem.content}
                        </p>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--mw-border)]">
                        <button
                          type="button"
                          onClick={() => openEditModal(mem)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(mem.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-[var(--mw-accent-rose)] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Add / Edit Memory Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="mw-card rounded-3xl max-w-lg w-full p-6 sm:p-7 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-medium text-[var(--mw-text-primary)]">
                {editingId ? 'Edit little memory' : 'Add a little memory'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional title (e.g., Sunset walk, Kind message)..."
              className="w-full px-4 py-2.5 rounded-xl mw-input text-sm"
            />

            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write down the small moment you want to keep..."
              className="w-full px-4 py-3 rounded-xl mw-input text-sm"
            />

            <input
              type="text"
              value={categoryTag}
              onChange={(e) => setCategoryTag(e.target.value)}
              placeholder="Optional tag (e.g., Kindness, Small win, Smile)..."
              className="w-full px-4 py-2 rounded-xl mw-input text-xs"
            />

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl mw-surface hover:border-[var(--mw-border-strong)] text-xs text-[var(--mw-text-secondary)] cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[var(--mw-accent-primary)]" />
                {uploadingImage ? 'Uploading...' : imagePath ? 'Replace photo' : 'Attach optional photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
              {imagePath && (
                <div className="flex items-center gap-3">
                  <SecureImage
                    imagePath={imagePath}
                    alt="Memory preview"
                    className="w-16 h-16 rounded-xl object-cover border border-[var(--mw-border)]"
                  />
                  <button
                    type="button"
                    onClick={() => setImagePath(null)}
                    className="text-xs text-[var(--mw-accent-rose)] underline cursor-pointer"
                  >
                    Remove photo
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-full text-sm text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !content.trim()}
                className="px-6 py-2 rounded-full mw-btn-primary text-sm font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Drop into Jar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
