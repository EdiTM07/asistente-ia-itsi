# Guía de incrustación del Asistente Virtual ITSI

Esta guía explica cómo integrar la burbuja flotante del Asistente Virtual ITSI en el portal web oficial del instituto o en cualquier sitio autorizado.

## 1. Pegar la etiqueta de script

El administrador del sitio oficial solo debe pegar la siguiente línea justo antes de la etiqueta de cierre `</body>`:

```html
<script src="https://DOMINIO-DEL-ASISTENTE/widget.js" async></script>
```

### Atributos opcionales

| Atributo        | Valores           | Por defecto | Descripción                                  |
| --------------- | ----------------- | ----------- | -------------------------------------------- |
| `data-position` | `right` \| `left` | `right`     | Esquina inferior donde se dibuja la burbuja. |
| `data-color`    | Color CSS / hex   | `#1d4ed8`   | Color principal de la burbuja flotante.      |
| `data-open`     | `true` \| `false` | `false`     | Abre el panel automáticamente al cargar.     |

Ejemplo personalizado:

```html
<script
  src="https://asistente.itsi.edu.ec/widget.js"
  data-position="right"
  data-color="#1e3a8a"
  async
></script>
```

## 2. Seguridad y orígenes autorizados

1. **En el servidor del Asistente ITSI**:
   - Configura la variable `ALLOWED_EMBED_ORIGINS` en `.env` con el origen exacto del sitio institucional (ejemplo: `https://www.itsi.edu.ec`).
   - En Nginx (`docker/nginx/default.conf`), la ruta `/embed` envía `Content-Security-Policy: frame-ancestors 'self' https://www.itsi.edu.ec` y `Permissions-Policy: microphone=(self)`.
   - Todas las demás rutas —incluido `/admin`— envían `frame-ancestors 'none'` y `X-Frame-Options: DENY`, impidiendo que el panel administrativo se cargue dentro de un `iframe`.
2. **En el sitio oficial del ITSI** (si usa cabecera CSP):
   - Autoriza `script-src` y `frame-src` hacia `https://DOMINIO-DEL-ASISTENTE`.
   - Para permitir dictado por voz dentro del `iframe` en Chrome, no bloquees `microphone` en `Permissions-Policy`.

## 3. Comportamiento en caso de caída o móvil

- Antes de dibujar la burbuja, `widget.js` consulta `GET /api/v1/health`. Si el servicio no responde `200`, la burbuja no se renderiza para no afectar el sitio oficial.
- El `iframe` (`/embed`) se crea de forma diferida solo la primera vez que el usuario abre la burbuja.
- En pantallas menores a `480 px` (celulares), el panel ocupa el 100 % de la pantalla y cuenta con botón de cierre (`✕`) que envía `postMessage({ type: 'itsi-assistant-close' }, '*')`.
- La sesión anónima (`sessionId`) se almacena en `localStorage` con respaldo automático en memoria si el navegador restringe almacenamiento en iframes.

## 4. Prueba local

Puedes probar el comportamiento completo en `/embed-demo` o copiar el código desde `/admin/configuracion` → pestaña **Incrustar en otro sitio**.
