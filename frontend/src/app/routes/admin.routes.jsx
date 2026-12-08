import PropTypes from 'prop-types';
import { Navigate, Outlet, Route } from 'react-router-dom';
import { ES } from '../../shared/i18n/es.js';
import { ROLES, ROUTES } from '../../config/constants.js';
import { useAuth } from '../../features/auth/hooks/useAuth.js';
import { AdminLayout } from '../../shared/layouts/AdminLayout/index.js';
import { Card } from '../../shared/components/ui/Card/index.js';
import { Spinner } from '../../shared/components/ui/Spinner/index.js';
import { LoginPage } from '../../features/auth/pages/LoginPage/index.js';
import { DashboardPage } from '../../features/dashboard/pages/DashboardPage/index.js';
import { AdminTicketsPage } from '../../features/tickets/pages/AdminTicketsPage/index.js';
import { UnansweredQuestionsPage } from '../../features/questions/pages/UnansweredQuestionsPage/index.js';
import { DocumentsPage } from '../../features/documents/pages/DocumentsPage/index.js';
import { KeyFactsPage } from '../../features/key-facts/pages/KeyFactsPage/index.js';
import { SettingsPage } from '../../features/settings/pages/SettingsPage/index.js';
import { UsersPage } from '../../features/users/pages/UsersPage/index.js';
import { SystemPage } from '../../features/system/pages/SystemPage/index.js';

function RequireAuth() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" label={ES.auth.checkingSession} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.ADMIN_LOGIN} replace />;
  }

  return <AdminLayout user={user} onLogout={logout} />;
}

function RequireRole({ allowedRoles }) {
  const { user } = useAuth();
  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
  }
  return <Outlet />;
}

RequireRole.propTypes = {
  allowedRoles: PropTypes.arrayOf(PropTypes.string).isRequired,
};

function ReportsPlaceholder() {
  return (
    <Card title={ES.nav.reports} subtitle={ES.placeholders.adminSubtitle}>
      <p className="text-sm text-slate-600 dark:text-slate-300">{ES.common.comingSoon}</p>
    </Card>
  );
}

export const adminRoutes = (
  <>
    <Route path={ROUTES.ADMIN_LOGIN} element={<LoginPage />} />
    <Route element={<RequireAuth />}>
      <Route path={ROUTES.ADMIN_DASHBOARD} element={<DashboardPage />} />
      <Route path={ROUTES.ADMIN_TICKETS} element={<AdminTicketsPage />} />
      <Route path={ROUTES.ADMIN_QUESTIONS} element={<UnansweredQuestionsPage />} />
      <Route path={ROUTES.ADMIN_REPORTS} element={<ReportsPlaceholder />} />
      <Route element={<RequireRole allowedRoles={[ROLES.ADMIN]} />}>
        <Route path={ROUTES.ADMIN_DOCUMENTS} element={<DocumentsPage />} />
        <Route path={ROUTES.ADMIN_KEY_FACTS} element={<KeyFactsPage />} />
        <Route path={ROUTES.ADMIN_USERS} element={<UsersPage />} />
        <Route path={ROUTES.ADMIN_SETTINGS} element={<SettingsPage />} />
        <Route path={ROUTES.ADMIN_SYSTEM} element={<SystemPage />} />
      </Route>
    </Route>
  </>
);
