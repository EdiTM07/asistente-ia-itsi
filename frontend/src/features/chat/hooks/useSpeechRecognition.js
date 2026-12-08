import { useCallback, useEffect, useRef, useState } from 'react';
import { ES } from '../../../shared/i18n/es.js';
import { CHAT_CONSTANTS } from '../chat.constants.js';

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/**
 * Encapsulates the Web Speech Recognition API (`es-EC` with `es-ES` fallback)
 * with graceful degradation for unsupported browsers, denied permissions, or offline errors.
 * @param {{ onTranscript: (text: string) => void }} options
 */
export function useSpeechRecognition({ onTranscript }) {
  const ctor = getSpeechRecognitionCtor();
  const isSupported = Boolean(ctor);
  const [isListening, setIsListening] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped instance
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const start = useCallback(
    (localeIndex = 0) => {
      const SpeechCtor = getSpeechRecognitionCtor();
      if (!SpeechCtor) {
        setErrorMessage(ES.chat.voiceUnsupported);
        return;
      }

      stop();
      setErrorMessage('');

      const recognition = new SpeechCtor();
      recognition.lang = CHAT_CONSTANTS.SPEECH_LOCALES[localeIndex] || 'es-ES';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i][0]?.transcript || '';
        }
        if (combined.trim() && onTranscriptRef.current) {
          onTranscriptRef.current(combined.trim());
        }
      };

      recognition.onerror = (event) => {
        const code = event?.error || '';
        if (code === 'language-not-supported' && localeIndex === 0) {
          start(1);
          return;
        }
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMessage(ES.chat.voiceDenied);
        } else if (code === 'network') {
          setErrorMessage(ES.chat.voiceNetworkError);
        } else if (code !== 'aborted' && code !== 'no-speech') {
          setErrorMessage(ES.chat.voiceGenericError);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        setErrorMessage(ES.chat.voiceGenericError);
        setIsListening(false);
      }
    },
    [stop],
  );

  const toggle = useCallback(() => {
    if (isListening) {
      stop();
    } else {
      start(0);
    }
  }, [isListening, start, stop]);

  useEffect(() => stop, [stop]);

  return {
    isSupported,
    isListening,
    errorMessage,
    start,
    stop,
    toggle,
  };
}
