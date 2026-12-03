import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CloudRain,
  Compass,
  Pause,
  Play,
  Square,
  Trees,
  Volume2,
  Waves,
  Wind,
  X,
} from 'lucide-react';

type BreathPhase = 'idle' | 'inhale' | 'hold' | 'exhale';
type SoundId = 'rain' | 'ocean' | 'forest' | 'wind';

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Look around softly and notice 5 things you can see.' },
  { count: 4, sense: 'Feel', prompt: 'Notice 4 textures or sensations you can physically feel.' },
  { count: 3, sense: 'Hear', prompt: 'Listen gently for 3 sounds near you or far away.' },
  { count: 2, sense: 'Smell', prompt: 'Notice 2 scents in the air around you.' },
  { count: 1, sense: 'Taste or Appreciate', prompt: 'Notice 1 taste, or one quiet thing you appreciate right now.' },
];

const SOUNDS: { id: SoundId; label: string; description: string; icon: React.ComponentType<{ className?: string }> }[] = [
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

  // Ambient Soundscape state (procedural Web Audio API — original synthesized audio)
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

  // Web Audio API sound synthesis cleanup on unmount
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
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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

      // Generate 3-second soft pink-ish noise buffer
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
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
      ? 1.35
      : breathPhase === 'hold'
      ? 1.35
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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#2E2925]">Comfort Corner</h1>
          <p className="text-sm text-[#726961] mt-1">
            Slow down, breathe, or simply rest here without needing to explain anything.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNoWordsMode(true)}
          className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-[#EEEAF5] text-[#4E4469] text-sm font-medium hover:bg-[#DDD6EA] transition cursor-pointer"
        >
          No Words Today
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Breathing Circle */}
        <section className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-7 flex flex-col items-center justify-between text-center min-h-[420px]">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#2E2925]">Breathing Circle</h2>
            <p className="text-xs text-[#726961] mt-1">4s inhale • 4s gentle hold • 6s slow exhale</p>
          </div>

          <div className="relative flex items-center justify-center my-8 h-52 w-52">
            <motion.div
              animate={{ scale: circleScale }}
              transition={{
                duration: breathPhase === 'exhale' ? 6 : breathPhase === 'inhale' ? 4 : 0.6,
                ease: 'easeInOut',
              }}
              className="w-36 h-36 rounded-full bg-gradient-to-br from-[#D0E1ED] via-[#EEEAF5] to-[#E8F0EB] border border-[#DDD6EA] flex flex-col items-center justify-center shadow-sm"
            >
              <span className="font-serif text-base font-medium text-[#2E2925]">{breathLabel}</span>
              {breathActive && (
                <span className="text-xs text-[#726961] mt-1">{phaseSecondsLeft}s</span>
              )}
            </motion.div>
          </div>

          <div className="flex items-center gap-3">
            {!breathActive ? (
              <button
                type="button"
                onClick={startBreathing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7091AA] text-white text-sm font-medium hover:bg-[#58778E] transition cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={pauseBreathing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4EFE7] text-[#4B443E] text-sm font-medium hover:bg-[#EAE2D6] transition cursor-pointer"
                >
                  {breathPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {breathPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={stopBreathing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F6E9E9] text-[#7E4D50] text-sm font-medium hover:bg-[#ECD4D5] transition cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop
                </button>
              </>
            )}
          </div>
        </section>

        {/* 5-4-3-2-1 Grounding Exercise */}
        <section className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-7 flex flex-col justify-between min-h-[420px]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#6F8D7B]" />
                <h2 className="font-serif text-xl font-medium text-[#2E2925]">5-4-3-2-1 Grounding</h2>
              </div>
              <span className="text-xs text-[#968D84]">
                Step {groundingStep + 1} of {GROUNDING_STEPS.length}
              </span>
            </div>
            <p className="text-xs text-[#726961] mt-1">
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
                    idx <= groundingStep ? 'bg-[#6F8D7B]' : 'bg-[#EAE2D6]'
                  }`}
                  aria-label={`Go to step ${idx + 1}`}
                />
              ))}
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D6] space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#E8F0EB] text-[#3B5244] font-serif font-medium flex items-center justify-center">
                  {GROUNDING_STEPS[groundingStep].count}
                </span>
                <span className="font-medium text-sm text-[#2E2925]">
                  {GROUNDING_STEPS[groundingStep].sense}
                </span>
              </div>
              <p className="text-sm text-[#4B443E] leading-relaxed">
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
                className="w-full p-3 rounded-xl bg-white border border-[#EAE2D6] text-xs focus:outline-none focus:border-[#6F8D7B]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={groundingStep === 0}
              onClick={() => setGroundingStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2 rounded-full text-xs text-[#726961] hover:bg-[#F4EFE7] disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <div className="flex items-center gap-2">
              {groundingStep === GROUNDING_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setGroundingStep(0);
                    setGroundingNotes(['', '', '', '', '']);
                  }}
                  className="px-4 py-2 rounded-full bg-[#E8F0EB] text-[#3B5244] text-xs font-medium hover:bg-[#D2E1D7] cursor-pointer"
                >
                  Start gently again
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setGroundingStep((s) => Math.min(GROUNDING_STEPS.length - 1, s + 1))}
                  className="px-5 py-2 rounded-full bg-[#6F8D7B] text-white text-xs font-medium hover:bg-[#577362] cursor-pointer"
                >
                  Next step
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Ambient Sounds */}
      <section className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#2E2925]">Ambient Sounds</h2>
            <p className="text-xs text-[#726961] mt-1">
              Synthesized gentle soundscapes generated locally in your browser (Web Audio).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#726961]" />
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Ambient sound volume"
              className="w-28 accent-[#7091AA]"
            />
          </div>
        </div>

        {!audioSupported ? (
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm text-[#726961]">
            Web Audio playback is not available in this browser environment.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SOUNDS.map(({ id, label, description, icon: Icon }) => {
              const isPlaying = playingSound === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleSound(id)}
                  className={`p-5 rounded-2xl border text-left transition cursor-pointer ${
                    isPlaying
                      ? 'bg-[#E7F0F6] border-[#7091AA] shadow-xs'
                      : 'bg-[#FAF7F2] border-[#EAE2D6] hover:bg-[#F4EFE7]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Icon className={`w-5 h-5 ${isPlaying ? 'text-[#3F5C70]' : 'text-[#726961]'}`} />
                    <span className="text-xs font-medium text-[#3F5C70]">
                      {isPlaying ? 'Pause' : 'Play'}
                    </span>
                  </div>
                  <p className="font-medium text-sm text-[#2E2925]">{label}</p>
                  <p className="text-xs text-[#726961] mt-0.5">{description}</p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* No Words Today Sanctuary Overlay */}
      {noWordsMode && (
        <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#FAF7F2] via-[#EEEAF5] to-[#E8F0EB] flex flex-col items-center justify-center p-8 text-center">
          <button
            type="button"
            onClick={() => setNoWordsMode(false)}
            className="absolute top-6 right-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/75 text-xs text-[#4B443E] hover:bg-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
            Leave quiet space
          </button>

          <motion.div
            animate={{ scale: [1, 1.12, 1], opacity: [0.65, 0.95, 0.65] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-56 h-56 rounded-full bg-gradient-to-tr from-[#D0E1ED]/70 via-[#DDD6EA]/70 to-[#D2E1D7]/70 blur-[2px] mb-10"
          />

          <p className="font-serif text-2xl sm:text-3xl text-[#2E2925] max-w-md leading-relaxed">
            No words needed today.
          </p>
          <p className="text-sm text-[#726961] mt-3 max-w-sm">
            Nothing to write, nothing to answer. Just stay here for as long as you like.
          </p>
        </div>
      )}
    </div>
  );
};
