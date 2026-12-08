# Guía de Operación y Notificaciones (n8n) — Asistente Virtual ITSI

Esta guía documenta la configuración y operación de los flujos de **n8n** para notificaciones de tickets y mantenimiento de actividad del proyecto de Supabase.

---

## 1. Acceso inicial a n8n

1. Con el stack arriba (`make up`), abre `http://localhost:5678` en el navegador.
2. Crea la cuenta local de propietario de n8n (estas credenciales viven en el volumen Docker `n8ndata`, nunca en el repositorio).

---

## 2. Importar los flujos del repositorio

En n8n, ve a **Workflows → Add workflow → menú (⋮) → Import from File**:

1. **`docker/n8n/workflows/itsi-ticket-notification.json`**:
   - Recibe `POST /webhook/itsi-ticket` desde el backend (`http://n8n:5678/webhook/itsi-ticket`).
   - Asigna `correo_destino` según `suggested_area` (`Secretaría`, `Financiero`, `Otro`).
   - Envía el correo electrónico mediante SMTP.
2. **`docker/n8n/workflows/itsi-keepalive.json`**:
   - Ejecuta cada lunes a las 08:00 (`America/Guayaquil`) una petición `GET http://backend:3000/api/v1/health` (que ejecuta `SELECT 1` en Supabase).
   - Ayuda a evitar la pausa automática por 1 semana de inactividad del plan gratuito de Supabase (siempre que el stack esté encendido de forma continua; antes de una demostración verifica igualmente el estado en el panel de Supabase).

---

## 3. Configurar credenciales en n8n (sin guardarlas en Git)

### 3.1 Header Auth (`X-API-KEY`) para el Webhook

1. En el nodo **Webhook Ticket ITSI**, selecciona **Authentication → Header Auth**.
2. Crea una credencial nueva:
   - **Name**: `X-API-KEY`
   - **Value**: el mismo secreto configurado en `N8N_WEBHOOK_SECRET` en el `.env` del backend.

### 3.2 Credenciales SMTP institucionales

1. En el nodo **Enviar correo SMTP**, crea una credencial SMTP con el servidor, puerto, usuario y contraseña de aplicación del correo institucional.
2. Ajusta los correos reales de destino (`secretaria@...`, `financiero@...`, `atencion@...`) en el nodo **Asignar correo destino**.

---

## 4. Activar y probar las notificaciones

1. Activa el interruptor **Active** en ambos flujos (en producción el backend debe apuntar a la **Production URL**: `http://n8n:5678/webhook/itsi-ticket`).
2. Configura `N8N_WEBHOOK_URL=http://n8n:5678/webhook/itsi-ticket` y `N8N_WEBHOOK_SECRET=<secreto>` en `.env` (o actualiza `webhook_url` en `PUT /api/v1/admin/settings`).
3. Prueba la conexión con `POST /api/v1/admin/settings/test-webhook` (o el botón **"Enviar notificación de prueba"** en el panel de administración).
4. En n8n, revisa la pestaña **Executions** para inspeccionar el historial, payloads recibidos y errores de SMTP.

---

## 5. Resiliencia cuando n8n no está disponible

- El envío de notificación se ejecuta **fuera de la transacción** de creación del ticket: si n8n está caído o agota el timeout (8 s), el ticket **se conserva** en `itsi.tickets` con `notified = false`, incrementa `notify_attempts` y registra el error en `notify_last_error`.
- El backend realiza hasta **3 reintentos automáticos** con espera creciente.
- El personal puede reenviar manualmente cualquier ticket fallido mediante `POST /api/v1/admin/tickets/:id/notify`.
