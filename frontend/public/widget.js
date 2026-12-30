(function initItsiAssistantWidget() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__ITSI_ASSISTANT_WIDGET_LOADED__) return;
  window.__ITSI_ASSISTANT_WIDGET_LOADED__ = true;

  var scriptEl =
    document.currentScript ||
    document.querySelector('script[src*="/widget.js"]') ||
    document.scripts[document.scripts.length - 1];

  var scriptOrigin = window.location.origin;
  try {
    if (scriptEl && scriptEl.src) {
      scriptOrigin = new URL(scriptEl.src, window.location.href).origin;
    }
  } catch {
    scriptOrigin = window.location.origin;
  }

  var position = (scriptEl && scriptEl.getAttribute('data-position')) === 'left' ? 'left' : 'right';
  var accentColor = (scriptEl && scriptEl.getAttribute('data-color')) || '#1d4ed8';
  var openByDefault = (scriptEl && scriptEl.getAttribute('data-open')) === 'true';
  var iconHtml =
    '<img src="' +
    scriptOrigin +
    '/widget-itsia.png" alt="Asistente Virtual ITSI" class="itsi-btn-img" />';

  function mountWidget() {
    var host = document.createElement('div');
    host.id = 'itsi-assistant-widget-host';
    host.style.position = 'fixed';
    host.style.zIndex = '2147483000';
    host.style.bottom = '20px';
    host.style[position] = '20px';
    document.body.appendChild(host);

    var shadow = host.attachShadow({ mode: 'open' });
    var sideCss = position === 'left' ? 'left: 20px; right: auto;' : 'right: 20px; left: auto;';

    shadow.innerHTML =
      '<style>' +
      ':host { all: initial; font-family: system-ui, -apple-system, sans-serif; }' +
      '.itsi-btn { width: 60px; height: 60px; padding: 0; overflow: hidden; border-radius: 9999px; border: none; cursor: pointer; background: ' +
      accentColor +
      '; color: #fff; font-size: 24px; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 10px 25px rgba(15,23,42,0.28); transition: transform 0.15s ease; }' +
      '.itsi-btn:hover { transform: scale(1.05); }' +
      '.itsi-btn:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }' +
      '.itsi-btn-img { width: 100%; height: 100%; object-fit: cover; display: block; }' +
      '.itsi-panel { position: fixed; bottom: 88px; ' +
      sideCss +
      ' width: 390px; max-width: calc(100vw - 32px); height: 600px; max-height: calc(100vh - 110px); border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(15,23,42,0.32); background: #fff; display: none; border: 1px solid rgba(148,163,184,0.35); }' +
      '.itsi-panel.open { display: block; }' +
      '.itsi-iframe { width: 100%; height: 100%; border: 0; display: block; }' +
      '@media (max-width: 480px) { .itsi-panel { inset: 0; width: 100vw; max-width: 100vw; height: 100dvh; max-height: 100dvh; border-radius: 0; bottom: 0; left: 0; right: 0; } }' +
      '</style>' +
      '<div class="itsi-panel" role="dialog" aria-label="Asistente Virtual ITSI"></div>' +
      '<button type="button" class="itsi-btn" aria-label="Abrir asistente virtual ITSI" aria-expanded="false">' +
      iconHtml +
      '</button>';

    var panel = shadow.querySelector('.itsi-panel');
    var button = shadow.querySelector('.itsi-btn');
    var iframeCreated = false;
    var isOpen = false;

    function setOpen(nextOpen) {
      isOpen = Boolean(nextOpen);
      if (isOpen && !iframeCreated) {
        var iframe = document.createElement('iframe');
        iframe.className = 'itsi-iframe';
        iframe.src = scriptOrigin + '/embed';
        iframe.title = 'Asistente Virtual ITSI';
        iframe.setAttribute('allow', 'microphone');
        panel.appendChild(iframe);
        iframeCreated = true;
      }
      panel.classList.toggle('open', isOpen);
      button.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      button.setAttribute(
        'aria-label',
        isOpen ? 'Cerrar asistente virtual ITSI' : 'Abrir asistente virtual ITSI',
      );
      button.innerHTML = isOpen ? '✕' : iconHtml;
    }

    button.addEventListener('click', function onToggle() {
      setOpen(!isOpen);
    });

    window.addEventListener('message', function onMessage(event) {
      if (event && event.data && event.data.type === 'itsi-assistant-close') {
        setOpen(false);
      }
    });

    if (openByDefault) {
      setOpen(true);
    }
  }

  fetch(scriptOrigin + '/api/v1/health', { method: 'GET', mode: 'cors' })
    .then(function onHealth(res) {
      if (res && res.ok) {
        mountWidget();
      }
    })
    .catch(function onHealthError() {
      // Do not render bubble if assistant health check fails
    });
})();
