import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EmbedChatPage } from './EmbedChatPage.jsx';
import { chatApi } from '../../../chat/services/chat.api.js';

vi.mock('../../../chat/services/chat.api.js', () => ({
  chatApi: {
    getPublicConfig: vi.fn().mockResolvedValue({
      welcomeMessage: 'Bienvenido al chat embebido',
      suggestedQuestions: [],
      showDemoNotice: false,
      maxQuestionChars: 500,
    }),
    sendMessage: vi.fn(),
    rateMessage: vi.fn(),
  },
}));

describe('EmbedChatPage', () => {
  it('renders compact chat and sends postMessage on close button click', () => {
    const postSpy = vi.spyOn(window.parent, 'postMessage').mockImplementation(() => {});
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <EmbedChatPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const closeBtn = screen.getByRole('button', { name: /cerrar asistente/i });
    fireEvent.click(closeBtn);

    expect(postSpy).toHaveBeenCalledWith({ type: 'itsi-assistant-close' }, '*');
    expect(chatApi.getPublicConfig).toHaveBeenCalled();
    postSpy.mockRestore();
  });
});
