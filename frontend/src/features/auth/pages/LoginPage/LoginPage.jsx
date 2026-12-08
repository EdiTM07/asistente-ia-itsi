import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ES } from '../../../../shared/i18n/es.js';
import { ROUTES } from '../../../../config/constants.js';
import { useAuth } from '../../hooks/useAuth.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError(ES.admin.login.errRequired);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
    } catch (err) {
      setError(err?.message || ES.common.errorGeneric);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center space-y-1">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-itsi-700 text-sm font-bold text-white dark:bg-itsi-500 dark:text-slate-950">
            ITSI
          </span>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">{ES.app.name}</h1>
        </div>

        <Card title={ES.auth.loginTitle} subtitle={ES.admin.login.subtitle}>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              label={ES.admin.login.emailLabel}
              placeholder={ES.admin.login.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
            />
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              label={ES.admin.login.passwordLabel}
              placeholder={ES.admin.login.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
            />

            {error ? (
              <p role="alert" className="text-xs sm:text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="primary" disabled={isSubmitting} className="w-full">
              {isSubmitting ? ES.admin.login.submitting : ES.admin.login.submit}
            </Button>
          </form>
        </Card>

        <div className="text-center">
          <Link
            to={ROUTES.HOME}
            className="text-xs sm:text-sm font-medium text-itsi-700 hover:underline dark:text-itsi-400"
          >
            ← {ES.admin.login.backToChat}
          </Link>
        </div>
      </div>
    </div>
  );
}
