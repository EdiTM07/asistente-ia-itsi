import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ES } from '../../../../shared/i18n/es.js';
import { ROUTES } from '../../../../config/constants.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Spinner } from '../../../../shared/components/ui/Spinner/index.js';
import { EmptyState } from '../../../../shared/components/ui/EmptyState/index.js';
import { useTicketStatus } from '../../hooks/useTicketStatus.js';
import { TicketStatusCard } from '../../components/TicketStatusCard/index.js';

export function TicketStatusPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [searchCode, setSearchCode] = useState(code);
  const { normalizedCode, isValidCode, data, isLoading, isError } = useTicketStatus(code);

  const handleSearch = (e) => {
    e.preventDefault();
    const cleaned = searchCode.trim().toUpperCase();
    if (cleaned) {
      navigate(`/ticket/${encodeURIComponent(cleaned)}`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Card title={ES.tickets.statusPageTitle} subtitle={ES.tickets.statusPageSubtitle}>
        <div className="space-y-5">
          {!isValidCode ? (
            <EmptyState
              title={ES.tickets.statusNotFoundTitle}
              description={ES.tickets.statusInvalidCode}
            />
          ) : isLoading ? (
            <div className="flex items-center justify-center py-8 gap-2 text-sm text-slate-600 dark:text-slate-300">
              <Spinner size="md" />
              <span>{ES.common.loading}</span>
            </div>
          ) : isError || !data ? (
            <EmptyState
              title={ES.tickets.statusNotFoundTitle}
              description={ES.tickets.statusNotFoundBody}
            />
          ) : (
            <TicketStatusCard code={normalizedCode} statusData={data} />
          )}

          <form
            onSubmit={handleSearch}
            className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end gap-2"
          >
            <div className="flex-1">
              <Input
                id="ticket-search-code"
                label={ES.tickets.searchAnotherLabel}
                placeholder={ES.tickets.searchAnotherPlaceholder}
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" className="w-full sm:w-auto">
              {ES.tickets.searchButton}
            </Button>
          </form>

          <div>
            <Link
              to={ROUTES.HOME}
              className="text-sm font-medium text-itsi-700 hover:underline dark:text-itsi-400"
            >
              ← {ES.tickets.backToChat}
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
