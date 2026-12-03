import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Save, X } from 'lucide-react';

interface VoiceJournalPanelProps {
  onSaveAsEntry: (transcript: string) => Promise<void>;
  onClose: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export const VoiceJournalPanel: React.FC<VoiceJournalPanelProps> = ({ onSaveAsEntry, onClose }) => {
  const [supported] = useState(() => getSpeechRecognition() !== null);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const startRecording = () => {
    setError(null);
    const SpeechRec = getSpeechRecognition();
    if (!SpeechRec) {
      setError('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-US';

      recognition.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += piece + ' ';
          } else {
            interimChunk += piece;
          }
        }
        if (finalChunk) {
          setTranscript((prev) => (prev ? `${prev.trimEnd()} ${finalChunk.trim()}` : finalChunk.trim()));
        }
        setInterim(interimChunk);
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setError('Microphone access was declined. You can allow mic access in your browser settings or type directly below.');
        } else if (event.error === 'no-speech') {
          setError('No speech was heard. Feel free to speak whenever you are ready.');
        } else {
          setError('Voice capture paused. You can still edit your text freely below.');
        }
        setRecording(false);
      };

      recognition.onend = () => {
        setRecording(false);
        setInterim('');
      };

      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
    } catch {
      setError('Could not start microphone recording. You can still write or paste notes below.');
      setRecording(false);
    }
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setRecording(false);
    setInterim('');
  };

  const handleSave = async () => {
    const combined = [transcript, interim].filter(Boolean).join(' ').trim();
    if (!combined) return;
    setSaving(true);
    try {
      await onSaveAsEntry(combined);
      setTranscript('');
      setInterim('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save voice entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-3 p-4 rounded-3xl mw-card space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-base font-medium text-[var(--mw-text-primary)]">
            Voice Journaling
          </h3>
          <p className="text-xs text-[var(--mw-text-secondary)]">
            Speak freely—your voice is transcribed locally in your browser into editable text, never analyzed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            stopRecording();
            onClose();
          }}
          className="p-2 rounded-full text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)] hover:text-[var(--mw-text-primary)] cursor-pointer"
          aria-label="Close voice journaling"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!supported && (
        <div className="p-3 rounded-2xl mw-surface text-xs text-[var(--mw-text-secondary)]">
          Your current browser does not support built-in Web Speech recognition (Chrome or Edge work best). You can still type or paste thoughts below to save them.
        </div>
      )}

      {error && (
        <div className="p-3 rounded-2xl mw-surface text-xs text-[var(--mw-accent-rose)]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {supported && (
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              recording
                ? 'bg-[var(--mw-accent-rose)] text-[var(--mw-on-primary)] hover:opacity-90'
                : 'bg-[var(--mw-accent-teal)] text-[var(--mw-on-primary)] hover:opacity-90'
            }`}
          >
            {recording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {recording ? 'Stop listening' : 'Start speaking'}
          </button>
        )}
        {recording && (
          <span className="text-xs text-[var(--mw-accent-teal)] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--mw-accent-rose)] animate-pulse" />
            Listening gently...
          </span>
        )}
      </div>

      <textarea
        rows={3}
        value={interim ? `${transcript}${transcript ? ' ' : ''}${interim}` : transcript}
        onChange={(e) => {
          setInterim('');
          setTranscript(e.target.value);
        }}
        placeholder="Your spoken words will appear here, and you can edit anything before saving..."
        className="w-full p-3 rounded-2xl mw-input text-sm"
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !(transcript.trim() || interim.trim())}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full mw-btn-primary text-xs font-semibold hover:opacity-95 disabled:opacity-45 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save as Journal Entry'}
        </button>
      </div>
    </div>
  );
};
