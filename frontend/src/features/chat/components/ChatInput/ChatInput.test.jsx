import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatInput } from './ChatInput.jsx';

describe('ChatInput', () => {
  it('displays character counter, submits on Enter, and hides voice button when unsupported', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const onToggleVoice = vi.fn();

    render(
      <ChatInput
        value="Hola"
        onChange={onChange}
        onSubmit={onSubmit}
        maxChars={500}
        voiceSupported={false}
        onToggleVoice={onToggleVoice}
      />,
    );

    expect(screen.getByText('4 / 500')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /dictar por voz/i })).not.toBeInTheDocument();

    const textarea = screen.getByRole('textbox');
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('disables submit during cooldown and renders voice button when supported', () => {
    render(
      <ChatInput
        value="Consulta válida"
        onChange={vi.fn()}
        onSubmit={vi.fn()}
        maxChars={500}
        isCoolingDown
        remainingSec={2}
        voiceSupported
        isListening={false}
        onToggleVoice={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /espera 2s/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /dictar por voz/i })).toBeInTheDocument();
  });
});
