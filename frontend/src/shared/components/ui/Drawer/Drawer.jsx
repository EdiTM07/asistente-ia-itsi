import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { X } from 'lucide-react';
import { ES } from '../../../i18n/es.js';

export function Drawer({ isOpen, onClose, title, children, side = 'right' }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    closeBtnRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const alignClass = side === 'left' ? 'justify-start' : 'justify-end';

  return (
    <div
      className={`fixed inset-0 z-50 flex ${alignClass} bg-slate-950/60 backdrop-blur-[1px]`}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm sm:max-w-md h-full flex flex-col bg-white dark:bg-slate-900 border-x border-slate-200 dark:border-slate-800 shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={ES.common.close}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="p-4 sm:p-5 overflow-y-auto flex-1">{children}</div>
      </aside>
    </div>
  );
}

Drawer.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  side: PropTypes.oneOf(['left', 'right']),
};
