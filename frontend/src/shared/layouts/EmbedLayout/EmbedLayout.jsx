import PropTypes from 'prop-types';
import { Outlet } from 'react-router-dom';

export function EmbedLayout({ children = null }) {
  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {children || <Outlet />}
    </div>
  );
}

EmbedLayout.propTypes = {
  children: PropTypes.node,
};
