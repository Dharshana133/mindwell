import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bug,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  Moon,
  Pause,
  Play,
  Sparkles,
  Square,
  Trees,
  Volume2,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';

type BreathPhase = 'idle' | 'inhale' | 'hold' | 'exhale';
type SoundId =
  | 'rain'
  | 'ocean'
  | 'forest'
  | 'wind'
  | 'fireplace'
  | 'crickets'
  | 'stream'
  | 'cosmic';

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Look around softly and notice 5 things you can see.' },
  { count: 4, sense: 'Feel', prompt: 'Notice 4 textures or sensations you can physically feel.' },
  { count: 3, sense: 'Hear', prompt: 'Listen gently for 3 sounds near you or far away.' },
  { count: 2, sense: 'Smell', prompt: 'Notice 2 scents in the air around you.' },
  {
    count: 1,
    sense: 'Taste or Appreciate',
    prompt: 'Notice 1 taste, or one quiet thing you appreciate right now.',
  },
];

const SOUNDS: {
  id: SoundId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'rain', label: 'Rain', description: 'Soft rainfall', icon: CloudRain },
  { id: 'ocean', label: 'Ocean', description: 'Rolling tide', icon: Waves },
  { id: 'forest', label: 'Forest', description: 'Rustling leaves', icon: Trees },
  { id: 'wind', label: 'Wind', description: 'Evening breeze', icon: Wind },
  { id: 'fireplace', label: 'Fireplace', description: 'Warm hearth', icon: Flame },
  { id: 'crickets', label: 'Night Crickets', description: 'Quiet midnight', icon: Bug },
  { id: 'stream', label: 'Soft Stream', description: 'Gentle brook', icon: Droplets },
  { id: 'cosmic', label: 'Cosmic Hum', description: 'Warm ambient pad', icon: Sparkles },
];

