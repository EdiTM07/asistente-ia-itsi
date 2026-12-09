import { useCallback, useState } from 'react';
import { ES } from '../../../../shared/i18n/es.js';
import { useChat } from '../../../chat/hooks/useChat.js';
import { useSpeechRecognition } from '../../../chat/hooks/useSpeechRecognition.js';
import { useSpeechSynthesis } from '../../../chat/hooks/useSpeechSynthesis.js';
import { ChatWindow } from '../../../chat/components/ChatWindow/index.js';
import { useCreateTicket } from '../../../tickets/hooks/useCreateTicket.js';
import { TicketModal } from '../../../tickets/components/TicketModal/index.js';

export function EmbedChatPage() {
  const [inputValue, setInputValue] = useState('');
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketSummary, setTicketSummary] = useState('');

  const chat = useChat({ channel: 'embed' });
  const synthesis = useSpeechSynthesis();
  const createTicket = useCreateTicket();

  const recognition = useSpeechRecognition({
    onTranscript: useCallback((text) => {
      setInputValue(text);
    }, []),
  });

  const handleCloseParent = () => {
    window.parent?.postMessage({ type: 'itsi-assistant-close' }, '*');
  };

  const handleSend = useCallback(async () => {
    const question = inputValue.trim();
    if (!question) return;
    recognition.stop();
    setInputValue('');
    await chat.sendQuestion(question);
  }, [chat, inputValue, recognition]);

  const handleSelectSuggested = useCallback(
    async (question) => {
      recognition.stop();
      setInputValue('');
      await chat.sendQuestion(question);
    },
    [chat, recognition],
  );

  const handleNewConversation = useCallback(() => {
    recognition.stop();
    synthesis.stop();
    setInputValue('');
    chat.startNewConversation();
  }, [chat, recognition, synthesis]);

  const handleOpenTicket = useCallback(
    (message) => {
      createTicket.reset();
      setTicketSummary(message?.userQuestion || '');
      setTicketOpen(true);
    },
    [createTicket],
  );

  return (
    <div className="h-full w-full flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 bg-itsi-700 text-white text-xs font-semibold shrink-0">
        <span>{ES.chat.assistantLabel}</span>
        <button
          type="button"
          onClick={handleCloseParent}
          aria-label={ES.chat.closeWidget}
          className="rounded-md px-2 py-0.5 hover:bg-white/15"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 min-h-0">
        <ChatWindow
          compact
          config={chat.config}
          messages={chat.messages}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSend={handleSend}
          onSelectSuggested={handleSelectSuggested}
          onRate={chat.rateMessage}
          onNewConversation={handleNewConversation}
          onOpenTicket={handleOpenTicket}
          isSending={chat.isSending}
          isCoolingDown={chat.isCoolingDown}
          remainingSec={chat.remainingSec}
          voiceSupported={recognition.isSupported}
          isListening={recognition.isListening}
          voiceError={recognition.errorMessage}
          onToggleVoice={recognition.toggle}
          speechSupported={synthesis.isSupported}
          speakingId={synthesis.speakingId}
          onSpeak={synthesis.speak}
        />
      </div>

      <TicketModal
        open={ticketOpen}
        onClose={() => {
          setTicketOpen(false);
          createTicket.reset();
        }}
        initialSummary={ticketSummary}
        consentText={chat.config.consentText}
        isSubmitting={createTicket.isPending}
        submitError={
          createTicket.error?.message || (createTicket.isError ? ES.tickets.errGeneric : '')
        }
        createdTicket={createTicket.data || null}
        onSubmit={(formValues) => createTicket.mutate({ sessionId: chat.sessionId, ...formValues })}
      />
    </div>
  );
}
