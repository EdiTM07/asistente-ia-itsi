import PropTypes from 'prop-types';
import { Square, Volume2 } from 'lucide-react';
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
      title={isSpeaking ? ES.chat.stopSpeak : ES.chat.speak}
      onClick={onToggle}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
        isSpeaking
          ? 'bg-itsi-50 text-itsi-700 dark:bg-itsi-950/60 dark:text-itsi-300'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
      }`}
    >
      {isSpeaking ? (
        <Square className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Volume2 className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}

SpeakButton.propTypes = {
  isSupported: PropTypes.bool.isRequired,
  isSpeaking: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};
