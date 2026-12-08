import { describe, it, expect } from 'vitest';
import { TICKET_CODE_REGEX, validateTicketForm } from './tickets.constants.js';

describe('tickets.constants', () => {
  it('validates summary length and conditional LOPDP consent', () => {
    const shortErr = validateTicketForm({ summary: 'corto', contactInfo: '', consent: false });
    expect(shortErr.summary).toBeDefined();
    expect(shortErr.consent).toBeUndefined();

    const consentErr = validateTicketForm({
      summary: 'Consulta válida de más de diez caracteres',
      contactInfo: 'ana@itsi.edu.ec',
      consent: false,
    });
    expect(consentErr.summary).toBeUndefined();
    expect(consentErr.consent).toBeDefined();

    const validNoContact = validateTicketForm({
      summary: 'Consulta válida sin datos de contacto',
      contactInfo: '',
      consent: false,
    });
    expect(validNoContact).toEqual({});

    const validWithContact = validateTicketForm({
      summary: 'Consulta válida con datos de contacto',
      contactInfo: '0991234567',
      consent: true,
    });
    expect(validWithContact).toEqual({});
  });

  it('matches ITSI-AAAA-NNNN ticket codes', () => {
    expect(TICKET_CODE_REGEX.test('ITSI-2026-0001')).toBe(true);
    expect(TICKET_CODE_REGEX.test('ITSI-2026-12345')).toBe(true);
    expect(TICKET_CODE_REGEX.test('INVALID-123')).toBe(false);
  });
});
