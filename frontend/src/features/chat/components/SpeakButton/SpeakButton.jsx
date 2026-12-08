import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';

export function SpeakButton({ isSupported, isSpeaking, onToggle }) {
  if (!isSupported) {
    return null;
  }

  return (
    <button
      type="button"
      aria-pressed={isSpeaking}
      aria-label={isSpeaking ? ES.chat.stopSpeak : ES.chat.speak}
      onClick={onToggle}
      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition-colors ${
        isSpeaking
          ? 'border-itsi-500 bg-itsi-50 text-itsi-800 dark:border-itsi-500 dark:bg-itsi-950/60 dark:text-itsi-200'
          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
      }`}
    >
      <span aria-hidden="true">{isSpeaking ? '⏹' : '🔊'}</span>
      <span>{isSpeaking ? ES.chat.stopSpeak : ES.chat.speak}</span>
    </button>
  );
}

SpeakButton.propTypes = {
  isSupported: PropTypes.bool.isRequired,
  isSpeaking: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};
