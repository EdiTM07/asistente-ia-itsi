import { describe, it, expect } from 'vitest';
import { formatTicketCode } from '../../../src/core/domain/ticket-code.js';

describe('formatTicketCode', () => {
  it('formats ticket codes as ITSI-AAAA-NNNN with zero padding', () => {
    expect(formatTicketCode(2026, 1)).toBe('ITSI-2026-0001');
    expect(formatTicketCode(2026, 42)).toBe('ITSI-2026-0042');
    expect(formatTicketCode(2026, 10000)).toBe('ITSI-2026-10000');
  });
});
