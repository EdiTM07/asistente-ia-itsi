import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../hooks/useAuth.js';
import { LoginPage } from './LoginPage.jsx';

describe('LoginPage', () => {
  it('validates required fields and submits credentials to login()', async () => {
    const login = vi.fn().mockResolvedValue({ id: 'u1', role: 'admin' });
    render(
      <AuthContext.Provider value={{ isAuthenticated: false, login }}>
        <MemoryRouter initialEntries={['/admin/login']}>
          <Routes>
            <Route path="/admin/login" element={<LoginPage />} />
            <Route path="/admin" element={<div>Panel Admin</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/correo y contraseña/i);
    expect(login).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'admin@itsi.edu.ec' },
    });
    fireEvent.change(screen.getByLabelText(/contraseña/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({
        email: 'admin@itsi.edu.ec',
        password: 'Password123!',
      });
    });
  });
});
