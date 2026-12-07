import { API_PREFIX } from '../../config/constants.js';

const ACCESS_MAX_AGE_MS = 60 * 60 * 1000; // 1 hour
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Sets httpOnly, SameSite=Strict session cookies for access and refresh tokens.
 * @param {import('express').Response} res
 * @param {{ accessToken: string, refreshToken: string }} tokens
 * @param {{ accessCookieName: string, refreshCookieName: string, cookieSecure: boolean }} env
 */
export function setAuthCookies(res, { accessToken, refreshToken }, env) {
  const baseOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.cookieSecure,
    path: API_PREFIX,
  };

  res.cookie(env.accessCookieName, accessToken, {
    ...baseOptions,
    maxAge: ACCESS_MAX_AGE_MS,
  });

  res.cookie(env.refreshCookieName, refreshToken, {
    ...baseOptions,
    maxAge: REFRESH_MAX_AGE_MS,
  });
}

/**
 * Clears both session cookies.
 * @param {import('express').Response} res
 * @param {{ accessCookieName: string, refreshCookieName: string, cookieSecure: boolean }} env
 */
export function clearAuthCookies(res, env) {
  const baseOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.cookieSecure,
    path: API_PREFIX,
  };

  res.clearCookie(env.accessCookieName, baseOptions);
  res.clearCookie(env.refreshCookieName, baseOptions);
}
