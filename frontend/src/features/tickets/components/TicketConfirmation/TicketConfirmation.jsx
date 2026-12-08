import { useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { formatDateTimeEc } from '../../tickets.constants.js';

export function TicketConfirmation({ ticket, onClose }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center dark:border-emerald-900 dark:bg-emerald-950/50">
        <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
          {ES.tickets.createdTitle}
        </p>
        <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
          {ES.tickets.createdSubtitle}
        </p>

        <div className="mt-3 rounded-lg bg-white px-4 py-3 border border-emerald-200 dark:bg-slate-900 dark:border-emerald-800">
          <p className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {ES.tickets.codeLabel}
          </p>
          <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-wider text-itsi-800 dark:text-itsi-300 select-all">
            {ticket.ticketCode}
          </p>
        </div>

        <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300">
          {ES.tickets.createdAtLabel}:{' '}
          <span className="font-medium">{formatDateTimeEc(ticket.createdAt)}</span>
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button type="button" variant="secondary" onClick={handleCopy} className="w-full sm:flex-1">
          {copied ? ES.tickets.copiedCode : ES.tickets.copyCode}
        </Button>
        <Link
          to={`/ticket/${encodeURIComponent(ticket.ticketCode)}`}
          onClick={onClose}
          className="inline-flex w-full sm:flex-1 items-center justify-center rounded-lg bg-itsi-700 px-4 py-2 text-sm font-medium text-white hover:bg-itsi-800 dark:bg-itsi-500 dark:text-slate-950 transition-colors"
        >
          {ES.tickets.viewStatusLink}
        </Link>
      </div>
    </div>
  );
}

TicketConfirmation.propTypes = {
  ticket: PropTypes.shape({
    ticketCode: PropTypes.string.isRequired,
    status: PropTypes.string,
    createdAt: PropTypes.string.isRequired,
  }).isRequired,
  onClose: PropTypes.func.isRequired,
};
