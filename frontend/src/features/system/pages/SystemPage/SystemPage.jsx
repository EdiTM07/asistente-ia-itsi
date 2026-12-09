import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { useSystem } from '../../hooks/useSystem.js';

export function SystemPage() {
  const { verification, isVerifying, refetchVerify, auditLogs } = useSystem();

  const auditColumns = [
    {
      key: 'date',
      header: ES.admin.system.colDate,
      render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString('es-EC') : '—'),
    },
    { key: 'action', header: ES.admin.system.colAction, render: (r) => r.action },
    {
      key: 'entity',
      header: ES.admin.system.colEntity,
      render: (r) => [r.entity, r.entityId].filter(Boolean).join(': ') || '—',
    },
    {
      key: 'user',
      header: ES.admin.system.colUser,
      render: (r) => r.userEmail || r.userId || 'Sistema',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ES.admin.system.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{ES.admin.system.subtitle}</p>
      </div>

      <Card
        title={ES.admin.system.verifyTitle}
        actions={
          <Button
            size="sm"
            variant="secondary"
            disabled={isVerifying}
            onClick={() => refetchVerify()}
          >
            {ES.admin.system.verifyRefresh}
          </Button>
        }
      >
        <pre className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3 text-xs overflow-x-auto max-h-64">
          {verification ? JSON.stringify(verification, null, 2) : ES.common.loading}
        </pre>
      </Card>

      <Card title={ES.admin.system.auditTitle}>
        <Table
          columns={auditColumns}
          rows={auditLogs}
          getRowKey={(r) => r.id}
          emptyMessage={ES.admin.system.emptyAudit}
        />
      </Card>
    </div>
  );
}
