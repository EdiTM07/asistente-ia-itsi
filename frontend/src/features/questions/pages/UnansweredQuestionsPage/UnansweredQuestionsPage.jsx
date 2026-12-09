import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Table } from '../../../../shared/components/ui/Table/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { useUnansweredQuestions } from '../../hooks/useUnansweredQuestions.js';

export function UnansweredQuestionsPage() {
  const { questions, markHandled } = useUnansweredQuestions();
  const [toastMsg, setToastMsg] = useState('');

  const handleMark = async (id) => {
    await markHandled.mutateAsync(id);
    setToastMsg(ES.admin.questions.handledToast);
  };

  const columns = [
    { key: 'question', header: ES.admin.questions.colQuestion, render: (r) => r.question },
    {
      key: 'count',
      header: ES.admin.questions.colCount,
      render: (r) => <Badge variant="warning">{r.count}</Badge>,
    },
    {
      key: 'lastSeen',
      header: ES.admin.questions.colLastSeen,
      render: (r) => (r.lastSeenAt ? new Date(r.lastSeenAt).toLocaleDateString('es-EC') : '—'),
    },
    {
      key: 'action',
      header: ES.admin.questions.colAction,
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          disabled={markHandled.isPending}
          onClick={() => handleMark(r.latestMessageId)}
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>{ES.admin.questions.markHandled}</span>
        </Button>
      ),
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
          getRowKey={(r) => r.latestMessageId || r.question}
          emptyMessage={ES.admin.questions.empty}
        />
      </Card>

      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
