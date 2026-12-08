import PropTypes from 'prop-types';
import { Link, Outlet } from 'react-router-dom';
import { Moon, Sun, ShieldCheck } from 'lucide-react';
import { ES } from '../../i18n/es.js';
import { ROUTES } from '../../../config/constants.js';
import { useTheme } from '../../hooks/useTheme.js';

export function PublicLayout({ legalNotice = ES.app.defaultLegalNotice, children = null }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-itsi-700 focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        {ES.app.skipToContent}
      </a>
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-itsi-900 text-white">
        <div className="mx-auto max-w-5xl px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-itsi-500 text-slate-950 font-bold text-xs shrink-0">
              {ES.app.shortName}
            </span>
            <span className="font-semibold text-sm sm:text-base truncate">{ES.app.name}</span>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? ES.theme.switchToLight : ES.theme.switchToDark}
              className="rounded-lg p-2 text-slate-200 hover:bg-white/10 transition-colors"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <Link
              to={ROUTES.ADMIN_DASHBOARD}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium bg-white/10 hover:bg-white/20 transition-colors"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{ES.app.adminLink}</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 mx-auto w-full max-w-5xl px-3 sm:px-6 py-4 sm:py-6">
        {children || <Outlet />}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-center text-xs text-slate-500 dark:text-slate-400">
        <p className="mx-auto max-w-4xl">{legalNotice}</p>
      </footer>
    </div>
  );
}

PublicLayout.propTypes = {
  legalNotice: PropTypes.string,
  children: PropTypes.node,
};
