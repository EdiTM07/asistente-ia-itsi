import { Link, Route, Routes } from 'react-router-dom';
import { ES } from '../../shared/i18n/es.js';
import { ROUTES } from '../../config/constants.js';
import { Card } from '../../shared/components/ui/Card/index.js';
import { publicRoutes } from './public.routes.jsx';
import { embedRoutes } from './embed.routes.jsx';
import { adminRoutes } from './admin.routes.jsx';

function NotFoundView() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card title={ES.common.notFoundTitle} subtitle={ES.common.notFoundDescription}>
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center rounded-lg bg-itsi-700 px-4 py-2 text-sm font-medium text-white hover:bg-itsi-800"
          >
            {ES.common.goHome}
          </Link>
        </Card>
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {publicRoutes}
      {embedRoutes}
      {adminRoutes}
      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}
