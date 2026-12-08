import { useCallback, useEffect, useState } from 'react';

/**
 * Encapsulates Web Speech Synthesis (`window.speechSynthesis`) using Spanish voices.
 */
export function useSpeechSynthesis() {
  const isSupported =
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [speakingId, setSpeakingId] = useState(null);

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, [isSupported]);

  const speak = useCallback(
    (text, id) => {
      if (!isSupported || !text) {
        return;
      }
      if (speakingId === id) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'es-EC';

      const voices = window.speechSynthesis.getVoices?.() || [];
      const spanishVoice =
        voices.find((v) => v.lang?.toLowerCase().startsWith('es-ec')) ||
        voices.find((v) => v.lang?.toLowerCase().startsWith('es'));
      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }

      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, speakingId, stop],
  );

  useEffect(() => stop, [stop]);

  return { isSupported, speakingId, speak, stop };
}
