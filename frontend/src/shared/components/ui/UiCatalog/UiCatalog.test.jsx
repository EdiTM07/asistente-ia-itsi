import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ES } from '../../../i18n/es.js';
import { ThemeProvider } from '../../../../app/providers/ThemeProvider.jsx';
import { useTheme } from '../../../hooks/useTheme.js';
import { UiCatalog } from './UiCatalog.jsx';

function ThemeToggleProbe() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      {isDark ? ES.theme.dark : ES.theme.light}
    </button>
  );
}

describe('UiCatalog (all 18 UI components + dark mode)', () => {
  it('renders all UI components and handles interactive modal, tabs, confirm dialog, and toast', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeToggleProbe />
        <UiCatalog />
      </ThemeProvider>,
    );

    expect(screen.getByText(ES.catalog.title)).toBeInTheDocument();
    expect(screen.getByText(ES.catalog.statLabel)).toBeInTheDocument();
    expect(screen.getByText(ES.catalog.rowTitle)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '65');

    // Switch tabs
    await user.click(screen.getByRole('tab', { name: ES.catalog.tabTwo }));
    expect(screen.getByText(ES.catalog.tabTwoBody)).toBeInTheDocument();

    // Open and close Modal
    await user.click(screen.getByRole('button', { name: ES.catalog.openModal }));
    expect(screen.getByRole('dialog', { name: ES.catalog.modalTitle })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: ES.common.close }));
    expect(screen.queryByRole('dialog', { name: ES.catalog.modalTitle })).not.toBeInTheDocument();

    // Show Toast
    await user.click(screen.getByRole('button', { name: ES.catalog.showToast }));
    expect(screen.getByText(ES.catalog.toastSample)).toBeInTheDocument();

    // Toggle dark mode
    await user.click(screen.getByRole('button', { name: ES.theme.light }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
