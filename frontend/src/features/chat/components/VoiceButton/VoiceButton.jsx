import PropTypes from 'prop-types';
import { Mic, Square } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';

export function VoiceButton({ isSupported, isListening, disabled = false, onToggle }) {
  if (!isSupported) {
    return null;
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={isListening}
      aria-label={isListening ? ES.chat.voiceStop : ES.chat.voiceStart}
      onClick={onToggle}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors disabled:opacity-50 ${
        isListening
          ? 'border-rose-500 bg-rose-600 text-white animate-pulse'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
      }`}
    >
      {isListening ? (
        <Square className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Mic className="h-5 w-5" aria-hidden="true" />
      )}
    </button>
  );
}

VoiceButton.propTypes = {
  isSupported: PropTypes.bool.isRequired,
  isListening: PropTypes.bool.isRequired,
  disabled: PropTypes.bool,
  onToggle: PropTypes.func.isRequired,
};
