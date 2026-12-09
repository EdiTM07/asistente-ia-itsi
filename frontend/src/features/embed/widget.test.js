import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const widgetSource = fs.readFileSync(
  path.resolve(import.meta.dirname, '../../../public/widget.js'),
  'utf8',
);

describe('public/widget.js', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    document.body.innerHTML = '';
    window.__ITSI_ASSISTANT_WIDGET_LOADED__ = false;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    document.body.innerHTML = '';
    window.__ITSI_ASSISTANT_WIDGET_LOADED__ = false;
  });

  it('does not render the bubble when /api/v1/health fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline'));
    window.eval(widgetSource);
    await new Promise((r) => setTimeout(r, 10));
    expect(document.getElementById('itsi-assistant-widget-host')).toBeNull();
  });

  it('mounts Shadow DOM bubble on healthy backend and lazily creates iframe with microphone permission', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    window.eval(widgetSource);
    await new Promise((r) => setTimeout(r, 10));

    const host = document.getElementById('itsi-assistant-widget-host');
    expect(host).not.toBeNull();
    const shadow = host.shadowRoot;
    expect(shadow).not.toBeNull();

    // Iframe is NOT created before opening
    expect(shadow.querySelector('iframe')).toBeNull();

    const btn = shadow.querySelector('.itsi-btn');
    btn.click();

    const iframe = shadow.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute('allow')).toBe('microphone');
    expect(iframe.src).toContain('/embed');

    // Close via postMessage
    window.dispatchEvent(new MessageEvent('message', { data: { type: 'itsi-assistant-close' } }));
    expect(shadow.querySelector('.itsi-panel').classList.contains('open')).toBe(false);
  });
});
