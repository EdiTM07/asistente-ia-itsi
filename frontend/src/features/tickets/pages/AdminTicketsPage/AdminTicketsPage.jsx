import { useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Select } from '../../../../shared/components/ui/Select/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { formatDateTimeEc } from '../../tickets.constants.js';
import { useAdminTickets } from '../../hooks/useAdminTickets.js';
import { TicketDetailDrawer } from '../../components/TicketDetailDrawer/index.js';

const STATUS_FILTERS = [
  { value: '', label: ES.admin.tickets.filterAll },
  { value: 'abierto', label: ES.tickets.statusAbierto },
  { value: 'en_proceso', label: ES.tickets.statusEnProceso },
  { value: 'cerrado', label: ES.tickets.statusCerrado },
];

const AREA_FILTERS = [
  { value: '', label: ES.admin.tickets.filterAll },
  { value: 'Secretaría', label: 'Secretaría' },
  { value: 'Financiero', label: 'Financiero' },
  { value: 'Otro', label: 'Otro' },
];

const STATUS_VARIANT = {
  abierto: 'info',
  en_proceso: 'warning',
  cerrado: 'success',
};

export function AdminTicketsPage() {
  const [status, setStatus] = useState('');
  const [suggestedArea, setSuggestedArea] = useState('');
  const [code, setCode] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const { tickets, detail, isDetailLoading, updateTicket, resendNotification, exportCsv } =
    useAdminTickets({ status, suggestedArea, code }, selectedId);

  const handleSave = async (id, payload) => {
    await updateTicket.mutateAsync({ id, payload });
    setToastMsg(ES.admin.tickets.savedToast);
  };

  const handleResend = async (id) => {
    await resendNotification.mutateAsync(id);
    setToastMsg(ES.admin.tickets.resentToast);
  };

  const columns = [
    { key: 'code', header: ES.admin.tickets.colCode, render: (r) => r.ticketCode },
    { key: 'area', header: ES.admin.tickets.colArea, render: (r) => r.suggestedArea },
    {
      key: 'status',
      header: ES.admin.tickets.colStatus,
      render: (r) => <Badge variant={STATUS_VARIANT[r.status] || 'neutral'}>{r.status}</Badge>,
    },
    {
      key: 'notified',
      header: ES.admin.tickets.colNotified,
      render: (r) => (
        <Badge variant={r.notified ? 'success' : 'warning'}>
          {r.notified ? ES.admin.tickets.notifiedYes : ES.admin.tickets.notifiedNo}
        </Badge>
      ),
    },
    {
      key: 'created',
      header: ES.admin.tickets.colCreated,
      render: (r) => formatDateTimeEc(r.createdAt),
    },
    {
      key: 'actions',
      header: ES.admin.tickets.colActions,
      render: (r) => (
        <button
          type="button"
          title={ES.admin.tickets.viewDetail}
          aria-label={`${ES.admin.tickets.viewDetail} ${r.ticketCode}`}
          onClick={() => setSelectedId(r.id)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-itsi-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-itsi-300 transition-colors"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            {ES.admin.tickets.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{ES.admin.tickets.subtitle}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{ES.admin.tickets.exportCsv}</span>
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <Select
            label={ES.admin.tickets.filterStatus}
            options={STATUS_FILTERS}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />
          <Select
            label={ES.admin.tickets.filterArea}
            options={AREA_FILTERS}
            value={suggestedArea}
            onChange={(e) => setSuggestedArea(e.target.value)}
          />
          <Input
            label={ES.admin.tickets.filterCode}
            placeholder="ITSI-2026-0001"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>

        <Table
          columns={columns}
          rows={tickets}
          getRowKey={(r) => r.id}
          emptyMessage={ES.admin.tickets.empty}
        />
      </Card>

      <TicketDetailDrawer
        isOpen={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        detail={detail}
        isLoading={isDetailLoading}
        isSaving={updateTicket.isPending}
        isResending={resendNotification.isPending}
        onSave={handleSave}
        onResend={handleResend}
      />

      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
