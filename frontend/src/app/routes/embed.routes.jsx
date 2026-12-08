import { Route } from 'react-router-dom';
import { ES } from '../../shared/i18n/es.js';
import { ROUTES } from '../../config/constants.js';
import { EmbedLayout } from '../../shared/layouts/EmbedLayout/index.js';

function EmbedPlaceholder() {
  return (
    <div className="p-4 space-y-1">
      <h1 className="text-base font-semibold">{ES.placeholders.embedTitle}</h1>
      <p className="text-xs text-slate-500 dark:text-slate-400">{ES.placeholders.embedSubtitle}</p>
    </div>
  );
}

export const embedRoutes = (
  <Route element={<EmbedLayout />}>
    <Route path={ROUTES.EMBED} element={<EmbedPlaceholder />} />
  </Route>
);
