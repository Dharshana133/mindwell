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
    <div className="space-y-8">
      <PageHeader
        title="The Little Things"
        subtitle="Little moments that deserve to stay."
        actions={
          <>
            {memories.length > 0 && (
              <button
                type="button"
                onClick={handleRevisitRandom}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full mw-surface text-[#F0CD83] text-xs sm:text-sm font-medium hover:border-[#F0CD83]/45 transition cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Revisit a Random Memory
              </button>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#B8A0F5] to-[#E4A6C8] text-[#10111F] text-xs sm:text-sm font-semibold hover:opacity-95 transition cursor-pointer shadow-md shadow-[#B8A0F5]/15"
            >
              <Plus className="w-4 h-4" />
              Add a Little Memory
            </button>
          </>
        }
      />

      {error && (
        <div className="p-3.5 rounded-2xl bg-[#E4A6C8]/12 border border-[#E4A6C8]/30 text-sm text-[#E4A6C8]">
          {error}
        </div>
      )}

      {/* Signature Magical Glass Jar Centerpiece */}
      <section className="relative overflow-hidden rounded-3xl mw-card p-6 sm:p-10">
        <div
          className="absolute inset-0 pointer-events-none opacity-80"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(184, 160, 245, 0.14), rgba(240, 205, 131, 0.06) 45%, transparent 72%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center text-center max-w-2xl mx-auto">
          <MagicalJarIllustration
            memoryCount={memories.length}
            onClick={memories.length > 0 ? handleRevisitRandom : openAddModal}
          />

          <div className="mt-2 space-y-2">
            <p className="font-serif text-xl sm:text-2xl text-[#F5F2FA]">
              {memories.length === 0
                ? 'Your jar is waiting for its first golden star'
                : `${memories.length} ${memories.length === 1 ? 'little moment' : 'little moments'} glowing inside`}
            </p>
            <p className="text-xs sm:text-sm text-[#B5B2C5]">
              {memories.length === 0
                ? 'Save a kind text, warm sunlight, a quiet win, or anything that made today feel softer.'
                : 'Tap the jar anytime to pull out a random memory you tucked away.'}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F0CD83] text-[#10111F] text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add a Little Memory
            </button>
            {memories.length > 0 && (
              <button
                type="button"
                onClick={handleRevisitRandom}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full mw-surface text-[#F5F2FA] text-sm font-medium hover:border-[#B8A0F5]/40 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#F0CD83]" />
                Pull a Memory
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Spotlight Random Memory Card */}
      {revisitMemory && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl mw-card border-[#F0CD83]/35 p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F0CD83]">
              <Sparkles className="w-3.5 h-3.5" />
              Picked from your jar
            </span>
            <button
              type="button"
              onClick={() => setRevisitMemory(null)}
              className="text-xs text-[#B5B2C5] hover:text-[#F5F2FA] cursor-pointer"
            >
              Dismiss
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className={revisitMemory.image_path ? 'md:col-span-8 space-y-2' : 'md:col-span-12 space-y-2'}>
              {revisitMemory.title && (
                <h3 className="font-serif text-2xl font-medium text-[#F5F2FA]">
                  {revisitMemory.title}
                </h3>
              )}
              <p className="text-sm sm:text-base text-[#F5F2FA]/90 leading-relaxed whitespace-pre-wrap">
                {revisitMemory.content}
              </p>
              <p className="text-xs text-[#84819B]">
                Saved {formatFriendlyDate(revisitMemory.created_at)}
                {revisitMemory.category_tag ? ` • ${revisitMemory.category_tag}` : ''}
              </p>
            </div>
            {revisitMemory.image_path && (
              <div className="md:col-span-4">
                <SecureImage
                  imagePath={revisitMemory.image_path}
                  alt={revisitMemory.title || 'Saved memory'}
                  className="w-full h-44 rounded-2xl object-cover border border-[#B8A0F5]/20"
                />
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* Saved Memories Grid */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-medium text-[#F5F2FA]">Saved memories</h2>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-3xl bg-[#1B1D35] animate-pulse" />
            ))}
          </div>
        ) : memories.length === 0 ? (
          <div className="mw-card rounded-3xl p-10 text-center space-y-3 border-dashed border-[#F0CD83]/25">
            <Sparkles className="w-7 h-7 text-[#F0CD83] mx-auto" />
            <h3 className="font-serif text-xl font-medium text-[#F5F2FA]">
              No memories in your jar yet
            </h3>
            <p className="text-sm text-[#B5B2C5] max-w-md mx-auto">
              Whenever something small makes you smile—a cup of warm tea, a kind word, a quiet victory—add it here so you can come back to it on heavier days.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 mt-2 px-5 py-2.5 rounded-full bg-[#F0CD83]/18 border border-[#F0CD83]/35 text-[#F0CD83] text-xs font-medium hover:bg-[#F0CD83]/28 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Save your first memory
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {memories.map((mem) => (
              <div
                key={mem.id}
                className="mw-card rounded-3xl p-5 flex flex-col justify-between gap-4 hover:border-[#F0CD83]/30 transition"
              >
                <div className="space-y-2.5">
                  {mem.image_path && (
                    <SecureImage
                      imagePath={mem.image_path}
                      alt={mem.title || 'Saved memory'}
                      className="w-full h-40 rounded-2xl object-cover border border-[#B8A0F5]/15"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    {mem.category_tag ? (
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F0CD83]/15 border border-[#F0CD83]/25 text-[#F0CD83] text-[11px] font-medium">
                        {mem.category_tag}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="text-[11px] text-[#84819B]">
                      {formatFriendlyDate(mem.created_at)}
                    </span>
                  </div>
                  {mem.title && (
                    <h3 className="font-serif text-lg font-medium text-[#F5F2FA]">{mem.title}</h3>
                  )}
                  <p className="text-sm text-[#B5B2C5] leading-relaxed whitespace-pre-wrap">
                    {mem.content}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#B8A0F5]/12">
                  <button
                    type="button"
                    onClick={() => openEditModal(mem)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[#B5B2C5] hover:bg-[#222440] hover:text-[#F5F2FA] transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(mem.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[#E4A6C8] hover:bg-[#E4A6C8]/15 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Memory Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="mw-card rounded-3xl max-w-lg w-full p-6 sm:p-7 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-medium text-[#F5F2FA]">
                {editingId ? 'Edit little memory' : 'Add a little memory'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full text-[#B5B2C5] hover:bg-[#222440] cursor-pointer"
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
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA] placeholder:text-[#84819B] focus:outline-none focus:border-[#F0CD83]"
            />

            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write down the small moment you want to keep..."
              className="w-full px-4 py-3 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA] placeholder:text-[#84819B] focus:outline-none focus:border-[#F0CD83]"
            />

            <input
              type="text"
              value={categoryTag}
              onChange={(e) => setCategoryTag(e.target.value)}
              placeholder="Optional tag (e.g., Kindness, Small win, Smile)..."
              className="w-full px-4 py-2 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-xs text-[#F5F2FA] placeholder:text-[#84819B] focus:outline-none"
            />

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl mw-surface hover:border-[#B8A0F5]/35 text-xs text-[#B5B2C5] cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[#B8A0F5]" />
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
                    className="w-16 h-16 rounded-xl object-cover border border-[#B8A0F5]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setImagePath(null)}
                    className="text-xs text-[#E4A6C8] underline cursor-pointer"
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
                className="px-4 py-2 rounded-full text-sm text-[#B5B2C5] hover:bg-[#222440] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !content.trim()}
                className="px-6 py-2 rounded-full bg-gradient-to-r from-[#F0CD83] to-[#E4A6C8] text-[#10111F] text-sm font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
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
