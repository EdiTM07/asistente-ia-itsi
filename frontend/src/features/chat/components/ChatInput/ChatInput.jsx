import PropTypes from 'prop-types';
import { Send } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { VoiceButton } from '../VoiceButton/index.js';

export function ChatInput({
  value,
  onChange,
  onSubmit,
  maxChars,
  isSending = false,
  isCoolingDown = false,
  remainingSec = 0,
  voiceSupported = false,
  isListening = false,
  voiceError = '',
  onToggleVoice,
}) {
  const trimmed = value.trim();
  const isOverLimit = value.length > maxChars;
  const submitDisabled = !trimmed || isOverLimit || isSending || isCoolingDown;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!submitDisabled) {
      onSubmit();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!submitDisabled) {
        onSubmit();
      }
    }
  };

  let sendLabel = ES.chat.send;
  if (isSending) {
    sendLabel = ES.chat.sending;
  } else if (isCoolingDown && remainingSec > 0) {
    sendLabel = `${ES.chat.cooldownPrefix} ${remainingSec}${ES.chat.cooldownUnit}`;
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="border-t border-slate-200 bg-white p-3 sm:p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      {isListening ? (
        <p role="status" className="mb-2 text-xs font-medium text-itsi-700 dark:text-itsi-400">
          {ES.chat.voiceListening}
        </p>
      ) : null}

      {voiceError ? (
        <p role="alert" className="mb-2 text-xs text-rose-600 dark:text-rose-400">
          {voiceError}
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="chat-question-input" className="sr-only">
            {ES.chat.inputLabel}
          </label>
          <textarea
            id="chat-question-input"
            rows={1}
            value={value}
            maxLength={maxChars}
            disabled={isSending}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={ES.chat.inputPlaceholder}
            className="block w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-16 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-itsi-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
          <span
            className={`pointer-events-none absolute right-3 bottom-2 text-[11px] tabular-nums ${
              isOverLimit
                ? 'font-semibold text-rose-600 dark:text-rose-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {value.length} / {maxChars}
          </span>
        </div>

        <VoiceButton
          isSupported={voiceSupported}
          isListening={isListening}
          disabled={isSending}
          onToggle={onToggleVoice}
        />

        <button
          type="submit"
          aria-label={sendLabel}
          title={sendLabel}
          disabled={submitDisabled}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-itsi-800 text-white hover:bg-itsi-900 disabled:bg-slate-400 dark:bg-itsi-500 dark:text-slate-950 dark:hover:bg-itsi-400 dark:disabled:bg-slate-700 transition-colors"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

ChatInput.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  maxChars: PropTypes.number.isRequired,
  isSending: PropTypes.bool,
  isCoolingDown: PropTypes.bool,
  remainingSec: PropTypes.number,
  voiceSupported: PropTypes.bool,
  isListening: PropTypes.bool,
  voiceError: PropTypes.string,
  onToggleVoice: PropTypes.func.isRequired,
};
