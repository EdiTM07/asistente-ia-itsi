import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { formatDateTimeEc } from '../../tickets.constants.js';

const STATUS_STYLE = {
  abierto: { variant: 'info', label: ES.tickets.statusAbierto },
  en_proceso: { variant: 'warning', label: ES.tickets.statusEnProceso },
  cerrado: { variant: 'success', label: ES.tickets.statusCerrado },
};

export function TicketStatusCard({ code, statusData }) {
  const badge = STATUS_STYLE[statusData.status] || {
    variant: 'neutral',
    label: statusData.status,
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {ES.tickets.codeLabel}
          </p>
          <p className="text-lg sm:text-xl font-bold tracking-wider text-itsi-800 dark:text-itsi-300">
            {code}
          </p>
        </div>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm">
        <div>
          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {ES.tickets.createdAtLabel}
          </dt>
          <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
            {formatDateTimeEc(statusData.createdAt)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {ES.tickets.updatedAtLabel}
          </dt>
          <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
            {formatDateTimeEc(statusData.updatedAt)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

TicketStatusCard.propTypes = {
  code: PropTypes.string.isRequired,
  statusData: PropTypes.shape({
    status: PropTypes.string.isRequired,
    createdAt: PropTypes.string.isRequired,
    updatedAt: PropTypes.string.isRequired,
  }).isRequired,
};
