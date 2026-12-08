export const ENV = Object.freeze({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  isDev: Boolean(import.meta.env.DEV),
});
