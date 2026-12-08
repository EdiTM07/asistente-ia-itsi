import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

export function TicketPrompt({ onOpenTicket }) {
  return (
    <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-itsi-200 bg-itsi-50/70 p-3 dark:border-itsi-900 dark:bg-itsi-950/40">
      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
        {ES.chat.ticketPromptText}
      </p>
      <Button
        variant="primary"
        size="sm"
        onClick={onOpenTicket}
        className="w-full sm:w-auto shrink-0"
      >
        {ES.chat.ticketPromptButton}
      </Button>
    </div>
  );
}

TicketPrompt.propTypes = {
  onOpenTicket: PropTypes.func.isRequired,
};
