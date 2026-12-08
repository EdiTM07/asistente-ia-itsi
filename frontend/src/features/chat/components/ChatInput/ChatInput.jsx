import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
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

      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor="chat-question-input" className="sr-only">
            {ES.chat.inputLabel}
          </label>
          <textarea
            id="chat-question-input"
            rows={2}
            value={value}
            maxLength={maxChars}
            disabled={isSending}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={ES.chat.inputPlaceholder}
            className="block w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-itsi-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
        </div>

        <VoiceButton
          isSupported={voiceSupported}
          isListening={isListening}
          disabled={isSending}
          onToggle={onToggleVoice}
        />

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={submitDisabled}
          className="h-10 shrink-0 px-3.5 sm:px-4"
        >
          {sendLabel}
        </Button>
      </div>

      <div className="mt-1.5 flex items-center justify-end">
        <span
          className={`text-[11px] tabular-nums ${
            isOverLimit
              ? 'font-semibold text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {value.length} / {maxChars}
        </span>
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
