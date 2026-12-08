import PropTypes from 'prop-types';
import { Navigate, Outlet, Route } from 'react-router-dom';
import { ES } from '../../shared/i18n/es.js';
import { ROLES, ROUTES } from '../../config/constants.js';
import { useAuth } from '../../features/auth/hooks/useAuth.js';
import { AdminLayout } from '../../shared/layouts/AdminLayout/index.js';
import { Card } from '../../shared/components/ui/Card/index.js';
import { Spinner } from '../../shared/components/ui/Spinner/index.js';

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

function AdminSectionPlaceholder({ title }) {
  return (
    <Card title={title} subtitle={ES.placeholders.adminSubtitle}>
      <p className="text-sm text-slate-600 dark:text-slate-300">{ES.common.comingSoon}</p>
    </Card>
  );
}

AdminSectionPlaceholder.propTypes = {
  title: PropTypes.string.isRequired,
};

function LoginPlaceholder() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md">
        <Card title={ES.auth.loginTitle} subtitle={ES.placeholders.adminSubtitle}>
          <p className="text-sm text-slate-600 dark:text-slate-300">{ES.common.comingSoon}</p>
        </Card>
      </div>
    </div>
  );
}

export const adminRoutes = (
  <>
    <Route path={ROUTES.ADMIN_LOGIN} element={<LoginPlaceholder />} />
    <Route element={<RequireAuth />}>
      <Route
        path={ROUTES.ADMIN_DASHBOARD}
        element={<AdminSectionPlaceholder title={ES.nav.dashboard} />}
      />
      <Route
        path={ROUTES.ADMIN_TICKETS}
        element={<AdminSectionPlaceholder title={ES.nav.tickets} />}
      />
      <Route
        path={ROUTES.ADMIN_QUESTIONS}
        element={<AdminSectionPlaceholder title={ES.nav.questions} />}
      />
      <Route
        path={ROUTES.ADMIN_REPORTS}
        element={<AdminSectionPlaceholder title={ES.nav.reports} />}
      />
      <Route element={<RequireRole allowedRoles={[ROLES.ADMIN]} />}>
        <Route
          path={ROUTES.ADMIN_DOCUMENTS}
          element={<AdminSectionPlaceholder title={ES.nav.documents} />}
        />
        <Route
          path={ROUTES.ADMIN_KEY_FACTS}
          element={<AdminSectionPlaceholder title={ES.nav.keyFacts} />}
        />
        <Route
          path={ROUTES.ADMIN_USERS}
          element={<AdminSectionPlaceholder title={ES.nav.users} />}
        />
        <Route
          path={ROUTES.ADMIN_SETTINGS}
          element={<AdminSectionPlaceholder title={ES.nav.settings} />}
        />
        <Route
          path={ROUTES.ADMIN_SYSTEM}
          element={<AdminSectionPlaceholder title={ES.nav.system} />}
        />
      </Route>
    </Route>
  </>
);
