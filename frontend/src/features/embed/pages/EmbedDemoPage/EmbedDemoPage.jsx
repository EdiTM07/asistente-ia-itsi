import { useEffect } from 'react';
import { ES } from '../../../../shared/i18n/es.js';
import { Card } from '../../../../shared/components/ui/Card/index.js';
import { Badge } from '../../../../shared/components/ui/Badge/index.js';

export function EmbedDemoPage() {
  useEffect(() => {
    window.__ITSI_ASSISTANT_WIDGET_LOADED__ = false;
    const script = document.createElement('script');
    script.src = '/widget.js';
    script.async = true;
    script.setAttribute('data-position', 'right');
    document.body.appendChild(script);

    return () => {
      script.remove();
      const host = document.getElementById('itsi-assistant-widget-host');
      if (host) host.remove();
      window.__ITSI_ASSISTANT_WIDGET_LOADED__ = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="info">{ES.embedDemo.badge}</Badge>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ES.embedDemo.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{ES.embedDemo.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card title={ES.embedDemo.cardOneTitle}>
          <p className="text-sm text-slate-600 dark:text-slate-300">{ES.embedDemo.cardOneBody}</p>
        </Card>
        <Card title={ES.embedDemo.cardTwoTitle}>
          <p className="text-sm text-slate-600 dark:text-slate-300">{ES.embedDemo.cardTwoBody}</p>
        </Card>
      </div>

      <Card>
        <p className="text-sm text-itsi-800 dark:text-itsi-300 font-medium">{ES.embedDemo.hint}</p>
      </Card>
    </div>
  );
}
