import PropTypes from 'prop-types';
import { Link, Route } from 'react-router-dom';
import { ES } from '../../shared/i18n/es.js';
import { ROUTES } from '../../config/constants.js';
import { PublicLayout } from '../../shared/layouts/PublicLayout/index.js';
import { Card } from '../../shared/components/ui/Card/index.js';
import { UiCatalog } from '../../shared/components/ui/UiCatalog/index.js';

function PlaceholderView({ title, subtitle, showCatalogLink = false }) {
  return (
    <Card title={title} subtitle={subtitle}>
      <p className="text-sm text-slate-600 dark:text-slate-300">{ES.common.comingSoon}</p>
      {showCatalogLink ? (
        <div className="mt-4">
          <Link
            to={ROUTES.UI_CATALOG}
            className="inline-flex items-center rounded-lg bg-itsi-700 px-4 py-2 text-sm font-medium text-white hover:bg-itsi-800 dark:bg-itsi-500 dark:text-slate-950 transition-colors"
          >
            {ES.catalog.title}
          </Link>
        </div>
      ) : null}
    </Card>
  );
}

PlaceholderView.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string.isRequired,
  showCatalogLink: PropTypes.bool,
};

export const publicRoutes = (
  <Route element={<PublicLayout />}>
    <Route
      path={ROUTES.HOME}
      element={
        <PlaceholderView
          title={ES.placeholders.chatTitle}
          subtitle={ES.placeholders.chatSubtitle}
          showCatalogLink
        />
      }
    />
    <Route
      path={ROUTES.TICKET_STATUS}
      element={
        <PlaceholderView
          title={ES.placeholders.ticketStatusTitle}
          subtitle={ES.placeholders.ticketStatusSubtitle}
        />
      }
    />
    <Route path={ROUTES.UI_CATALOG} element={<UiCatalog />} />
    <Route
      path={ROUTES.EMBED_DEMO}
      element={
        <PlaceholderView
          title={ES.placeholders.embedTitle}
          subtitle={ES.placeholders.embedSubtitle}
        />
      }
    />
  </Route>
);
