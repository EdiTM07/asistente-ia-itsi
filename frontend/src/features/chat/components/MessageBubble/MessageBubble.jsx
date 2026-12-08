import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { ConfidenceBadge } from '../ConfidenceBadge/index.js';
import { SourceCard } from '../SourceCard/index.js';
import { RatingButtons } from '../RatingButtons/index.js';
import { SpeakButton } from '../SpeakButton/index.js';
import { TicketPrompt } from '../TicketPrompt/index.js';

export function MessageBubble({
  message,
  speechSupported = false,
  isSpeaking = false,
  onSelectSource,
  onRate,
  onSpeak,
  onOpenTicket,
}) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <article className="flex justify-end">
        <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl rounded-br-sm bg-itsi-700 px-3.5 py-2.5 text-sm text-white shadow-sm dark:bg-itsi-600">
          <span className="sr-only">{ES.chat.youLabel}: </span>
          <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
        </div>
      </article>
    );
  }

  const sources = message.sources || [];

  return (
    <article className="flex justify-start">
      <div className="w-full max-w-[95%] sm:max-w-[86%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-itsi-700 dark:text-itsi-400">
            {ES.chat.assistantLabel}
          </span>
          {!message.isError ? <ConfidenceBadge level={message.confidence} /> : null}
        </div>

        <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
          {message.content}
        </p>

        {sources.length > 0 ? (
          <div className="mt-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {ES.chat.sourcesTitle}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sources.map((src, idx) => (
                <SourceCard
                  key={src.chunkId || `${src.documentId || 'src'}-${idx}`}
                  source={src}
                  onSelect={onSelectSource}
                />
              ))}
            </div>
          </div>
        ) : null}

        {message.requiresHuman ? <TicketPrompt onOpenTicket={() => onOpenTicket(message)} /> : null}

        {!message.isError ? (
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <RatingButtons
              rating={message.rating ?? null}
              onRate={(val) => onRate(message.id, val)}
            />
            <SpeakButton
              isSupported={speechSupported}
              isSpeaking={isSpeaking}
              onToggle={() => onSpeak(message.content, message.id)}
            />
          </div>
        ) : null}
      </div>
    </article>
  );
}

MessageBubble.propTypes = {
  message: PropTypes.shape({
    id: PropTypes.string.isRequired,
    role: PropTypes.oneOf(['user', 'assistant']).isRequired,
    content: PropTypes.string.isRequired,
    sources: PropTypes.arrayOf(PropTypes.object),
    confidence: PropTypes.oneOf(['alta', 'media', 'baja']),
    requiresHuman: PropTypes.bool,
    rating: PropTypes.oneOf([1, -1, null]),
    isError: PropTypes.bool,
  }).isRequired,
  speechSupported: PropTypes.bool,
  isSpeaking: PropTypes.bool,
  onSelectSource: PropTypes.func.isRequired,
  onRate: PropTypes.func.isRequired,
  onSpeak: PropTypes.func.isRequired,
  onOpenTicket: PropTypes.func.isRequired,
};
