import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { CheckCircle2, Moon, Plus, Sun, Ticket } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { ROUTES } from '../../../../config/constants.js';
import { useTheme } from '../../../../shared/hooks/useTheme.js';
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
  const { isDark, toggleTheme } = useTheme();
  const scrollContainerRef = useRef(null);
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
      className={`flex flex-col bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden ${
        compact ? 'h-full w-full' : 'fixed inset-0 h-dvh w-full'
      }`}
    >
      {!compact ? (
        <header className="shrink-0 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto w-full max-w-4xl px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl p-1 bg-transparent dark:bg-white transition-colors">
                <img
                  src="/isotipo-itsia.png"
                  alt="Logo ITSI"
                  className="h-full w-full object-contain"
                />
              </span>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                  {ES.app.name}
                </h1>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>En línea</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onNewConversation}
                disabled={isSending && messages.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{ES.chat.newConversation}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? ES.theme.switchToLight : ES.theme.switchToDark}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                {isDark ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>
      ) : null}

      <div ref={scrollContainerRef} className="flex-1 min-h-0 overflow-y-auto">
        <div
          className={`mx-auto w-full space-y-4 ${
            compact ? 'p-3' : 'max-w-3xl px-3 sm:px-6 py-5 sm:py-6'
          }`}
        >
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
              scrollContainerRef={scrollContainerRef}
              onSelectSource={setSelectedSource}
              onRate={onRate}
              onSpeak={onSpeak}
              onOpenTicket={handleOpenTicket}
            />
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div
          className={`mx-auto w-full ${
            compact ? 'p-2.5' : 'max-w-3xl px-3 sm:px-6 pt-3 pb-2.5 space-y-2'
          }`}
        >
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

          {!compact ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              <p className="truncate">{config.legalNotice || ES.app.defaultLegalNotice}</p>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to="/ticket/ITSI-2026-0001"
                  className="inline-flex items-center gap-1 hover:text-itsi-700 dark:hover:text-itsi-300 transition-colors"
                >
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Consultar ticket</span>
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  to={ROUTES.ADMIN_LOGIN}
                  className="hover:text-itsi-700 dark:hover:text-itsi-300 transition-colors"
                >
                  {ES.app.adminLink}
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <SourcePanel source={selectedSource} onClose={() => setSelectedSource(null)} />

      <Toast
        tone="info"
        message={ticketNoticeOpen ? ES.chat.ticketComingSoon : ''}
        onClose={() => setTicketNoticeOpen(false)}
      />
    </section>
  );
}

ChatWindow.propTypes = {
  config: PropTypes.shape({
    welcomeMessage: PropTypes.string.isRequired,
    legalNotice: PropTypes.string,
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
