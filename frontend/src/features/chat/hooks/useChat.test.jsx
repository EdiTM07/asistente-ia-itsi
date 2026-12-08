import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PropTypes from 'prop-types';
import { useChat } from './useChat.js';
import { chatApi } from '../services/chat.api.js';

vi.mock('../services/chat.api.js', () => ({
  chatApi: {
    getPublicConfig: vi.fn(),
    sendMessage: vi.fn(),
    rateMessage: vi.fn(),
  },
}));

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function Wrapper({ children }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  Wrapper.propTypes = {
    children: PropTypes.node.isRequired,
  };
  return Wrapper;
}

describe('useChat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    chatApi.getPublicConfig.mockResolvedValue({
      welcomeMessage: 'Bienvenido al ITSI',
      legalNotice: 'Aviso legal',
      consentText: 'Consentimiento',
      suggestedQuestions: [{ id: 'q1', question: '¿Cuándo inicia la matrícula?' }],
      showDemoNotice: true,
      maxQuestionChars: 500,
    });
  });

  it('loads public config, sends a question, rates a response, and resets conversation', async () => {
    chatApi.sendMessage.mockResolvedValue({
      messageId: 'msg-1',
      answer: 'La matrícula inicia el 15 de marzo.',
      sources: [{ chunkId: 'c1', documentTitle: 'Calendario', excerpt: '15 de marzo' }],
      confidence: 'alta',
      requiresHuman: false,
      suggestedArea: 'Secretaría',
    });
    chatApi.rateMessage.mockResolvedValue({ ok: true });

    const { result } = renderHook(() => useChat({ channel: 'web' }), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.config.welcomeMessage).toBe('Bienvenido al ITSI');
    });

    await act(async () => {
      await result.current.sendQuestion('¿Cuándo inicia la matrícula?');
    });

    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[1].answer || result.current.messages[1].content).toContain(
      '15 de marzo',
    );
    expect(result.current.messages[1].requiresHuman).toBe(false);

    await act(async () => {
      await result.current.rateMessage('msg-1', 1);
    });
    expect(chatApi.rateMessage).toHaveBeenCalledWith({ messageId: 'msg-1', rating: 1 });
    expect(result.current.messages[1].rating).toBe(1);

    const prevSession = result.current.sessionId;
    act(() => {
      result.current.startNewConversation();
    });
    expect(result.current.messages).toHaveLength(0);
    expect(result.current.sessionId).not.toBe(prevSession);
  });

  it('flags requiresHuman when user explicitly asks for a human', async () => {
    chatApi.sendMessage.mockResolvedValue({
      messageId: 'msg-2',
      answer: 'Aquí tienes información general.',
      sources: [],
      confidence: 'media',
      requiresHuman: false,
      suggestedArea: 'Otro',
    });

    const { result } = renderHook(() => useChat({ channel: 'web' }), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.sendQuestion('Quiero hablar con una persona de secretaría');
    });

    expect(result.current.messages[1].requiresHuman).toBe(true);
  });
});
