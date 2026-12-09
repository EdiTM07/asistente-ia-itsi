import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { useUnansweredQuestions } from '../../hooks/useUnansweredQuestions.js';

function formatDateEc(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function UnansweredQuestionsPage() {
  const { questions, markHandled } = useUnansweredQuestions();
  const [busyKey, setBusyKey] = useState('');
  const [toast, setToast] = useState({ message: '', tone: 'success' });

  const handleMarkGroup = async (row) => {
    const ids =
      Array.isArray(row.messageIds) && row.messageIds.length > 0
        ? row.messageIds
        : row.latestMessageId
          ? [row.latestMessageId]
          : [];
    if (ids.length === 0) return;

    setBusyKey(row.normalizedQuestion || ids[0]);
    try {
      for (const id of ids) {
        await markHandled.mutateAsync(id);
      }
      setToast({ message: ES.admin.questions.handledToast, tone: 'success' });
    } catch (err) {
      setToast({ message: err?.message || ES.common.errorGeneric, tone: 'error' });
    } finally {
      setBusyKey('');
    }
  };

  const columns = [
    {
      key: 'question',
      header: ES.admin.questions.colQuestion,
      render: (r) => (
        <p className="min-w-[220px] max-w-md text-sm text-slate-900 dark:text-slate-100 break-words">
          {r.sampleQuestion || r.question || '—'}
        </p>
      ),
    },
    {
      key: 'area',
      header: 'Área sugerida',
      render: (r) => <Badge variant="neutral">{r.suggestedArea || 'Otro'}</Badge>,
    },
    {
      key: 'count',
      header: ES.admin.questions.colCount,
      render: (r) => <Badge variant="warning">{r.count ?? 1}</Badge>,
    },
    {
      key: 'lastSeen',
      header: ES.admin.questions.colLastSeen,
      render: (r) => (
        <span className="whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
          {formatDateEc(r.lastAskedAt || r.lastSeenAt)}
        </span>
      ),
    },
    {
      key: 'action',
      header: ES.admin.questions.colAction,
      render: (r) => {
        const key = r.normalizedQuestion || r.messageIds?.[0] || '';
        const isRowBusy = busyKey === key;
        return (
          <Button
            size="sm"
            variant="secondary"
            disabled={Boolean(busyKey)}
            onClick={() => handleMarkGroup(r)}
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>{isRowBusy ? 'Guardando...' : ES.admin.questions.markHandled}</span>
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ES.admin.questions.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{ES.admin.questions.subtitle}</p>
      </div>

      <Card>
        <Table
          columns={columns}
          rows={questions}
          getRowKey={(r) => r.normalizedQuestion || r.messageIds?.[0] || r.sampleQuestion}
          emptyMessage={ES.admin.questions.empty}
        />
      </Card>

      <Toast
        message={toast.message}
        tone={toast.tone}
        onClose={() => setToast({ message: '', tone: 'success' })}
      />
    </div>
  );
}
