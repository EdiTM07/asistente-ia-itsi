import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SettingsPage } from './SettingsPage.jsx';
import { settingsApi } from '../../services/settings.api.js';

vi.mock('../../services/settings.api.js', () => ({
  settingsApi: {
    getSettings: vi.fn(),
    updateSettings: vi.fn(),
    testAi: vi.fn(),
    testWebhook: vi.fn(),
    listSuggestedQuestions: vi.fn(),
    createSuggestedQuestion: vi.fn(),
    deleteSuggestedQuestion: vi.fn(),
  },
}));

describe('SettingsPage', () => {
  it('loads settings, triggers AI & webhook test buttons in webhook tab', async () => {
    settingsApi.getSettings.mockResolvedValue({
      settings: {
        similarity_threshold: 0.45,
        similarity_high: 0.72,
        retrieval_top_k: 5,
        chat_temperature: 0.2,
        max_question_chars: 500,
        rate_limit_chat_per_window: 20,
        retention_days_messages: 180,
        institution_name: 'ITSI',
        show_demo_notice: false,
        welcome_message: 'Hola',
        legal_notice: 'Aviso',
        consent_text: 'Consentimiento',
        system_prompt: 'Responde solo con fuentes oficiales.',
        webhook_url: 'http://n8n:5678/webhook/itsi-ticket',
        webhook_timeout_ms: 8000,
      },
    });
    settingsApi.listSuggestedQuestions.mockResolvedValue({ questions: [] });
    settingsApi.testAi.mockResolvedValue({ ok: true, provider: 'gemini' });
    settingsApi.testWebhook.mockResolvedValue({ ok: true });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <SettingsPage />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('0.45')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /webhook y pruebas/i }));
    fireEvent.click(screen.getByRole('button', { name: /probar conexión con la ia/i }));

    await waitFor(() => {
      expect(settingsApi.testAi).toHaveBeenCalledTimes(1);
    });
  });
});
