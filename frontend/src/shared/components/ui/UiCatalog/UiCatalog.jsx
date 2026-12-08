import { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { ES } from '../../../i18n/es.js';
import { Button } from '../Button/index.js';
import { Input } from '../Input/index.js';
import { Textarea } from '../Textarea/index.js';
import { Select } from '../Select/index.js';
import { Modal } from '../Modal/index.js';
import { Drawer } from '../Drawer/index.js';
import { Badge } from '../Badge/index.js';
import { Card } from '../Card/index.js';
import { Table } from '../Table/index.js';
import { Tabs } from '../Tabs/index.js';
import { Spinner } from '../Spinner/index.js';
import { Toast } from '../Toast/index.js';
import { EmptyState } from '../EmptyState/index.js';
import { ProgressBar } from '../ProgressBar/index.js';
import { FileDropzone } from '../FileDropzone/index.js';
import { ConfirmDialog } from '../ConfirmDialog/index.js';
import { StatCard } from '../StatCard/index.js';
import { ChartCard } from '../ChartCard/index.js';

const AREA_OPTIONS = [
  { value: 'Secretaría', label: ES.catalog.sampleOptSecretaria },
  { value: 'Financiero', label: ES.catalog.sampleOptFinanciero },
  { value: 'Otro', label: ES.catalog.sampleOptOtro },
];

const DEMO_TABS = [
  { id: 'one', label: ES.catalog.tabOne },
  { id: 'two', label: ES.catalog.tabTwo },
];

const DEMO_COLUMNS = [
  { key: 'code', header: ES.catalog.colCode },
  { key: 'title', header: ES.catalog.colTitle },
  {
    key: 'status',
    header: ES.catalog.colStatus,
    render: (row) => <Badge tone="success">{row.status}</Badge>,
  },
];

const DEMO_ROWS = [
  { code: ES.catalog.rowCode, title: ES.catalog.rowTitle, status: ES.catalog.badgeActive },
];

export function UiCatalog() {
  const [activeTab, setActiveTab] = useState('one');
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ES.catalog.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{ES.catalog.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label={ES.catalog.statLabel}
          value={ES.catalog.statValue}
          delta={ES.catalog.statDelta}
          icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
        />
        <Card title={ES.catalog.buttonsSection} className="sm:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary">{ES.catalog.samplePrimary}</Button>
            <Button variant="secondary">{ES.catalog.sampleSecondary}</Button>
            <Button variant="ghost">{ES.catalog.sampleGhost}</Button>
            <Button variant="danger">{ES.catalog.sampleDanger}</Button>
            <Badge tone="success">{ES.catalog.badgeActive}</Badge>
            <Badge tone="info">{ES.catalog.badgeInfo}</Badge>
            <Badge tone="warning">{ES.catalog.badgeWarning}</Badge>
            <Badge tone="danger">{ES.catalog.badgeError}</Badge>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title={ES.catalog.inputsSection}>
          <div className="space-y-3">
            <Input
              label={ES.catalog.sampleInputLabel}
              placeholder={ES.catalog.sampleInputPlaceholder}
            />
            <Select
              label={ES.catalog.sampleSelectLabel}
              options={AREA_OPTIONS}
              placeholder={ES.ui.selectPlaceholder}
            />
            <Textarea
              label={ES.catalog.sampleTextareaLabel}
              placeholder={ES.catalog.sampleTextareaPlaceholder}
            />
          </div>
        </Card>

        <Card title={ES.catalog.feedbackSection}>
          <div className="space-y-4">
            <ProgressBar value={65} />
            <div className="flex flex-wrap items-center gap-3">
              <Spinner size="sm" />
              <Button variant="secondary" onClick={() => setModalOpen(true)}>
                {ES.catalog.openModal}
              </Button>
              <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                {ES.catalog.openDrawer}
              </Button>
              <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
                {ES.catalog.openConfirm}
              </Button>
              <Button variant="primary" onClick={() => setToastMsg(ES.catalog.toastSample)}>
                {ES.catalog.showToast}
              </Button>
            </div>
            <EmptyState title={ES.common.empty} />
          </div>
        </Card>
      </div>

      <Card title={ES.catalog.dataSection}>
        <div className="space-y-4">
          <Tabs tabs={DEMO_TABS} activeTab={activeTab} onChange={setActiveTab} />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {activeTab === 'one' ? ES.catalog.tabOneBody : ES.catalog.tabTwoBody}
          </p>
          <Table columns={DEMO_COLUMNS} rows={DEMO_ROWS} getRowKey={(row) => row.code} />
          <FileDropzone onFilesSelected={() => {}} />
        </div>
      </Card>

      <ChartCard title={ES.catalog.chartTitle} subtitle={ES.catalog.chartSubtitle}>
        <p className="text-sm text-slate-500 dark:text-slate-400">{ES.catalog.chartBody}</p>
      </ChartCard>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={ES.catalog.modalTitle}>
        <p className="text-sm text-slate-600 dark:text-slate-300">{ES.catalog.modalBody}</p>
      </Modal>
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={ES.catalog.drawerTitle}
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">{ES.catalog.drawerBody}</p>
      </Drawer>
      <ConfirmDialog
        isOpen={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => setConfirmOpen(false)}
      />
      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
