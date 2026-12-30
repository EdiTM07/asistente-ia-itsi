import { useState } from 'react';
import PropTypes from 'prop-types';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const isAdmin = user?.role === ROLES.ADMIN;
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const activeItem =
    visibleItems.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to))) ||
    visibleItems[0];

  const renderNav = (collapsed = false) => (
    <nav aria-label={ES.app.adminLink} className="flex flex-col gap-1 p-2.5">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center rounded-lg py-2.5 text-sm font-medium transition-colors ${
                collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
              } ${
                isActive
                  ? 'bg-itsi-700 text-white dark:bg-itsi-500 dark:text-slate-950'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        );
      })}
    </nav>
  );

  const renderFooter = (collapsed = false) => (
    <div
      className={`shrink-0 border-t border-slate-200 dark:border-slate-800 space-y-2.5 ${
        collapsed ? 'p-2' : 'p-3'
      }`}
    >
      <Link
        to={ROUTES.HOME}
        title={collapsed ? 'Ir al chat público' : undefined}
        aria-label={collapsed ? 'Ir al chat público' : undefined}
        onClick={() => setMenuOpen(false)}
        className={`flex items-center rounded-lg py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
          collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
        }`}
      >
        <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!collapsed ? <span className="truncate">Ir al chat público</span> : null}
      </Link>

      {!collapsed ? (
        <div className="px-2.5 space-y-0.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {user?.fullName || ES.app.name}
          </p>
          {user?.email ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={onLogout}
        title={collapsed ? ES.auth.logout : undefined}
        aria-label={collapsed ? ES.auth.logout : undefined}
        className={`w-full inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
          collapsed ? 'px-2' : 'gap-2 px-3'
        }`}
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!collapsed ? <span>{ES.auth.logout}</span> : null}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-200 ${
          sidebarOpen ? 'lg:w-64' : 'lg:w-16'
        }`}
      >
        <div
          className={`h-14 flex items-center border-b border-slate-200 dark:border-slate-800 shrink-0 ${
            sidebarOpen ? 'px-4 gap-2.5' : 'justify-center px-2'
          }`}
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg p-0.5 bg-transparent dark:bg-white transition-colors">
            <img
              src="/isotipo-itsia.png"
              alt="Logo ITSI"
              className="h-full w-full object-contain"
            />
          </span>
          {sidebarOpen ? (
            <span className="font-semibold text-sm truncate">{ES.app.adminLink}</span>
          ) : null}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto">{renderNav(!sidebarOpen)}</div>
        {renderFooter(!sidebarOpen)}
      </aside>

      <Drawer
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={ES.app.adminLink}
        side="left"
      >
        <div className="flex flex-col h-full -m-4 sm:-m-5">
          <div className="flex-1 overflow-y-auto">{renderNav(false)}</div>
          {renderFooter(false)}
        </div>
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
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={
                sidebarOpen ? 'Contraer menú de navegación' : 'Expandir menú de navegación'
              }
              title={sidebarOpen ? 'Contraer menú' : 'Expandir menú'}
              className="hidden lg:inline-flex rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <span className="font-semibold text-sm sm:text-base truncate">
              {activeItem?.label || ES.app.adminLink}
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
    email: PropTypes.string,
    role: PropTypes.string,
  }),
  onLogout: PropTypes.func,
  children: PropTypes.node,
};
