/**
 * Port contract for identity and authentication operations.
 * Implementations live in `src/infrastructure/` (e.g. Supabase Auth adapter).
 *
 * @typedef {Object} IdentitySignInResult
 * @property {string} accessToken
 * @property {string} refreshToken
 * @property {string} userId
 *
 * @typedef {Object} IdentityRefreshResult
 * @property {string} accessToken
 * @property {string} refreshToken
 * @property {string} userId
 *
 * @typedef {Object} IdentityVerifyResult
 * @property {string} userId
 * @property {string} email
 *
 * @typedef {Object} IdentityProvider
 * @property {(email: string, password: string) => Promise<IdentitySignInResult>} signIn
 * @property {(refreshToken: string) => Promise<IdentityRefreshResult>} refresh
 * @property {(accessToken: string) => Promise<IdentityVerifyResult>} verify
 * @property {(input: { email: string, password: string, fullName: string }) => Promise<{ userId: string }>} createUser
 * @property {(userId: string, input: { password?: string, disabled?: boolean }) => Promise<void>} updateUser
 * @property {(userId: string) => Promise<void>} deleteUser
 * @property {(accessToken: string) => Promise<void>} signOut
 */

export {};
