import { describe, it, expect } from 'vitest';
import { maskPii } from '../../../src/shared/text/mask-pii.js';

describe('maskPii', () => {
  it('masks emails, Ecuadorian cédulas, and phone numbers while preserving academic numbers', () => {
    const input =
      'Hola, mi cédula es 1002345678, mi correo juan.perez@itsi.edu.ec y mi celular 0991234567 o +593 98 765 4321. ¿Cuánto cuesta el certificado de $5.00 del Art. 12 para 2026-02-01?';

    const masked = maskPii(input);

    expect(masked).not.toContain('1002345678');
    expect(masked).not.toContain('juan.perez@itsi.edu.ec');
    expect(masked).not.toContain('0991234567');
    expect(masked).not.toContain('+593 98 765 4321');
    expect(masked).toContain('[cédula oculta]');
    expect(masked).toContain('[correo oculto]');
    expect(masked).toContain('[teléfono oculto]');
    expect(masked).toContain('$5.00');
    expect(masked).toContain('Art. 12');
    expect(masked).toContain('2026-02-01');
  });
});
