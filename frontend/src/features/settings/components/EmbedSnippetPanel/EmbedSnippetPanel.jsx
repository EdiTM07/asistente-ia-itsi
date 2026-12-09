import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ES } from '../../../../shared/i18n/es.js';
import { ROUTES } from '../../../../config/constants.js';
import { Button } from '../../../../shared/components/ui/Button/index.js';

export function EmbedSnippetPanel() {
  const [copied, setCopied] = useState(false);
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://asistente.itsi.edu.ec';
  const snippet = `<script src="${origin}/widget.js" async></script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
          {ES.admin.settings.embedTitle}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {ES.admin.settings.embedSubtitle}
        </p>
      </div>

      <pre className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:text-sm overflow-x-auto select-all dark:border-slate-800 dark:bg-slate-800/70">
        {snippet}
      </pre>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {ES.admin.settings.embedOptionsNote}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" size="sm" onClick={handleCopy}>
          {copied ? ES.admin.settings.embedCopied : ES.admin.settings.embedCopyButton}
        </Button>
        <Link
          to={ROUTES.EMBED_DEMO}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {ES.admin.settings.embedPreviewLink}
        </Link>
      </div>
    </div>
  );
}
