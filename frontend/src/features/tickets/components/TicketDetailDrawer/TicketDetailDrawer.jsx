import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Drawer } from '../../../../shared/components/ui/Drawer/index.js';
import { Select } from '../../../../shared/components/ui/Select/index.js';
import { Textarea } from '../../../../shared/components/ui/Textarea/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Spinner } from '../../../../shared/components/ui/Spinner/index.js';
import { formatDateTimeEc } from '../../tickets.constants.js';

const STATUS_OPTIONS = [
  { value: 'abierto', label: ES.tickets.statusAbierto },
  { value: 'en_proceso', label: ES.tickets.statusEnProceso },
  { value: 'cerrado', label: ES.tickets.statusCerrado },
];

export function TicketDetailDrawer({
  isOpen,
  onClose,
  detail,
  isLoading = false,
  isSaving = false,
  isResending = false,
  onSave,
  onResend,
}) {
  const ticket = detail?.ticket || null;
  const messages = detail?.messages || [];
  const [status, setStatus] = useState('abierto');
  const [resolutionNote, setResolutionNote] = useState('');

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status || 'abierto');
      setResolutionNote(ticket.resolutionNote || '');
    }
  }, [ticket]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!ticket) return;
    onSave(ticket.id, {
      status,
      resolutionNote: resolutionNote.trim() || null,
    });
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        ticket
          ? `${ES.admin.tickets.drawerTitle} · ${ticket.ticketCode}`
          : ES.admin.tickets.drawerTitle
      }
    >
      {isLoading || !ticket ? (
        <div className="py-10 flex justify-center">
          <Spinner size="md" label={ES.common.loading} />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm space-y-2 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {ES.admin.tickets.summaryLabel}
            </p>
            <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {ticket.summary}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ES.admin.tickets.contactLabel}:{' '}
              {ticket.contactName || ticket.contactInfo
                ? `${ticket.contactName || ''} ${ticket.contactInfo || ''}`.trim()
                : ES.admin.tickets.noContact}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ES.admin.tickets.colCreated}: {formatDateTimeEc(ticket.createdAt)}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <Select
              label={ES.admin.tickets.statusLabel}
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
            <Textarea
              label={ES.admin.tickets.resolutionNoteLabel}
              placeholder={ES.admin.tickets.resolutionNotePlaceholder}
              rows={3}
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="submit"
                variant="primary"
                disabled={isSaving}
                className="w-full sm:flex-1"
              >
                {ES.admin.tickets.saveChanges}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isResending}
                onClick={() => onResend(ticket.id)}
                className="w-full sm:flex-1"
              >
                {ES.admin.tickets.resendNotify}
              </Button>
            </div>
          </form>

          <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {ES.admin.tickets.conversationTitle}
            </h3>
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ES.admin.tickets.noConversation}
              </p>
            ) : (
              <div className="space-y-2">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg p-2.5 text-xs ${
                      m.role === 'user'
                        ? 'bg-itsi-50 text-itsi-900 dark:bg-itsi-950/60 dark:text-itsi-200'
                        : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <p className="font-semibold mb-0.5">
                      {m.role === 'user' ? ES.chat.youLabel : ES.chat.assistantLabel}
                    </p>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}

TicketDetailDrawer.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  detail: PropTypes.shape({
    ticket: PropTypes.object,
    messages: PropTypes.arrayOf(PropTypes.object),
  }),
  isLoading: PropTypes.bool,
  isSaving: PropTypes.bool,
  isResending: PropTypes.bool,
  onSave: PropTypes.func.isRequired,
  onResend: PropTypes.func.isRequired,
};
