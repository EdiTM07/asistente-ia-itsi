import { useState } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { DemoNotice } from '../DemoNotice/index.js';
import { WelcomeMessage } from '../WelcomeMessage/index.js';
import { SuggestedQuestions } from '../SuggestedQuestions/index.js';
import { MessageList } from '../MessageList/index.js';
import { ChatInput } from '../ChatInput/index.js';
import { SourcePanel } from '../SourcePanel/index.js';

export function ChatWindow({
  config,
  messages,
  inputValue,
  onInputChange,
  onSend,
  onSelectSuggested,
  onRate,
  onNewConversation,
  onOpenTicket,
  isSending = false,
  isCoolingDown = false,
  remainingSec = 0,
  voiceSupported = false,
  isListening = false,
  voiceError = '',
  onToggleVoice,
  speechSupported = false,
  speakingId = null,
  onSpeak,
  compact = false,
}) {
  const [selectedSource, setSelectedSource] = useState(null);
  const [ticketNoticeOpen, setTicketNoticeOpen] = useState(false);

  const handleOpenTicket = (message) => {
    if (onOpenTicket) {
      onOpenTicket(message);
    } else {
      setTicketNoticeOpen(true);
    }
  };

  return (
    <section
      aria-label={ES.chat.title}
      className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-950 ${
        compact ? 'h-full' : 'min-h-[calc(100vh-11rem)] sm:min-h-[640px]'
      }`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
          {ES.chat.title}
        </h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={onNewConversation}
          disabled={isSending && messages.length === 0}
        >
          {ES.chat.newConversation}
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
        <DemoNotice visible={Boolean(config.showDemoNotice)} />

        {messages.length === 0 ? (
          <div className="space-y-4">
            <WelcomeMessage message={config.welcomeMessage} />
            <SuggestedQuestions
              questions={config.suggestedQuestions || []}
              disabled={isSending || isCoolingDown}
              onSelect={onSelectSuggested}
            />
          </div>
        ) : (
          <MessageList
            messages={messages}
            isSending={isSending}
            speechSupported={speechSupported}
            speakingId={speakingId}
            onSelectSource={setSelectedSource}
            onRate={onRate}
            onSpeak={onSpeak}
            onOpenTicket={handleOpenTicket}
          />
        )}
      </div>

      <ChatInput
        value={inputValue}
        onChange={onInputChange}
        onSubmit={onSend}
        maxChars={config.maxQuestionChars}
        isSending={isSending}
        isCoolingDown={isCoolingDown}
        remainingSec={remainingSec}
        voiceSupported={voiceSupported}
        isListening={isListening}
        voiceError={voiceError}
        onToggleVoice={onToggleVoice}
      />

      <SourcePanel source={selectedSource} onClose={() => setSelectedSource(null)} />

      <Toast
        open={ticketNoticeOpen}
        variant="info"
        message={ES.chat.ticketComingSoon}
        onClose={() => setTicketNoticeOpen(false)}
      />
    </section>
  );
}

ChatWindow.propTypes = {
  config: PropTypes.shape({
    welcomeMessage: PropTypes.string.isRequired,
    suggestedQuestions: PropTypes.array,
    showDemoNotice: PropTypes.bool,
    maxQuestionChars: PropTypes.number.isRequired,
  }).isRequired,
  messages: PropTypes.arrayOf(PropTypes.object).isRequired,
  inputValue: PropTypes.string.isRequired,
  onInputChange: PropTypes.func.isRequired,
  onSend: PropTypes.func.isRequired,
  onSelectSuggested: PropTypes.func.isRequired,
  onRate: PropTypes.func.isRequired,
  onNewConversation: PropTypes.func.isRequired,
  onOpenTicket: PropTypes.func,
  isSending: PropTypes.bool,
  isCoolingDown: PropTypes.bool,
  remainingSec: PropTypes.number,
  voiceSupported: PropTypes.bool,
  isListening: PropTypes.bool,
  voiceError: PropTypes.string,
  onToggleVoice: PropTypes.func.isRequired,
  speechSupported: PropTypes.bool,
  speakingId: PropTypes.string,
  onSpeak: PropTypes.func.isRequired,
  compact: PropTypes.bool,
};
