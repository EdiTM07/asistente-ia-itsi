import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { ConfidenceBadge } from '../ConfidenceBadge/index.js';
import { SourceCard } from '../SourceCard/index.js';
import { RatingButtons } from '../RatingButtons/index.js';
import { SpeakButton } from '../SpeakButton/index.js';
import { TicketPrompt } from '../TicketPrompt/index.js';

function renderFormattedContent(text) {
  const lines = String(text || '').split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = (keyIdx) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyIdx}`} className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }
    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
    } else {
      flushList(idx);
      blocks.push(
        <p key={`p-${idx}`} className="text-sm leading-relaxed break-words">
          {trimmed}
        </p>,
      );
    }
  });
  flushList(lines.length);
  return blocks;
}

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
        <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl rounded-br-sm bg-itsi-700 px-4 py-2.5 text-sm text-white shadow-sm dark:bg-itsi-600">
          <span className="sr-only">{ES.chat.youLabel}: </span>
          <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
        </div>
      </article>
    );
  }

  const sources = message.sources || [];

  return (
    <article className="flex justify-start">
      <div className="w-full max-w-[96%] sm:max-w-[88%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="space-y-2.5 text-slate-800 dark:text-slate-100">
          {renderFormattedContent(message.content)}
        </div>

        {sources.length > 0 ? (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {ES.chat.sourcesTitle} ({sources.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <ConfidenceBadge level={message.confidence} />
            <div className="flex items-center gap-1.5">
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
