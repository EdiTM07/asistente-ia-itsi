import { Route } from 'react-router-dom';
import { ROUTES } from '../../config/constants.js';
import { PublicLayout } from '../../shared/layouts/PublicLayout/index.js';
import { UiCatalog } from '../../shared/components/ui/UiCatalog/index.js';
import { ChatPage } from '../../features/chat/pages/ChatPage/index.js';
import { TicketStatusPage } from '../../features/tickets/pages/TicketStatusPage/index.js';
import { EmbedDemoPage } from '../../features/embed/pages/EmbedDemoPage/index.js';

export const publicRoutes = (
  <>
    <Route path={ROUTES.HOME} element={<ChatPage />} />
    <Route element={<PublicLayout />}>
      <Route path={ROUTES.TICKET_STATUS} element={<TicketStatusPage />} />
      <Route path={ROUTES.UI_CATALOG} element={<UiCatalog />} />
      <Route path={ROUTES.EMBED_DEMO} element={<EmbedDemoPage />} />
    </Route>
  </>
);
