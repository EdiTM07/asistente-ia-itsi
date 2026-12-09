import { Route } from 'react-router-dom';
import { ROUTES } from '../../config/constants.js';
import { EmbedLayout } from '../../shared/layouts/EmbedLayout/index.js';
import { EmbedChatPage } from '../../features/embed/pages/EmbedChatPage/index.js';

export const embedRoutes = (
  <Route element={<EmbedLayout />}>
    <Route path={ROUTES.EMBED} element={<EmbedChatPage />} />
  </Route>
);
