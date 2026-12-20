import { useCallback, useEffect, useRef, useState } from 'react';
import { containsDevanagari, stripWakeWord } from '../lib/commandParser';
import type { VoiceLanguage } from '../types/phone';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    [index: number]: { transcript: string };
  }>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

interface UseVoiceControllerOptions {
  wakeWord: string;
  requireWakeWord: boolean;
  speakResponses: boolean;
  speechRate: number;
  voiceLanguage: VoiceLanguage;
  onCommandTranscript: (transcript: string) => void;
}

export function useVoiceController({
  wakeWord,
  requireWakeWord,
  speakResponses,
  speechRate,
  voiceLanguage,
  onCommandTranscript,
}: UseVoiceControllerOptions) {
  const [isSupported, setIsSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const shouldKeepListeningRef = useRef(false);
  const onCommandRef = useRef(onCommandTranscript);
  const wakeWordRef = useRef(wakeWord);
  const requireWakeRef = useRef(requireWakeWord);
  const langRef = useRef<VoiceLanguage>(voiceLanguage);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  onCommandRef.current = onCommandTranscript;
  wakeWordRef.current = wakeWord;
  requireWakeRef.current = requireWakeWord;
  langRef.current = voiceLanguage;

  useEffect(() => {
    const win = window as WindowWithSpeech;
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setIsSupported(false);
    }
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startAudioMeter = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!streamRef.current) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        setAudioLevel(Math.min(1, avg * 2.8));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // SpeechRecognition may still run or surface its own permission error.
    }
  }, []);

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;
    setIsListening(false);
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Already stopped
      }
      recognitionRef.current = null;
    }
    stopAudioMeter();
  }, [stopAudioMeter]);

  const startListening = useCallback(() => {
    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setIsSupported(false);
      setMicError('Live microphone recognition is unavailable in this browser. Type any command below.');
      return;
    }

    setMicError(null);
    shouldKeepListeningRef.current = true;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = langRef.current || 'en-IN';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript?.trim() || '';
        if (res.isFinal && text) {
          const { cleaned, hadWakeWord } = stripWakeWord(text, wakeWordRef.current);
          if (requireWakeRef.current && !hadWakeWord) {
            setInterimTranscript(`Say "${wakeWordRef.current}" before your command`);
          } else if (cleaned) {
            setInterimTranscript('');
            onCommandRef.current(cleaned);
          }
        } else {
          interim += (interim ? ' ' : '') + text;
        }
      }
      if (interim) {
        setInterimTranscript(interim);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError('Microphone access was blocked. Allow microphone permission in your browser settings.');
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        stopAudioMeter();
      } else if (event.error === 'audio-capture') {
        setMicError('No microphone detected on this device. You can type commands below.');
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        stopAudioMeter();
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setMicError(`Voice recognition paused (${event.error}).`);
      }
    };

    recognition.onend = () => {
      if (shouldKeepListeningRef.current) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
          stopAudioMeter();
        }
      } else {
        setIsListening(false);
        stopAudioMeter();
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
      void startAudioMeter();
    } catch {
      setMicError('Could not start microphone listening.');
      shouldKeepListeningRef.current = false;
      setIsListening(false);
    }
  }, [startAudioMeter, stopAudioMeter]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // Restart active recognition smoothly when voice language changes
  useEffect(() => {
    if (isListening && recognitionRef.current) {
      startListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceLanguage]);

  const speak = useCallback(
    (text: string) => {
      if (!speakResponses || !text.trim()) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const targetLang = containsDevanagari(text) ? 'hi-IN' : langRef.current || 'en-IN';
        utterance.lang = targetLang;
        const voices = window.speechSynthesis.getVoices();
        const match =
          voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase()));
        if (match) {
          utterance.voice = match;
        }
        utterance.rate = speechRate;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [speakResponses, speechRate]
  );

  useEffect(() => {
    return () => {
      stopListening();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopListening]);

  return {
    isSupported,
    isListening,
    isSpeaking,
    interimTranscript,
    micError,
    audioLevel,
    startListening,
    stopListening,
    toggleListening,
    speak,
  };
}
