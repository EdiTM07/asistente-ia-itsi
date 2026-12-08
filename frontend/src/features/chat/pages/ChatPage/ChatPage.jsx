import { useCallback, useState } from 'react';
import { useChat } from '../../hooks/useChat.js';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition.js';
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis.js';
import { ChatWindow } from '../../components/ChatWindow/index.js';

export function ChatPage() {
  const [inputValue, setInputValue] = useState('');
  const chat = useChat({ channel: 'web' });
  const synthesis = useSpeechSynthesis();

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

  return (
    <ChatWindow
      config={chat.config}
      messages={chat.messages}
      inputValue={inputValue}
      onInputChange={setInputValue}
      onSend={handleSend}
      onSelectSuggested={handleSelectSuggested}
      onRate={chat.rateMessage}
      onNewConversation={handleNewConversation}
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
  );
}
