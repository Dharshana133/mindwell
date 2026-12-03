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
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(volume * 0.35, ctx.currentTime + 0.6);
      masterGainRef.current = masterGain;
      masterGain.connect(ctx.destination);

      const stopCallbacks: (() => void)[] = [];

      // Seamless crossfaded noise buffer generator (Brownian or soft warm pink)
      const createSmoothNoiseBuffer = (kind: 'brown' | 'pink', seconds = 8) => {
        const bufferSize = Math.floor(ctx.sampleRate * seconds);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const raw = new Float32Array(bufferSize);

        if (kind === 'brown') {
          let lastOut = 0;
          for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            lastOut = (lastOut + 0.02 * white) / 1.02;
            raw[i] = lastOut * 2.4;
          }
        } else {
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
          for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.969 * b2 + white * 0.153852;
            b3 = 0.8665 * b3 + white * 0.3104856;
            b4 = 0.55 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.016898;
            raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
            b6 = white * 0.115926;
          }
        }

        // Crossfade ends over 0.4s for a completely seamless loop
        const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.4), Math.floor(bufferSize / 4));
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = raw[i];
        }
        for (let i = 0; i < fadeSamples; i++) {
          const t = i / fadeSamples;
          output[i] = raw[i] * t + raw[bufferSize - fadeSamples + i] * (1 - t);
        }
        return buffer;
      };

      const startLoopingBed = (
        kind: 'brown' | 'pink',
        filterType: BiquadFilterType,
        frequency: number,
        gainLevel: number,
        qValue = 0.7
      ) => {
        const src = ctx.createBufferSource();
        src.buffer = createSmoothNoiseBuffer(kind, 8);
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.value = frequency;
        filter.Q.value = qValue;
        const bedGain = ctx.createGain();
        bedGain.gain.value = gainLevel;
        src.connect(filter);
        filter.connect(bedGain);
        bedGain.connect(masterGain);
        src.start();
        stopCallbacks.push(() => {
          src.stop();
          src.disconnect();
          filter.disconnect();
          bedGain.disconnect();
        });
        return { filter, bedGain };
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
        startLoopingBed('pink', 'lowpass', 320, 0.35);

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
          chirpOsc.stop();
          chirpOsc.disconnect();
          lfo.stop();
          lfo.disconnect();
          chirpGain.disconnect();
          lfoGain.disconnect();
        });
      } else if (soundId === 'rain') {
        // Warm, non-hissy rainfall + occasional gentle raindrops
        startLoopingBed('brown', 'lowpass', 580, 0.72);
        startLoopingBed('pink', 'lowpass', 980, 0.16);

        const dropTimer = window.setInterval(() => {
          if (ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          const baseFreq = 460 + Math.random() * 380;
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.09);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.028, now + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now);
          osc.stop(now + 0.26);
        }, 420);
        stopCallbacks.push(() => window.clearInterval(dropTimer));
      } else if (soundId === 'ocean') {
        // Deep slow rolling waves (9-second tide swell)
        const { filter, bedGain } = startLoopingBed('brown', 'lowpass', 300, 0.65);
        bedGain.gain.value = 0.55;

        const waveLfo = ctx.createOscillator();
        const waveFilterGain = ctx.createGain();
        const waveAmpGain = ctx.createGain();
        waveLfo.type = 'sine';
        waveLfo.frequency.value = 0.11;
        waveFilterGain.gain.value = 170;
        waveAmpGain.gain.value = 0.28;
        waveLfo.connect(waveFilterGain);
        waveFilterGain.connect(filter.frequency);
        waveLfo.connect(waveAmpGain);
        waveAmpGain.connect(bedGain.gain);
        waveLfo.start();

        stopCallbacks.push(() => {
          waveLfo.stop();
          waveLfo.disconnect();
          waveFilterGain.disconnect();
          waveAmpGain.disconnect();
        });
      } else if (soundId === 'forest') {
        // Soft canopy breeze + distant gentle pentatonic chimes
        const { filter } = startLoopingBed('brown', 'lowpass', 240, 0.58);
        const breezeLfo = ctx.createOscillator();
        const breezeGain = ctx.createGain();
        breezeLfo.frequency.value = 0.09;
        breezeGain.gain.value = 85;
        breezeLfo.connect(breezeGain);
        breezeGain.connect(filter.frequency);
        breezeLfo.start();

        const notes = [293.66, 369.99, 440.0, 493.88, 587.33];
        const chimeTimer = window.setInterval(() => {
          if (ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.035, now + 0.35);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now);
          osc.stop(now + 2.7);
        }, 3200);

        stopCallbacks.push(() => {
          breezeLfo.stop();
          breezeLfo.disconnect();
          breezeGain.disconnect();
          window.clearInterval(chimeTimer);
        });
      } else if (soundId === 'wind') {
        // Silky evening wind + whisper-soft harmonic air pad
        const { filter } = startLoopingBed('brown', 'lowpass', 250, 0.62);
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.08;
        lfoGain.gain.value = 110;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        [146.83, 220.0].forEach((freq) => {
          const pad = ctx.createOscillator();
          const padGain = ctx.createGain();
          pad.type = 'sine';
          pad.frequency.value = freq;
          padGain.gain.value = 0.025;
          pad.connect(padGain);
          padGain.connect(masterGain);
          pad.start();
          stopCallbacks.push(() => {
            pad.stop();
            pad.disconnect();
            padGain.disconnect();
          });
        });

        stopCallbacks.push(() => {
          lfo.stop();
          lfo.disconnect();
          lfoGain.disconnect();
        });
      } else if (soundId === 'fireplace') {
        // Deep cozy hearth warmth + softly shaped gentle ember crackles
        startLoopingBed('brown', 'lowpass', 155, 0.78);
        const emberBuffer = createSmoothNoiseBuffer('pink', 2);

        const crackleTimer = window.setInterval(() => {
          if (ctx.state !== 'running' || Math.random() > 0.6) return;
          const now = ctx.currentTime;
          const burst = ctx.createBufferSource();
          burst.buffer = emberBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 900 + Math.random() * 700;
          bp.Q.value = 1.6;
          const g = ctx.createGain();
          const dur = 0.035 + Math.random() * 0.045;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.065, now + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          burst.connect(bp);
          bp.connect(g);
          g.connect(masterGain);
          burst.start(now, Math.random() * 1.2, dur + 0.02);
        }, 260);

        stopCallbacks.push(() => window.clearInterval(crackleTimer));
      } else if (soundId === 'stream') {
        // Soft water flow + melodic bubbling brook droplets
        startLoopingBed('brown', 'lowpass', 460, 0.58);
        startLoopingBed('pink', 'lowpass', 720, 0.12);

        const bubbleTimer = window.setInterval(() => {
          if (ctx.state !== 'running') return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          const startFreq = 320 + Math.random() * 240;
          osc.frequency.setValueAtTime(startFreq, now);
          osc.frequency.exponentialRampToValueAtTime(startFreq * 1.45, now + 0.11);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.038, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now);
          osc.stop(now + 0.18);
        }, 320);

        stopCallbacks.push(() => window.clearInterval(bubbleTimer));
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
