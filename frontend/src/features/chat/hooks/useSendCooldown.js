import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAT_CONSTANTS } from '../chat.constants.js';

/**
 * Enforces a short cooldown (default 2s) between consecutive chat submissions.
 * @param {number} [durationMs]
 */
export function useSendCooldown(durationMs = CHAT_CONSTANTS.SEND_COOLDOWN_MS) {
  const [remainingMs, setRemainingMs] = useState(0);
  const timerRef = useRef(null);
  const deadlineRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const triggerCooldown = useCallback(() => {
    clearTimer();
    deadlineRef.current = Date.now() + durationMs;
    setRemainingMs(durationMs);

    timerRef.current = setInterval(() => {
      const left = Math.max(0, deadlineRef.current - Date.now());
      setRemainingMs(left);
      if (left === 0) {
        clearTimer();
      }
    }, 200);
  }, [clearTimer, durationMs]);

  useEffect(() => clearTimer, [clearTimer]);

  return {
    isCoolingDown: remainingMs > 0,
    remainingSec: Math.ceil(remainingMs / 1000),
    triggerCooldown,
  };
}
