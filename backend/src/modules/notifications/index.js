import { createNotificationService } from './notification.service.js';

/**
 * Public factory for the `notifications` module.
 * @param {Parameters<typeof createNotificationService>[0]} deps
 */
export function createNotificationsModule(deps) {
  const service = createNotificationService(deps);
  return { service };
}
