import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SourceCard } from './SourceCard.jsx';

describe('SourceCard', () => {
  it('renders document title, section, validFrom and invokes onSelect on click', () => {
    const source = {
      chunkId: 'chunk-1',
      documentTitle: 'Reglamento de Matrícula',
      section: 'Artículo 4',
      validFrom: '2026-01-10',
      excerpt: 'El plazo ordinario es de 15 días.',
    };
    const onSelect = vi.fn();

    render(<SourceCard source={source} onSelect={onSelect} />);

    expect(screen.getByText('Reglamento de Matrícula')).toBeInTheDocument();
    expect(screen.getByText(/Artículo 4/)).toBeInTheDocument();
    expect(screen.getByText(/2026-01-10/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledWith(source);
  });
});
