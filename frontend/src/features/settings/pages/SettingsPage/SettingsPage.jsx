import { useEffect, useState } from 'react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Tabs } from '../../../../shared/components/ui/Tabs/index.js';
import { Input } from '../../../../shared/components/ui/Input/index.js';
import { Textarea } from '../../../../shared/components/ui/Textarea/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';
import { Toast } from '../../../../shared/components/ui/Toast/index.js';
import { ConfirmDialog } from '../../../../shared/components/ui/ConfirmDialog/index.js';
import { useSettings } from '../../hooks/useSettings.js';
import { SettingsStatusCards } from '../../components/SettingsStatusCards/index.js';
import { SuggestedQuestionsManager } from '../../components/SuggestedQuestionsManager/index.js';
import { EmbedSnippetPanel } from '../../components/EmbedSnippetPanel/index.js';

export function SettingsPage() {
  const {
    settings,
    aiInfo,
    suggestedQuestions,
    updateSettings,
    testAi,
    testWebhook,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    loadSampleData,
    clearSampleData,
    generateDemoReports,
    clearDemoReports,
  } = useSettings();

  const [tab, setTab] = useState('rag');
  const [form, setForm] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [aiStatus, setAiStatus] = useState(null);
  const [sampleStatus, setSampleStatus] = useState(null);
  const [demoStatus, setDemoStatus] = useState(null);
  const [confirmClearSample, setConfirmClearSample] = useState(false);
  const [testResult, setTestResult] = useState('');

  useEffect(() => {
    if (settings && !form) {
      setForm({ ...settings });
    }
  }, [form, settings]);

  const setField = (key, value) => setForm((prev) => ({ ...(prev || {}), [key]: value }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form) return;
    await updateSettings.mutateAsync({
      similarity_threshold: Number(form.similarity_threshold),
      similarity_high: Number(form.similarity_high),
      retrieval_top_k: Number(form.retrieval_top_k),
      chat_temperature: Number(form.chat_temperature),
      max_question_chars: Number(form.max_question_chars),
      rate_limit_chat_per_window: Number(form.rate_limit_chat_per_window),
      retention_days_messages: Number(form.retention_days_messages),
      institution_name: form.institution_name,
      show_demo_notice: Boolean(form.show_demo_notice),
      welcome_message: form.welcome_message,
      legal_notice: form.legal_notice,
      consent_text: form.consent_text,
      system_prompt: form.system_prompt,
      webhook_url: form.webhook_url || '',
      webhook_timeout_ms: Number(form.webhook_timeout_ms),
    });
    setToastMsg(ES.admin.settings.savedToast);
  };

  const handleTestAi = async () => {
    setAiStatus(null);
    try {
      const res = await testAi.mutateAsync();
      setAiStatus({
        ok: Boolean(res?.ok),
        message: res?.ok
          ? `Conexión exitosa · Chat: ${res.chatModel || 'OK'} (${res.responseMs ?? 0} ms) · Embeddings: ${res.embedModel || 'OK'} (${res.dimensions ?? 768} dims)`
          : res?.error || 'Error al probar conexión con la IA.',
      });
    } catch (err) {
      setAiStatus({ ok: false, message: err?.message || ES.common.errorGeneric });
    }
  };

  const handleLoadSample = async () => {
    setSampleStatus(null);
    try {
      const res = await loadSampleData.mutateAsync();
      setSampleStatus({
        ok: true,
        message: `Datos de ejemplo cargados: ${res?.documents?.loaded ?? 0} documento(s) nuevos, ${res?.documents?.skipped ?? 0} omitidos, ${res?.keyFacts?.imported ?? 0} datos clave.`,
      });
    } catch (err) {
      setSampleStatus({ ok: false, message: err?.message || ES.common.errorGeneric });
    }
  };

  const handleClearSample = async () => {
    setSampleStatus(null);
    try {
      const res = await clearSampleData.mutateAsync();
      setConfirmClearSample(false);
      setSampleStatus({
        ok: true,
        message: `Eliminados ${res?.deletedDocuments ?? 0} documentos y ${res?.deletedKeyFacts ?? 0} datos clave de ejemplo.`,
      });
    } catch (err) {
      setConfirmClearSample(false);
      setSampleStatus({ ok: false, message: err?.message || ES.common.errorGeneric });
    }
  };

  const handleGenerateDemo = async () => {
    setDemoStatus(null);
    try {
      const res = await generateDemoReports.mutateAsync();
      setDemoStatus({
        ok: true,
        message: `Generados ${res?.queriesCreated ?? 300} consultas y ${res?.ticketsCreated ?? 25} tickets de demostración.`,
      });
    } catch (err) {
      setDemoStatus({ ok: false, message: err?.message || ES.common.errorGeneric });
    }
  };

  const handleClearDemo = async () => {
    setDemoStatus(null);
    try {
      const res = await clearDemoReports.mutateAsync();
      setDemoStatus({
        ok: true,
        message: `Eliminados ${res?.deletedConversations ?? 0} conversaciones y ${res?.deletedTickets ?? 0} tickets demo.`,
      });
    } catch (err) {
      setDemoStatus({ ok: false, message: err?.message || ES.common.errorGeneric });
    }
  };

  const handleTestWebhook = async () => {
    const res = await testWebhook.mutateAsync();
    setTestResult(JSON.stringify(res));
  };

  const v = form || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ES.admin.settings.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{ES.admin.settings.subtitle}</p>
      </div>

      <SettingsStatusCards
        aiInfo={aiInfo}
        aiStatus={aiStatus}
        isTestingAi={testAi.isPending}
        onTestAi={handleTestAi}
        sampleStatus={sampleStatus}
        isLoadingSample={loadSampleData.isPending}
        isClearingSample={clearSampleData.isPending}
        onLoadSample={handleLoadSample}
        onClearSample={() => setConfirmClearSample(true)}
        demoStatus={demoStatus}
        isGeneratingDemo={generateDemoReports.isPending}
        isClearingDemo={clearDemoReports.isPending}
        onGenerateDemo={handleGenerateDemo}
        onClearDemo={handleClearDemo}
      />

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'rag', label: ES.admin.settings.tabRag },
          { id: 'messages', label: ES.admin.settings.tabMessages },
          { id: 'webhook', label: ES.admin.settings.tabWebhook },
          { id: 'embed', label: ES.admin.settings.tabEmbed },
        ]}
      />

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          {tab === 'rag' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                type="number"
                step="0.01"
                label={ES.admin.settings.similarityThreshold}
                value={v.similarity_threshold ?? ''}
                onChange={(e) => setField('similarity_threshold', e.target.value)}
              />
              <Input
                type="number"
                step="0.01"
                label={ES.admin.settings.similarityHigh}
                value={v.similarity_high ?? ''}
                onChange={(e) => setField('similarity_high', e.target.value)}
              />
              <Input
                type="number"
                label={ES.admin.settings.topK}
                value={v.retrieval_top_k ?? ''}
                onChange={(e) => setField('retrieval_top_k', e.target.value)}
              />
              <Input
                type="number"
                step="0.1"
                label={ES.admin.settings.temperature}
                value={v.chat_temperature ?? ''}
                onChange={(e) => setField('chat_temperature', e.target.value)}
              />
              <Input
                type="number"
                label={ES.admin.settings.maxChars}
                value={v.max_question_chars ?? ''}
                onChange={(e) => setField('max_question_chars', e.target.value)}
              />
              <Input
                type="number"
                label={ES.admin.settings.retentionDays}
                value={v.retention_days_messages ?? ''}
                onChange={(e) => setField('retention_days_messages', e.target.value)}
              />
              <Input
                label={ES.admin.settings.institutionName}
                value={v.institution_name ?? ''}
                onChange={(e) => setField('institution_name', e.target.value)}
              />
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 pt-6">
                <input
                  type="checkbox"
                  checked={Boolean(v.show_demo_notice)}
                  onChange={(e) => setField('show_demo_notice', e.target.checked)}
                />
                <span>{ES.admin.settings.showDemoNotice}</span>
              </label>
            </div>
          ) : null}

          {tab === 'messages' ? (
            <div className="space-y-4">
              <Textarea
                label={ES.admin.settings.welcomeMessage}
                rows={2}
                value={v.welcome_message ?? ''}
                onChange={(e) => setField('welcome_message', e.target.value)}
              />
              <Textarea
                label={ES.admin.settings.legalNotice}
                rows={2}
                value={v.legal_notice ?? ''}
                onChange={(e) => setField('legal_notice', e.target.value)}
              />
              <Textarea
                label={ES.admin.settings.consentText}
                rows={2}
                value={v.consent_text ?? ''}
                onChange={(e) => setField('consent_text', e.target.value)}
              />
              <Textarea
                label={ES.admin.settings.systemPrompt}
                rows={4}
                value={v.system_prompt ?? ''}
                onChange={(e) => setField('system_prompt', e.target.value)}
              />
            </div>
          ) : null}

          {tab === 'webhook' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={ES.admin.settings.webhookUrl}
                  placeholder="http://n8n:5678/webhook/itsi-ticket"
                  value={v.webhook_url ?? ''}
                  onChange={(e) => setField('webhook_url', e.target.value)}
                />
                <Input
                  type="number"
                  label={ES.admin.settings.webhookTimeout}
                  value={v.webhook_timeout_ms ?? ''}
                  onChange={(e) => setField('webhook_timeout_ms', e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={testWebhook.isPending}
                  onClick={handleTestWebhook}
                >
                  {ES.admin.settings.testWebhookButton}
                </Button>
              </div>

              {testResult ? (
                <pre className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3 text-xs overflow-x-auto">
                  {testResult}
                </pre>
              ) : null}
            </div>
          ) : null}

          {tab === 'embed' ? <EmbedSnippetPanel /> : null}

          {tab !== 'embed' ? (
            <div className="pt-2">
              <Button type="submit" variant="primary" disabled={updateSettings.isPending || !form}>
                {ES.admin.settings.saveSettings}
              </Button>
            </div>
          ) : null}
        </form>

        {tab === 'messages' ? (
          <SuggestedQuestionsManager
            questions={suggestedQuestions}
            isBusy={
              createQuestion.isPending || updateQuestion.isPending || deleteQuestion.isPending
            }
            onAdd={(payload) => createQuestion.mutate(payload)}
            onUpdate={(id, payload) => updateQuestion.mutate({ id, payload })}
            onDelete={(id) => deleteQuestion.mutate(id)}
          />
        ) : null}
      </Card>

      <ConfirmDialog
        isOpen={confirmClearSample}
        title={ES.admin.system.clearConfirmTitle}
        message={ES.admin.system.clearConfirmBody}
        danger
        isLoading={clearSampleData.isPending}
        onCancel={() => setConfirmClearSample(false)}
        onConfirm={handleClearSample}
      />

      <Toast message={toastMsg} tone="success" onClose={() => setToastMsg('')} />
    </div>
  );
}
