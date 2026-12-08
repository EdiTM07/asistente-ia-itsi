import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TicketModal } from './TicketModal.jsx';

describe('TicketModal', () => {
  it('enforces summary length and consent when contact is provided, then submits valid data', () => {
    const onSubmit = vi.fn();
    render(
      <MemoryRouter>
        <TicketModal
          open
          onClose={vi.fn()}
          initialSummary="Corto"
          consentText="Texto LOPDP configurado"
          onSubmit={onSubmit}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Texto LOPDP configurado')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /enviar solicitud/i }));
    expect(screen.getByText(/al menos 10 caracteres/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/resumen de tu consulta/i), {
      target: { value: 'Necesito ayuda con mi certificado de matrícula' },
    });
    fireEvent.change(screen.getByLabelText(/correo o teléfono/i), {
      target: { value: 'estudiante@itsi.edu.ec' },
    });

    fireEvent.click(screen.getByRole('button', { name: /enviar solicitud/i }));
    expect(screen.getByText(/debes aceptar el consentimiento/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /enviar solicitud/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      summary: 'Necesito ayuda con mi certificado de matrícula',
      contactName: undefined,
      contactInfo: 'estudiante@itsi.edu.ec',
      consent: true,
    });
  });

  it('renders confirmation with copyable code and status link after creation', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(
      <MemoryRouter>
        <TicketModal
          open
          onClose={vi.fn()}
          createdTicket={{
            ticketCode: 'ITSI-2026-0042',
            status: 'abierto',
            createdAt: '2026-12-08T16:00:00.000Z',
          }}
          onSubmit={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('ITSI-2026-0042')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /ver estado del ticket/i });
    expect(link).toHaveAttribute('href', '/ticket/ITSI-2026-0042');

    fireEvent.click(screen.getByRole('button', { name: /copiar código/i }));
    expect(writeText).toHaveBeenCalledWith('ITSI-2026-0042');
  });
});
