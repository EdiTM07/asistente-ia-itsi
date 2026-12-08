import { useCallback, useState } from 'react';
import { CHAT_CONSTANTS } from '../chat.constants.js';

/**
 * Generates a RFC-4122 v4 UUID using Web Crypto when available, with a safe fallback.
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

function readStoredSessionId() {
  try {
    const stored = window.localStorage.getItem(CHAT_CONSTANTS.SESSION_STORAGE_KEY);
    if (stored && /^[0-9a-f-]{36}$/i.test(stored)) {
      return stored;
    }
  } catch {
    // Fallback to in-memory UUID when storage is blocked (e.g. strict iframe)
  }
  const fresh = generateUuid();
  try {
    window.localStorage.setItem(CHAT_CONSTANTS.SESSION_STORAGE_KEY, fresh);
  } catch {
    // Keep in-memory only
  }
  return fresh;
}

/**
 * Manages the anonymous chat `sessionId` (localStorage with safe in-memory fallback).
 */
export function useChatSession() {
  const [sessionId, setSessionId] = useState(() => readStoredSessionId());

  const resetSession = useCallback(() => {
    const fresh = generateUuid();
    try {
      window.localStorage.setItem(CHAT_CONSTANTS.SESSION_STORAGE_KEY, fresh);
    } catch {
      // Keep in-memory only
    }
    setSessionId(fresh);
    return fresh;
  }, []);

  return { sessionId, resetSession };
}
