import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ES } from '../../../shared/i18n/es.js';
import { asksForHuman, CHAT_CONSTANTS } from '../chat.constants.js';
import { chatApi } from '../services/chat.api.js';
import { useChatSession } from './useChatSession.js';
import { useSendCooldown } from './useSendCooldown.js';

/**
 * Coordinates public config loading, conversation state, message sending, ratings,
 * human-assistance prompts, and session resets.
 * @param {{ channel?: 'web'|'embed' }} [options]
 */
export function useChat({ channel = 'web' } = {}) {
  const { sessionId, resetSession } = useChatSession();
  const { isCoolingDown, remainingSec, triggerCooldown } = useSendCooldown();
  const [messages, setMessages] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const configQuery = useQuery({
    queryKey: ['public-config'],
    queryFn: () => chatApi.getPublicConfig(),
  });

  const config = configQuery.data || {
    welcomeMessage: ES.app.tagline,
    legalNotice: ES.app.defaultLegalNotice,
    consentText: '',
    suggestedQuestions: [],
    showDemoNotice: false,
    maxQuestionChars: CHAT_CONSTANTS.DEFAULT_MAX_CHARS,
  };

  const sendQuestion = useCallback(
    async (rawText) => {
      const question = (rawText || '').trim();
      if (!question || isSending || isCoolingDown) {
        return false;
      }

      setErrorMessage('');
      setIsSending(true);
      triggerCooldown();

      const userMsgId = `user-${Date.now()}`;
      const userMsg = {
        id: userMsgId,
        role: 'user',
        content: question,
      };
      setMessages((prev) => [...prev, userMsg]);

      const requestedHuman = asksForHuman(question);

      try {
        const res = await chatApi.sendMessage({ sessionId, question, channel });
        const assistantMsg = {
          id: res.messageId,
          role: 'assistant',
          content: res.answer,
          sources: res.sources || [],
          confidence: res.confidence || 'baja',
          requiresHuman: Boolean(res.requiresHuman) || requestedHuman,
          suggestedArea: res.suggestedArea || 'Otro',
          rating: null,
          userQuestion: question,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        return true;
      } catch (err) {
        setErrorMessage(err?.message || ES.chat.errorSending);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: err?.message || ES.chat.errorSending,
            sources: [],
            confidence: 'baja',
            requiresHuman: true,
            suggestedArea: 'Otro',
            rating: null,
            userQuestion: question,
            isError: true,
          },
        ]);
        return false;
      } finally {
        setIsSending(false);
      }
    },
    [channel, isCoolingDown, isSending, sessionId, triggerCooldown],
  );

  const rateMessage = useCallback(async (messageId, rating) => {
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, rating } : m)));
    try {
      await chatApi.rateMessage({ messageId, rating });
    } catch {
      // Keep UI responsive; ignore transient rating errors
    }
  }, []);

  const startNewConversation = useCallback(() => {
    resetSession();
    setMessages([]);
    setErrorMessage('');
  }, [resetSession]);

  return {
    sessionId,
    config,
    isConfigLoading: configQuery.isLoading,
    messages,
    isSending,
    isCoolingDown,
    remainingSec,
    errorMessage,
    sendQuestion,
    rateMessage,
    startNewConversation,
  };
}