export const ComfortCornerPage: React.FC = () => {
  const [breathActive, setBreathActive] = useState(false);
  const [breathPaused, setBreathPaused] = useState(false);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('idle');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState(0);

  const [groundingStep, setGroundingStep] = useState(0);
  const [groundingNotes, setGroundingNotes] = useState<string[]>(['', '', '', '', '']);

  const [playingSound, setPlayingSound] = useState<SoundId | null>(null);
  const [volume, setVolume] = useState(0.35);
  const [audioSupported, setAudioSupported] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const cleanupSoundRef = useRef<(() => void) | null>(null);

  const [noWordsMode, setNoWordsMode] = useState(false);

  useEffect(() => {
    if (!breathActive || breathPaused) return;
    const phases: { phase: Exclude<BreathPhase, 'idle'>; duration: number }[] = [
      { phase: 'inhale', duration: 4 },
      { phase: 'hold', duration: 4 },
      { phase: 'exhale', duration: 6 },
    ];
    let idx = 0;
    let remaining = phases[0].duration;

    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        idx = (idx + 1) % phases.length;
        remaining = phases[idx].duration;
        setBreathPhase(phases[idx].phase);
      }
      setPhaseSecondsLeft(remaining);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [breathActive, breathPaused]);

  const startBreathing = () => {
    setBreathPhase('inhale');
    setPhaseSecondsLeft(4);
    setBreathActive(true);
    setBreathPaused(false);
  };

  const pauseBreathing = () => setBreathPaused((p) => !p);

  const stopBreathing = () => {
    setBreathActive(false);
    setBreathPaused(false);
    setBreathPhase('idle');
    setPhaseSecondsLeft(0);
  };

  const stopAmbientAudio = () => {
    cleanupSoundRef.current?.();
    cleanupSoundRef.current = null;
    setPlayingSound(null);
  };

  useEffect(() => {
    return () => {
      cleanupSoundRef.current?.();
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(volume * 0.35, audioCtxRef.current.currentTime, 0.1);
    }
  }, [volume]);

  const toggleSound = async (soundId: SoundId) => {
    if (playingSound === soundId) {
      stopAmbientAudio();
      return;
    }

    stopAmbientAudio();

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      setAudioSupported(false);
      return;
    }

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.35;
      masterGainRef.current = masterGain;
      masterGain.connect(ctx.destination);

      const stopCallbacks: (() => void)[] = [];

      // Helper for pink-ish noise buffer
      const createNoiseBuffer = (seconds = 3, withCrackle = false) => {
        const bufferSize = ctx.sampleRate * seconds;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          let sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;
          if (withCrackle && Math.random() < 0.00045) {
            sample += (Math.random() * 2 - 1) * 0.45;
          }
          output[i] = sample;
        }
        return buffer;
      };

      if (soundId === 'cosmic') {
        const freqs = [110, 164.81, 220];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.value = f;
          oscGain.gain.value = idx === 0 ? 0.22 : 0.09;
          osc.connect(oscGain);
          oscGain.connect(masterGain);
          osc.start();
          stopCallbacks.push(() => {
            osc.stop();
            osc.disconnect();
            oscGain.disconnect();
          });
        });
      } else if (soundId === 'crickets') {
        const baseNoise = ctx.createBufferSource();
        baseNoise.buffer = createNoiseBuffer(3);
        baseNoise.loop = true;
        const nightFilter = ctx.createBiquadFilter();
        nightFilter.type = 'lowpass';
        nightFilter.frequency.value = 320;
        const nightGain = ctx.createGain();
        nightGain.gain.value = 0.35;
        baseNoise.connect(nightFilter);
        nightFilter.connect(nightGain);
        nightGain.connect(masterGain);
        baseNoise.start();

        const chirpOsc = ctx.createOscillator();
        const chirpGain = ctx.createGain();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        chirpOsc.type = 'sine';
        chirpOsc.frequency.value = 3900;
        chirpGain.gain.value = 0.02;
        lfo.frequency.value = 2.4;
        lfoGain.gain.value = 0.025;
        lfo.connect(lfoGain);
        lfoGain.connect(chirpGain.gain);
        chirpOsc.connect(chirpGain);
        chirpGain.connect(masterGain);
        chirpOsc.start();
        lfo.start();

        stopCallbacks.push(() => {
          baseNoise.stop();
          baseNoise.disconnect();
          chirpOsc.stop();
          chirpOsc.disconnect();
          lfo.stop();
          lfo.disconnect();
          nightFilter.disconnect();
          nightGain.disconnect();
          chirpGain.disconnect();
          lfoGain.disconnect();
        });
      } else {
        const source = ctx.createBufferSource();
        source.buffer = createNoiseBuffer(3, soundId === 'fireplace');
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        let lfo: OscillatorNode | null = null;
        let lfoGain: GainNode | null = null;

        if (soundId === 'rain') {
          filter.type = 'bandpass';
          filter.frequency.value = 1100;
          filter.Q.value = 0.6;
        } else if (soundId === 'ocean') {
          filter.type = 'lowpass';
          filter.frequency.value = 420;
          lfo = ctx.createOscillator();
          lfoGain = ctx.createGain();
          lfo.frequency.value = 0.12;
          lfoGain.gain.value = 260;
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
        } else if (soundId === 'forest') {
          filter.type = 'bandpass';
          filter.frequency.value = 620;
          filter.Q.value = 0.9;
        } else if (soundId === 'wind') {
          filter.type = 'lowpass';
          filter.frequency.value = 340;
          lfo = ctx.createOscillator();
          lfoGain = ctx.createGain();
          lfo.frequency.value = 0.18;
          lfoGain.gain.value = 180;
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
        } else if (soundId === 'fireplace') {
          filter.type = 'lowpass';
          filter.frequency.value = 780;
        } else if (soundId === 'stream') {
          filter.type = 'bandpass';
          filter.frequency.value = 920;
          filter.Q.value = 1.2;
          lfo = ctx.createOscillator();
          lfoGain = ctx.createGain();
          lfo.frequency.value = 0.55;
          lfoGain.gain.value = 240;
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
        }

        source.connect(filter);
        filter.connect(masterGain);
        source.start();

        stopCallbacks.push(() => {
          source.stop();
          source.disconnect();
          lfo?.stop();
          lfo?.disconnect();
          lfoGain?.disconnect();
          filter.disconnect();
        });
      }

      cleanupSoundRef.current = () => {
        stopCallbacks.forEach((fn) => {
          try {
            fn();
          } catch {
            // ignore
          }
        });
        try {
          masterGain.disconnect();
        } catch {
          // ignore
        }
      };

      setPlayingSound(soundId);
    } catch {
      setAudioSupported(false);
    }
  };

  const circleScale =
    breathPhase === 'inhale' ? 1.24 : breathPhase === 'hold' ? 1.24 : breathPhase === 'exhale' ? 0.9 : 1;

  const breathLabel =
    breathPhase === 'inhale'
      ? 'Breathe in'
      : breathPhase === 'hold'
      ? 'Hold gently'
      : breathPhase === 'exhale'
      ? 'Breathe out'
      : 'Ready when you are';

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-3.5">
      <PageHeader
        title="Comfort Corner"
        subtitle="Slow down, breathe, or simply rest here without needing to explain anything."
      />

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 lg:grid-rows-2 gap-4">
        {/* Card 1: Breathing Circle */}
        <section className="relative overflow-hidden mw-card rounded-3xl p-5 flex flex-col items-center justify-between text-center min-h-0">
          <div
            className="absolute inset-0 pointer-events-none opacity-65"
            style={{
              background: 'radial-gradient(circle at 50% 45%, var(--mw-glow-a), transparent 62%)',
            }}
          />

          <div className="relative z-10">
            <h2 className="font-serif text-xl font-medium text-[var(--mw-text-primary)]">
              Breathing Circle
            </h2>
            <p className="text-xs text-[var(--mw-text-secondary)]">
              4s inhale • 4s gentle hold • 6s slow exhale
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-center my-2 h-36 w-36">
            <motion.div
              animate={{ scale: circleScale }}
              transition={{
                duration: breathPhase === 'exhale' ? 6 : breathPhase === 'inhale' ? 4 : 0.6,
                ease: 'easeInOut',
              }}
              className="w-28 h-28 rounded-full border border-[var(--mw-border-strong)] flex flex-col items-center justify-center shadow-lg"
              style={{
                background:
                  'linear-gradient(135deg, var(--mw-glow-a), var(--mw-glow-b))',
              }}
            >
              <span className="font-serif text-sm font-medium text-[var(--mw-text-primary)]">
                {breathLabel}
              </span>
              {breathActive && (
                <span className="text-xs text-[var(--mw-accent-gold)] mt-0.5 font-medium">
                  {phaseSecondsLeft}s
                </span>
              )}
            </motion.div>
          </div>

          <div className="relative z-10 flex items-center gap-2.5">
            {!breathActive ? (
              <button
                type="button"
                onClick={startBreathing}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full mw-btn-primary text-xs font-semibold hover:opacity-95 transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Start Breathing
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={pauseBreathing}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full mw-surface text-[var(--mw-text-primary)] text-xs font-medium cursor-pointer"
                >
                  {breathPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {breathPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={stopBreathing}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full mw-surface text-[var(--mw-accent-rose)] text-xs font-medium cursor-pointer"
                >
                  <Square className="w-3 h-3" />
                  Stop
                </button>
              </>
            )}
          </div>
        </section>

        {/* Card 2: 5-4-3-2-1 Grounding */}
        <section className="mw-card rounded-3xl p-5 flex flex-col justify-between min-h-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[var(--mw-accent-teal)]" />
              <h2 className="font-serif text-xl font-medium text-[var(--mw-text-primary)]">
                5-4-3-2-1 Grounding
              </h2>
            </div>
            <span className="text-xs text-[var(--mw-text-muted)]">
              Step {groundingStep + 1} of {GROUNDING_STEPS.length}
            </span>
          </div>

          <div className="space-y-2.5 my-2">
            <div className="flex gap-1.5">
              {GROUNDING_STEPS.map((step, idx) => (
                <button
                  key={step.count}
                  type="button"
                  onClick={() => setGroundingStep(idx)}
                  className={`flex-1 h-1.5 rounded-full transition cursor-pointer ${
                    idx <= groundingStep ? 'bg-[var(--mw-accent-teal)]' : 'bg-[var(--mw-bg-surface)]'
                  }`}
                  aria-label={`Go to step ${idx + 1}`}
                />
              ))}
            </div>

            <div className="p-3.5 rounded-2xl mw-surface space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[var(--mw-bg-card)] border border-[var(--mw-border-strong)] text-[var(--mw-accent-teal)] font-serif text-sm font-semibold flex items-center justify-center">
                  {GROUNDING_STEPS[groundingStep].count}
                </span>
                <span className="font-medium text-sm text-[var(--mw-text-primary)]">
                  {GROUNDING_STEPS[groundingStep].sense}
                </span>
              </div>
              <p className="text-xs text-[var(--mw-text-secondary)]">
                {GROUNDING_STEPS[groundingStep].prompt}
              </p>
              <textarea
                rows={2}
                value={groundingNotes[groundingStep]}
                onChange={(e) => {
                  const next = [...groundingNotes];
                  next[groundingStep] = e.target.value;
                  setGroundingNotes(next);
                }}
                placeholder="Optional note (kept only in this moment)..."
                className="w-full p-2.5 rounded-xl mw-input text-xs resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={groundingStep === 0}
              onClick={() => setGroundingStep((s) => Math.max(0, s - 1))}
              className="px-3.5 py-1.5 rounded-full text-xs text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)] disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            {groundingStep === GROUNDING_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setGroundingStep(0);
                  setGroundingNotes(['', '', '', '', '']);
                }}
                className="px-4 py-1.5 rounded-full mw-surface text-[var(--mw-accent-teal)] text-xs font-medium cursor-pointer"
              >
                Start gently again
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setGroundingStep((s) => Math.min(GROUNDING_STEPS.length - 1, s + 1))}
                className="px-4 py-1.5 rounded-full bg-[var(--mw-accent-teal)] text-[var(--mw-on-primary)] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Next step
              </button>
            )}
          </div>
        </section>

        {/* Card 3: Ambient Sounds (8 Soundscapes) */}
        <section className="mw-card rounded-3xl p-5 flex flex-col justify-between min-h-0">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div>
              <h2 className="font-serif text-xl font-medium text-[var(--mw-text-primary)]">
                Ambient Sounds
              </h2>
              <p className="text-[11px] text-[var(--mw-text-secondary)]">
                8 locally synthesized Web Audio soundscapes
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[var(--mw-accent-primary)]" />
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Ambient sound volume"
                className="w-24 accent-[var(--mw-accent-primary)]"
              />
            </div>
          </div>

          {!audioSupported ? (
            <div className="p-4 rounded-2xl mw-surface text-xs text-[var(--mw-text-secondary)]">
              Web Audio playback is not available in this browser environment.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1 min-h-0 content-center">
              {SOUNDS.map(({ id, label, description, icon: Icon }) => {
                const isPlaying = playingSound === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleSound(id)}
                    className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      isPlaying
                        ? 'bg-[var(--mw-bg-elevated)] border-[var(--mw-accent-teal)]'
                        : 'mw-surface hover:border-[var(--mw-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Icon
                        className={`w-4 h-4 ${
                          isPlaying ? 'text-[var(--mw-accent-teal)]' : 'text-[var(--mw-text-secondary)]'
                        }`}
                      />
                      <span
                        className={`text-[10px] font-semibold ${
                          isPlaying ? 'text-[var(--mw-accent-teal)]' : 'text-[var(--mw-accent-primary)]'
                        }`}
                      >
                        {isPlaying ? 'Pause' : 'Play'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-xs text-[var(--mw-text-primary)] truncate">{label}</p>
                      <p className="text-[10px] text-[var(--mw-text-muted)] truncate">{description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Card 4: No Words Today */}
        <section className="relative overflow-hidden mw-card rounded-3xl p-5 flex flex-col justify-between min-h-0">
          <div
            className="absolute inset-0 pointer-events-none opacity-75"
            style={{
              background:
                'radial-gradient(circle at 85% 20%, var(--mw-glow-a), transparent 50%), radial-gradient(circle at 20% 85%, var(--mw-glow-b), transparent 50%)',
            }}
          />

          <div className="relative z-10 space-y-2.5">
            <div className="w-10 h-10 rounded-2xl mw-surface text-[var(--mw-accent-gold)] flex items-center justify-center">
              <Moon className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-xl font-medium text-[var(--mw-text-primary)]">
              No Words Today
            </h2>
            <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] leading-relaxed">
              Sometimes you do not want to write, talk, or answer anything at all. Step into a quiet canvas with zero prompts and zero pressure.
            </p>
          </div>

          <div className="relative z-10 pt-3">
            <button
              type="button"
              onClick={() => setNoWordsMode(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              <Moon className="w-4 h-4" />
              Enter No Words Today
            </button>
          </div>
        </section>
      </div>

      {/* No Words Today Sanctuary Overlay */}
      {noWordsMode && (
        <div className="fixed inset-0 z-50 bg-[var(--mw-bg-main)] flex flex-col items-center justify-center p-8 text-center overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, var(--mw-glow-a), var(--mw-glow-b) 45%, transparent 72%)',
            }}
          />

          <button
            type="button"
            onClick={() => setNoWordsMode(false)}
            className="relative z-10 absolute top-6 right-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-surface text-xs text-[var(--mw-text-primary)] hover:border-[var(--mw-border-strong)] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
            Leave quiet space
          </button>

          <motion.div
            animate={{ scale: [1, 1.12, 1], opacity: [0.55, 0.9, 0.55] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 w-56 h-56 rounded-full border border-[var(--mw-border-strong)] blur-[1px] mb-10"
            style={{
              background: 'linear-gradient(135deg, var(--mw-glow-a), var(--mw-glow-b))',
            }}
          />

          <p className="relative z-10 font-serif text-3xl sm:text-4xl text-[var(--mw-text-primary)] max-w-md leading-relaxed">
            No words needed today.
          </p>
          <p className="relative z-10 text-sm text-[var(--mw-text-secondary)] mt-3 max-w-sm">
            Nothing to write, nothing to answer. Just stay here for as long as you like.
          </p>
        </div>
      )}
    </div>
  );
};
