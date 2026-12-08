import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { MessageBubble } from '../MessageBubble/index.js';
import { TypingIndicator } from '../TypingIndicator/index.js';

export function MessageList({
  messages,
  isSending = false,
  speechSupported = false,
  speakingId = null,
  onSelectSource,
  onRate,
  onSpeak,
  onOpenTicket,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isSending]);

  return (
    <div role="log" aria-live="polite" aria-relevant="additions" className="space-y-3 sm:space-y-4">
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          speechSupported={speechSupported}
          isSpeaking={speakingId === message.id}
          onSelectSource={onSelectSource}
          onRate={onRate}
          onSpeak={onSpeak}
          onOpenTicket={onOpenTicket}
        />
      ))}
      {isSending ? <TypingIndicator /> : null}
      <div ref={bottomRef} aria-hidden="true" />
    </div>
  );
}

MessageList.propTypes = {
  messages: PropTypes.arrayOf(PropTypes.object).isRequired,
  isSending: PropTypes.bool,
  speechSupported: PropTypes.bool,
  speakingId: PropTypes.string,
  onSelectSource: PropTypes.func.isRequired,
  onRate: PropTypes.func.isRequired,
  onSpeak: PropTypes.func.isRequired,
  onOpenTicket: PropTypes.func.isRequired,
};
