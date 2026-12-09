import { useCallback, useState } from 'react';
import { CHAT_CONSTANTS } from '../chat.constants.js';

/**
 * Generates an RFC-4122 v4 UUID using Web Crypto when available, with a safe fallback.
 * @returns {string}
 */
function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function createFreshSessionId() {
  const fresh = generateUuid();
  try {
    window.localStorage.setItem(CHAT_CONSTANTS.SESSION_STORAGE_KEY, fresh);
  } catch {
    // Keep in-memory only when storage is blocked (e.g. strict iframe)
  }
  return fresh;
}

/**
 * Manages a per-window anonymous chat `sessionId`.
 * Each page reload or explicit "Nueva conversación" starts a clean conversation
 * so tickets only attach the history of the active chat window.
 */
export function useChatSession() {
  const [sessionId, setSessionId] = useState(() => createFreshSessionId());

  const resetSession = useCallback(() => {
    const fresh = createFreshSessionId();
    setSessionId(fresh);
    return fresh;
  }, []);

  return { sessionId, resetSession };
}
