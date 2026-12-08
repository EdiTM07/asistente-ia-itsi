import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { ES } from '../../../../shared/i18n/es.js';
import { Modal } from '../../../../shared/components/ui/Modal/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Textarea } from '../../../../shared/components/ui/Textarea/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { TICKET_CONSTANTS, validateTicketForm } from '../../tickets.constants.js';
import { TicketConfirmation } from '../TicketConfirmation/index.js';

export function TicketModal({
  open,
  onClose,
  initialSummary = '',
  consentText = '',
  isSubmitting = false,
  submitError = '',
  createdTicket = null,
  onSubmit,
}) {
  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [summary, setSummary] = useState(initialSummary);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setSummary(initialSummary || '');
      setContactName('');
      setContactInfo('');
      setConsent(false);
      setErrors({});
    }
  }, [open, initialSummary]);

  const hasContact = contactInfo.trim().length > 0;
  const resolvedConsentText = consentText?.trim() || ES.tickets.defaultConsentText;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const fieldErrors = validateTicketForm({ summary, contactInfo, consent });
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    onSubmit({
      summary: summary.trim(),
      contactName: contactName.trim() || undefined,
      contactInfo: contactInfo.trim() || undefined,
      consent: Boolean(consent),
    });
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={createdTicket ? ES.tickets.createdTitle : ES.tickets.modalTitle}
      footer={
        createdTicket ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {ES.common.close}
          </Button>
        ) : null
      }
    >
      {createdTicket ? (
        <TicketConfirmation ticket={createdTicket} onClose={onClose} />
      ) : (
        <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {ES.tickets.modalSubtitle}
          </p>

          <Input
            id="ticket-contact-name"
            label={ES.tickets.nameLabel}
            placeholder={ES.tickets.namePlaceholder}
            maxLength={TICKET_CONSTANTS.MAX_NAME_CHARS}
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            disabled={isSubmitting}
          />

          <Input
            id="ticket-contact-info"
            label={ES.tickets.contactLabel}
            placeholder={ES.tickets.contactPlaceholder}
            hint={ES.tickets.contactHint}
            maxLength={TICKET_CONSTANTS.MAX_CONTACT_CHARS}
            value={contactInfo}
            onChange={(e) => setContactInfo(e.target.value)}
            disabled={isSubmitting}
          />

          <Textarea
            id="ticket-summary"
            label={ES.tickets.summaryLabel}
            placeholder={ES.tickets.summaryPlaceholder}
            rows={4}
            maxLength={TICKET_CONSTANTS.MAX_SUMMARY_CHARS}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            error={errors.summary}
            disabled={isSubmitting}
          />

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 dark:border-slate-700 dark:bg-slate-800/60">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {resolvedConsentText}
            </p>
            <label className="flex items-start gap-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                disabled={isSubmitting}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-itsi-700 focus:ring-itsi-500"
              />
              <span>
                {ES.tickets.consentLabel}
                {hasContact ? ' *' : ''}
              </span>
            </label>
            {errors.consent ? (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {errors.consent}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <p role="alert" className="text-xs sm:text-sm text-rose-600 dark:text-rose-400">
              {submitError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {ES.common.cancel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? ES.tickets.submittingButton : ES.tickets.submitButton}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

TicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  initialSummary: PropTypes.string,
  consentText: PropTypes.string,
  isSubmitting: PropTypes.bool,
  submitError: PropTypes.string,
  createdTicket: PropTypes.shape({
    ticketCode: PropTypes.string.isRequired,
    status: PropTypes.string,
    createdAt: PropTypes.string.isRequired,
  }),
  onSubmit: PropTypes.func.isRequired,
};
