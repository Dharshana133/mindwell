import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CloudRain,
  Compass,
  Moon,
  Pause,
  Play,
  Square,
  Trees,
  Volume2,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';

type BreathPhase = 'idle' | 'inhale' | 'hold' | 'exhale';
type SoundId = 'rain' | 'ocean' | 'forest' | 'wind';

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Look around softly and notice 5 things you can see.' },
  { count: 4, sense: 'Feel', prompt: 'Notice 4 textures or sensations you can physically feel.' },
  { count: 3, sense: 'Hear', prompt: 'Listen gently for 3 sounds near you or far away.' },
  { count: 2, sense: 'Smell', prompt: 'Notice 2 scents in the air around you.' },
  { count: 1, sense: 'Taste or Appreciate', prompt: 'Notice 1 taste, or one quiet thing you appreciate right now.' },
];

const SOUNDS: {
  id: SoundId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'rain', label: 'Rain', description: 'Soft steady rainfall', icon: CloudRain },
  { id: 'ocean', label: 'Ocean', description: 'Slow rolling tide', icon: Waves },
  { id: 'forest', label: 'Forest', description: 'Gentle rustling leaves', icon: Trees },
  { id: 'wind', label: 'Wind', description: 'Calm evening breeze', icon: Wind },
];

export const ComfortCornerPage: React.FC = () => {
  // Breathing Circle state
  const [breathActive, setBreathActive] = useState(false);
  const [breathPaused, setBreathPaused] = useState(false);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('idle');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState(0);

  // Grounding state
  const [groundingStep, setGroundingStep] = useState(0);
  const [groundingNotes, setGroundingNotes] = useState<string[]>(['', '', '', '', '']);

  // Ambient Soundscape state
  const [playingSound, setPlayingSound] = useState<SoundId | null>(null);
  const [volume, setVolume] = useState(0.35);
  const [audioSupported, setAudioSupported] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const cleanupSoundRef = useRef<(() => void) | null>(null);

  // No Words Today sanctuary state
  const [noWordsMode, setNoWordsMode] = useState(false);

  // Breathing cycle effect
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

  const pauseBreathing = () => {
    setBreathPaused((p) => !p);
  };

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

      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      const masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.35;
      masterGainRef.current = masterGain;

      let lfo: OscillatorNode | null = null;
      if (soundId === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 0.6;
      } else if (soundId === 'ocean') {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.12;
        lfoGain.gain.value = 260;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
      } else if (soundId === 'forest') {
        filter.type = 'bandpass';
        filter.frequency.value = 620;
        filter.Q.value = 0.9;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.18;
        lfoGain.gain.value = 180;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
      }

      source.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);
      source.start();

      cleanupSoundRef.current = () => {
        try {
          source.stop();
          source.disconnect();
          lfo?.stop();
          lfo?.disconnect();
          filter.disconnect();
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
    breathPhase === 'inhale'
      ? 1.32
      : breathPhase === 'hold'
      ? 1.32
      : breathPhase === 'exhale'
      ? 0.9
      : 1;

  const breathLabel =
    breathPhase === 'inhale'
      ? 'Breathe in'
      : breathPhase === 'hold'
      ? 'Hold gently'
      : breathPhase === 'exhale'
      ? 'Breathe out'
      : 'Ready when you are';

  return (
    <div className="space-y-7">
      <PageHeader
        title="Comfort Corner"
        subtitle="Slow down, breathe, or simply rest here without needing to explain anything."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Breathing Exercise */}
        <section className="relative overflow-hidden mw-card rounded-3xl p-7 flex flex-col items-center justify-between text-center min-h-[420px]">
          <div
            className="absolute inset-0 pointer-events-none opacity-65"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(184, 160, 245, 0.14), transparent 60%)',
            }}
          />

          <div className="relative z-10">
            <h2 className="font-serif text-2xl font-medium text-[#F5F2FA]">Breathing Circle</h2>
            <p className="text-xs text-[#B5B2C5] mt-1">4s inhale • 4s gentle hold • 6s slow exhale</p>
          </div>

          <div className="relative z-10 flex items-center justify-center my-8 h-52 w-52">
            <motion.div
              animate={{ scale: circleScale }}
              transition={{
                duration: breathPhase === 'exhale' ? 6 : breathPhase === 'inhale' ? 4 : 0.6,
                ease: 'easeInOut',
              }}
              className="w-36 h-36 rounded-full bg-gradient-to-br from-[#B8A0F5]/35 via-[#8BCFC1]/25 to-[#E4A6C8]/30 border border-[#B8A0F5]/45 flex flex-col items-center justify-center shadow-lg shadow-[#B8A0F5]/15"
            >
              <span className="font-serif text-lg font-medium text-[#F5F2FA]">{breathLabel}</span>
              {breathActive && (
                <span className="text-xs text-[#F0CD83] mt-1 font-medium">{phaseSecondsLeft}s</span>
              )}
            </motion.div>
          </div>

          <div className="relative z-10 flex items-center gap-3">
            {!breathActive ? (
              <button
                type="button"
                onClick={startBreathing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8A0F5] text-[#10111F] text-sm font-semibold hover:bg-[#C7B3F8] transition cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start Breathing
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={pauseBreathing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full mw-surface text-[#F5F2FA] text-sm font-medium hover:border-[#B8A0F5]/40 transition cursor-pointer"
                >
                  {breathPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {breathPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={stopBreathing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E4A6C8]/18 border border-[#E4A6C8]/35 text-[#E4A6C8] text-sm font-medium hover:bg-[#E4A6C8]/28 transition cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop
                </button>
              </>
            )}
          </div>
        </section>

        {/* Card 2: 5-4-3-2-1 Grounding Activity */}
        <section className="mw-card rounded-3xl p-7 flex flex-col justify-between min-h-[420px]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Compass className="w-5 h-5 text-[#8BCFC1]" />
                <h2 className="font-serif text-2xl font-medium text-[#F5F2FA]">
                  5-4-3-2-1 Grounding
                </h2>
              </div>
              <span className="text-xs text-[#84819B]">
                Step {groundingStep + 1} of {GROUNDING_STEPS.length}
              </span>
            </div>
            <p className="text-xs text-[#B5B2C5] mt-1">
              Move through each sense at your own unhurried pace. Nothing here is saved or judged.
            </p>
          </div>

          <div className="my-6 space-y-4">
            <div className="flex gap-1.5">
              {GROUNDING_STEPS.map((step, idx) => (
                <button
                  key={step.count}
                  type="button"
                  onClick={() => setGroundingStep(idx)}
                  className={`flex-1 h-2 rounded-full transition cursor-pointer ${
                    idx <= groundingStep ? 'bg-[#8BCFC1]' : 'bg-[#222440]'
                  }`}
                  aria-label={`Go to step ${idx + 1}`}
                />
              ))}
            </div>

            <div className="p-5 rounded-2xl mw-surface space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-[#8BCFC1]/18 border border-[#8BCFC1]/30 text-[#8BCFC1] font-serif font-semibold flex items-center justify-center">
                  {GROUNDING_STEPS[groundingStep].count}
                </span>
                <span className="font-medium text-sm text-[#F5F2FA]">
                  {GROUNDING_STEPS[groundingStep].sense}
                </span>
              </div>
              <p className="text-sm text-[#B5B2C5] leading-relaxed">
                {GROUNDING_STEPS[groundingStep].prompt}
              </p>
              <textarea
                rows={3}
                value={groundingNotes[groundingStep]}
                onChange={(e) => {
                  const next = [...groundingNotes];
                  next[groundingStep] = e.target.value;
                  setGroundingNotes(next);
                }}
                placeholder="Optional: jot down what you notice (kept only in this moment)..."
                className="w-full p-3 rounded-xl bg-[#15162A] border border-[#B8A0F5]/18 text-xs text-[#F5F2FA] placeholder:text-[#84819B] focus:outline-none focus:border-[#8BCFC1]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={groundingStep === 0}
              onClick={() => setGroundingStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2 rounded-full text-xs text-[#B5B2C5] hover:bg-[#222440] disabled:opacity-40 cursor-pointer"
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
                className="px-5 py-2 rounded-full bg-[#8BCFC1]/18 border border-[#8BCFC1]/35 text-[#8BCFC1] text-xs font-medium hover:bg-[#8BCFC1]/28 cursor-pointer"
              >
                Start gently again
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setGroundingStep((s) => Math.min(GROUNDING_STEPS.length - 1, s + 1))}
                className="px-5 py-2 rounded-full bg-[#8BCFC1] text-[#10111F] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Next step
              </button>
            )}
          </div>
        </section>

        {/* Card 3: Ambient Sounds */}
        <section className="mw-card rounded-3xl p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#F5F2FA]">Ambient Sounds</h2>
              <p className="text-xs text-[#B5B2C5] mt-1">
                Synthesized gentle soundscapes generated locally in your browser (Web Audio).
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-[#B8A0F5]" />
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Ambient sound volume"
                className="w-28 accent-[#B8A0F5]"
              />
            </div>
          </div>

          {!audioSupported ? (
            <div className="p-4 rounded-2xl mw-surface text-sm text-[#B5B2C5]">
              Web Audio playback is not available in this browser environment.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {SOUNDS.map(({ id, label, description, icon: Icon }) => {
                const isPlaying = playingSound === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleSound(id)}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                      isPlaying
                        ? 'bg-[#8BCFC1]/16 border-[#8BCFC1]/45'
                        : 'mw-surface hover:border-[#B8A0F5]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Icon className={`w-5 h-5 ${isPlaying ? 'text-[#8BCFC1]' : 'text-[#B5B2C5]'}`} />
                      <span
                        className={`text-xs font-medium ${
                          isPlaying ? 'text-[#8BCFC1]' : 'text-[#B8A0F5]'
                        }`}
                      >
                        {isPlaying ? 'Pause' : 'Play'}
                      </span>
                    </div>
                    <p className="font-medium text-sm text-[#F5F2FA]">{label}</p>
                    <p className="text-xs text-[#B5B2C5] mt-0.5">{description}</p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Card 4: No Words Today */}
        <section className="relative overflow-hidden mw-card rounded-3xl p-7 flex flex-col justify-between min-h-[260px]">
          <div
            className="absolute inset-0 pointer-events-none opacity-75"
            style={{
              background:
                'radial-gradient(circle at 85% 20%, rgba(240, 205, 131, 0.12), transparent 50%), radial-gradient(circle at 20% 85%, rgba(228, 166, 200, 0.1), transparent 50%)',
            }}
          />

          <div className="relative z-10 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F0CD83]/15 border border-[#F0CD83]/30 text-[#F0CD83] flex items-center justify-center">
              <Moon className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-2xl font-medium text-[#F5F2FA]">No Words Today</h2>
            <p className="text-sm text-[#B5B2C5] leading-relaxed">
              Sometimes you do not want to write, talk, or answer anything at all. Step into a quiet starry canvas with zero prompts and zero pressure.
            </p>
          </div>

          <div className="relative z-10 pt-5">
            <button
              type="button"
              onClick={() => setNoWordsMode(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#B8A0F5]/20 to-[#E4A6C8]/20 border border-[#B8A0F5]/35 text-[#F5F2FA] text-sm font-medium hover:from-[#B8A0F5]/30 hover:to-[#E4A6C8]/30 transition cursor-pointer"
            >
              <Moon className="w-4 h-4 text-[#F0CD83]" />
              Enter No Words Today
            </button>
          </div>
        </section>
      </div>

      {/* No Words Today Sanctuary Overlay */}
      {noWordsMode && (
        <div className="fixed inset-0 z-50 bg-[#10111F] flex flex-col items-center justify-center p-8 text-center overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(184, 160, 245, 0.18), rgba(228, 166, 200, 0.08) 45%, transparent 72%)',
            }}
          />

          <button
            type="button"
            onClick={() => setNoWordsMode(false)}
            className="relative z-10 absolute top-6 right-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-surface text-xs text-[#F5F2FA] hover:border-[#B8A0F5]/40 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
            Leave quiet space
          </button>

          <motion.div
            animate={{ scale: [1, 1.12, 1], opacity: [0.55, 0.9, 0.55] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 w-56 h-56 rounded-full bg-gradient-to-tr from-[#B8A0F5]/35 via-[#E4A6C8]/30 to-[#8BCFC1]/30 border border-[#B8A0F5]/25 blur-[1px] mb-10"
          />

          <p className="relative z-10 font-serif text-3xl sm:text-4xl text-[#F5F2FA] max-w-md leading-relaxed">
            No words needed today.
          </p>
          <p className="relative z-10 text-sm text-[#B5B2C5] mt-3 max-w-sm">
            Nothing to write, nothing to answer. Just stay here for as long as you like.
          </p>
        </div>
      )}
    </div>
  );
};
