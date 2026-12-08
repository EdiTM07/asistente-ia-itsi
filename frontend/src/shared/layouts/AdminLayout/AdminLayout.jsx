import { useState } from 'react';
import PropTypes from 'prop-types';
import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Database,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Server,
  Settings,
  Sun,
  Ticket,
  Users,
} from 'lucide-react';
import { ES } from '../../i18n/es.js';
import { ROLES, ROUTES } from '../../../config/constants.js';
import { useTheme } from '../../hooks/useTheme.js';
import { Drawer } from '../../components/ui/Drawer/index.js';

const NAV_ITEMS = [
  { to: ROUTES.ADMIN_DASHBOARD, label: ES.nav.dashboard, icon: LayoutDashboard, end: true },
  { to: ROUTES.ADMIN_TICKETS, label: ES.nav.tickets, icon: Ticket },
  { to: ROUTES.ADMIN_QUESTIONS, label: ES.nav.questions, icon: HelpCircle },
  { to: ROUTES.ADMIN_REPORTS, label: ES.nav.reports, icon: BarChart3 },
  { to: ROUTES.ADMIN_DOCUMENTS, label: ES.nav.documents, icon: FileText, adminOnly: true },
  { to: ROUTES.ADMIN_KEY_FACTS, label: ES.nav.keyFacts, icon: BookOpen, adminOnly: true },
  { to: ROUTES.ADMIN_USERS, label: ES.nav.users, icon: Users, adminOnly: true },
  { to: ROUTES.ADMIN_SETTINGS, label: ES.nav.settings, icon: Settings, adminOnly: true },
  { to: ROUTES.ADMIN_SYSTEM, label: ES.nav.system, icon: Server, adminOnly: true },
];

export function AdminLayout({ user = null, onLogout = () => {}, children = null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const isAdmin = user?.role === ROLES.ADMIN;
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const navContent = (
    <nav aria-label={ES.app.adminLink} className="flex flex-col gap-1 p-3">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-itsi-700 text-white dark:bg-itsi-500 dark:text-slate-950'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800">
          <Database
            className="h-5 w-5 text-itsi-700 dark:text-itsi-400 shrink-0"
            aria-hidden="true"
          />
          <span className="font-semibold text-sm truncate">{ES.app.adminLink}</span>
        </div>
        <div className="flex-1 overflow-y-auto">{navContent}</div>
      </aside>

      <Drawer
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={ES.app.adminLink}
        side="left"
      >
        {navContent}
      </Drawer>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 px-3 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={ES.common.openMenu}
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="font-semibold text-sm sm:text-base truncate">
              {user?.fullName || ES.app.name}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? ES.theme.switchToLight : ES.theme.switchToDark}
              className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{ES.auth.logout}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 overflow-x-hidden">{children || <Outlet />}</main>
      </div>
    </div>
  );
}

AdminLayout.propTypes = {
  user: PropTypes.shape({
    fullName: PropTypes.string,
    role: PropTypes.string,
  }),
  onLogout: PropTypes.func,
  children: PropTypes.node,
};
