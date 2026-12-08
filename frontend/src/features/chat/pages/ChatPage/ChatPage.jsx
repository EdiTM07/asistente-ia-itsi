import { useCallback, useState } from 'react';
import { ES } from '../../../../shared/i18n/es.js';
import { useChat } from '../../hooks/useChat.js';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition.js';
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis.js';
import { ChatWindow } from '../../components/ChatWindow/index.js';
import { useCreateTicket } from '../../../tickets/hooks/useCreateTicket.js';
import { TicketModal } from '../../../tickets/components/TicketModal/index.js';

export function ChatPage() {
  const [inputValue, setInputValue] = useState('');
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketSummary, setTicketSummary] = useState('');

  const chat = useChat({ channel: 'web' });
  const synthesis = useSpeechSynthesis();
  const createTicket = useCreateTicket();

  const recognition = useSpeechRecognition({
    onTranscript: useCallback((text) => {
      setInputValue(text);
    }, []),
  });

  const handleSend = useCallback(async () => {
    const question = inputValue.trim();
    if (!question) {
      return;
    }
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

  const handleCloseTicket = useCallback(() => {
    setTicketOpen(false);
    createTicket.reset();
  }, [createTicket]);

  const handleSubmitTicket = useCallback(
    (formValues) => {
      createTicket.mutate({
        sessionId: chat.sessionId,
        ...formValues,
      });
    },
    [chat.sessionId, createTicket],
  );

  return (
    <>
      <ChatWindow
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

      <TicketModal
        open={ticketOpen}
        onClose={handleCloseTicket}
        initialSummary={ticketSummary}
        consentText={chat.config.consentText}
        isSubmitting={createTicket.isPending}
        submitError={
          createTicket.error?.message || (createTicket.isError ? ES.tickets.errGeneric : '')
        }
        createdTicket={createTicket.data || null}
        onSubmit={handleSubmitTicket}
      />
    </>
  );
}
