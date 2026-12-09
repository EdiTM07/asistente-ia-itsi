import PropTypes from 'prop-types';
import { Bot, Database, Trash2 } from 'lucide-react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

export function SettingsStatusCards({
  aiInfo,
  aiStatus,
  isTestingAi = false,
  onTestAi,
  sampleStatus,
  isLoadingSample = false,
  isClearingSample = false,
  onLoadSample,
  onClearSample,
  demoStatus,
  isGeneratingDemo = false,
  isClearingDemo = false,
  onGenerateDemo,
  onClearDemo,
}) {
  const chatModel = aiInfo?.chatModel || 'gemini-2.5-flash';
  const embedModel = aiInfo?.embedModel || 'gemini-embedding-001';
  const dims = aiInfo?.embeddingDimensions || 768;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title={ES.admin.settings.aiCardTitle}>
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Modelo de chat: <code className="font-mono font-semibold">{chatModel}</code> ·
              Embeddings: <code className="font-mono font-semibold">{embedModel}</code> ({dims}{' '}
              dims)
            </p>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs sm:text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              <p className="font-semibold">{ES.admin.settings.aiDbActiveTitle}</p>
              <p className="mt-1 text-emerald-800 dark:text-emerald-300">
                {ES.admin.settings.aiDbActiveBody}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="primary" disabled={isTestingAi} onClick={onTestAi}>
                <Bot className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isTestingAi ? ES.admin.settings.testingAi : ES.admin.settings.testAiButton}
                </span>
              </Button>
            </div>

            {aiStatus ? (
              <p
                role="status"
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  aiStatus.ok
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-900'
                    : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-900'
                }`}
              >
                {aiStatus.message}
              </p>
            ) : null}
          </div>
        </Card>

        <Card title={ES.admin.settings.sampleCardTitle}>
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {ES.admin.settings.sampleCardBody}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-2">
              <Button
                type="button"
                variant="primary"
                disabled={isLoadingSample || isClearingSample}
                onClick={onLoadSample}
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isLoadingSample ? ES.admin.settings.loadingSample : ES.admin.system.loadSample}
                </span>
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={isLoadingSample || isClearingSample}
                onClick={onClearSample}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{ES.admin.system.clearSample}</span>
              </Button>
            </div>

            {sampleStatus ? (
              <p
                role="status"
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  sampleStatus.ok
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-900'
                    : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-900'
                }`}
              >
                {sampleStatus.message}
              </p>
            ) : null}
          </div>
        </Card>
      </div>

      <Card title={ES.admin.settings.demoReportsCardTitle}>
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {ES.admin.settings.demoReportsCardBody}
          </p>

          <div className="flex flex-col sm:flex-row flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={isGeneratingDemo || isClearingDemo}
              onClick={onGenerateDemo}
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              <span>
                {isGeneratingDemo
                  ? ES.admin.settings.generatingDemo
                  : ES.admin.settings.demoReportsGenerate}
              </span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isGeneratingDemo || isClearingDemo}
              onClick={onClearDemo}
            >
              {ES.admin.settings.demoReportsClear}
            </Button>
          </div>

          {demoStatus ? (
            <p
              role="status"
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                demoStatus.ok
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-900'
                  : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-900'
              }`}
            >
              {demoStatus.message}
            </p>
          ) : null}
        </div>
      </Card>
    </div>
  );
}

SettingsStatusCards.propTypes = {
  aiInfo: PropTypes.object,
  aiStatus: PropTypes.shape({ ok: PropTypes.bool, message: PropTypes.string }),
  isTestingAi: PropTypes.bool,
  onTestAi: PropTypes.func.isRequired,
  sampleStatus: PropTypes.shape({ ok: PropTypes.bool, message: PropTypes.string }),
  isLoadingSample: PropTypes.bool,
  isClearingSample: PropTypes.bool,
  onLoadSample: PropTypes.func.isRequired,
  onClearSample: PropTypes.func.isRequired,
  demoStatus: PropTypes.shape({ ok: PropTypes.bool, message: PropTypes.string }),
  isGeneratingDemo: PropTypes.bool,
  isClearingDemo: PropTypes.bool,
  onGenerateDemo: PropTypes.func.isRequired,
  onClearDemo: PropTypes.func.isRequired,
};
