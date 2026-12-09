import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ES } from '../../../../shared/i18n/es.js';
import { ROLES } from '../../../../config/constants.js';
import { useAuth } from '../../../auth/hooks/useAuth.js';
import { Tabs } from '../../../../shared/components/ui/Tabs/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Spinner } from '../../../../shared/components/ui/Spinner/index.js';
import { useReports } from '../../hooks/useReports.js';
import { ReportFiltersBar } from '../../components/ReportFiltersBar/index.js';
import { ReportTabView } from '../../components/ReportTabView/index.js';
import { PrintableReportPreview } from '../../components/PrintableReportPreview/index.js';

const REPORT_TABS = [
  { id: 'executive', label: ES.admin.reports.tabExecutive },
  { id: 'usage', label: ES.admin.reports.tabUsage },
  { id: 'topics', label: ES.admin.reports.tabTopics },
  { id: 'gaps', label: ES.admin.reports.tabGaps },
  { id: 'tickets', label: ES.admin.reports.tabTickets },
  { id: 'satisfaction', label: ES.admin.reports.tabSatisfaction },
  { id: 'documents', label: ES.admin.reports.tabDocuments },
  { id: 'ai', label: ES.admin.reports.tabAi },
];

function computePresetRange(preset) {
  const today = new Date();
  const fmt = (d) => d.toISOString().slice(0, 10);
  const to = fmt(today);
  if (preset === 'today') return { from: to, to };
  if (preset === '7d') {
    const f = new Date(today.getTime() - 6 * 86400000);
    return { from: fmt(f), to };
  }
  if (preset === 'month') {
    return { from: `${to.slice(0, 8)}01`, to };
  }
  if (preset === 'prevMonth') {
    const firstThis = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
    const lastPrev = new Date(firstThis.getTime() - 86400000);
    const firstPrev = new Date(Date.UTC(lastPrev.getUTCFullYear(), lastPrev.getUTCMonth(), 1));
    return { from: fmt(firstPrev), to: fmt(lastPrev) };
  }
  const f = new Date(today.getTime() - 29 * 86400000);
  return { from: fmt(f), to };
}

export function ReportsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultRange = computePresetRange('30d');

  const tab = searchParams.get('tab') || 'executive';
  const from = searchParams.get('from') || defaultRange.from;
  const to = searchParams.get('to') || defaultRange.to;
  const area = searchParams.get('area') || '';
  const compare = searchParams.get('compare') === 'true';

  const [activePreset, setActivePreset] = useState('30d');
  const [printMode, setPrintMode] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiDraft, setAiDraft] = useState('');
  const [aiDraftLabel, setAiDraftLabel] = useState('');

  const effectiveTab = printMode ? 'executive' : tab;
  const {
    data,
    isLoading,
    isFetching,
    updatedAt,
    refetch,
    aiSummary,
    generateDemo,
    clearDemo,
    downloadExport,
  } = useReports(effectiveTab, { from, to, area, compare });

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === false || v === null || v === undefined) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    setSearchParams(next, { replace: true });
  };

  const handleGenerateAi = async () => {
    const res = await aiSummary.mutateAsync({ from, to, area: area || undefined });
    setAiDraft(res.draft || '');
    setAiDraftLabel(res.label || '');
    setAiEnabled(true);
  };

  const handleTogglePrintAi = async () => {
    if (aiEnabled) {
      setAiEnabled(false);
      return;
    }
    if (!aiDraft) {
      await handleGenerateAi();
    } else {
      setAiEnabled(true);
    }
  };

  if (printMode) {
    return (
      <PrintableReportPreview
        data={data}
        from={from}
        to={to}
        area={area}
        aiEnabled={aiEnabled}
        aiDraft={aiDraft}
        aiDraftLabel={aiDraftLabel}
        isGeneratingAi={aiSummary.isPending}
        onToggleAi={handleTogglePrintAi}
        onAiDraftChange={setAiDraft}
        onBack={() => setPrintMode(false)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Reportes e informes administrativos
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {ES.admin.reports.subtitle} ({from} → {to})
        </p>
      </div>

      {data?.hasDemoData ? (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
        >
          {ES.admin.reports.demoBanner}
        </div>
      ) : null}

      <ReportFiltersBar
        activePreset={activePreset}
        from={from}
        to={to}
        area={area}
        compare={compare}
        updatedAt={updatedAt}
        onChange={(patch) => {
          if (patch.from || patch.to) setActivePreset('custom');
          updateParams(patch);
        }}
        onPreset={(preset) => {
          setActivePreset(preset);
          updateParams(computePresetRange(preset));
        }}
        onRefresh={() => refetch()}
        onExportExcel={() => downloadExport({ format: 'xlsx', tab, from, to, area })}
        onExportCsv={() => downloadExport({ format: 'csv', tab, from, to, area })}
        onOpenPrintable={() => setPrintMode(true)}
        isRefreshing={isFetching}
      />

      {user?.role === ROLES.ADMIN ? (
        <div className="print:hidden flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={generateDemo.isPending}
            onClick={() => generateDemo.mutate()}
          >
            {ES.admin.reports.generateDemo}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={clearDemo.isPending}
            onClick={() => clearDemo.mutate()}
          >
            {ES.admin.reports.clearDemo}
          </Button>
        </div>
      ) : null}

      <div className="print:hidden">
        <Tabs
          tabs={REPORT_TABS}
          activeTab={tab}
          onChange={(nextTab) => updateParams({ tab: nextTab })}
        />
      </div>

      {isLoading ? (
        <div className="py-10 flex justify-center">
          <Spinner size="lg" label={ES.common.loading} />
        </div>
      ) : (
        <ReportTabView
          tab={tab}
          data={data}
          aiDraft={aiDraft}
          aiDraftLabel={aiDraftLabel}
          onAiDraftChange={setAiDraft}
          onGenerateAiSummary={handleGenerateAi}
          isGeneratingAi={aiSummary.isPending}
        />
      )}
    </div>
  );
}
