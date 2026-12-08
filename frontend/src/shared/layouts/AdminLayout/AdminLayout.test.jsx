import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ES } from '../../i18n/es.js';
import { ROLES } from '../../../config/constants.js';
import { ThemeProvider } from '../../../app/providers/ThemeProvider.jsx';
import { AdminLayout } from './AdminLayout.jsx';

describe('AdminLayout (responsive menu and role-based navigation)', () => {
  it('hides admin-only navigation items for staff and opens mobile drawer on menu click', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <MemoryRouter>
          <AdminLayout user={{ fullName: 'Personal ITSI', role: ROLES.STAFF }}>
            <div>{ES.nav.dashboard}</div>
          </AdminLayout>
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText(ES.nav.tickets)).toBeInTheDocument();
    expect(screen.queryByText(ES.nav.users)).not.toBeInTheDocument();
    expect(screen.queryByText(ES.nav.settings)).not.toBeInTheDocument();

    // Mobile hamburger opens responsive Drawer
    await user.click(screen.getByRole('button', { name: ES.common.openMenu }));
    expect(screen.getByRole('dialog', { name: ES.app.adminLink })).toBeInTheDocument();
  });

  it('shows all admin navigation items for admin role', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <AdminLayout user={{ fullName: 'Admin ITSI', role: ROLES.ADMIN }}>
            <div>{ES.nav.dashboard}</div>
          </AdminLayout>
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText(ES.nav.documents)).toBeInTheDocument();
    expect(screen.getByText(ES.nav.users)).toBeInTheDocument();
    expect(screen.getByText(ES.nav.settings)).toBeInTheDocument();
    expect(screen.getByText(ES.nav.system)).toBeInTheDocument();
  });
});
