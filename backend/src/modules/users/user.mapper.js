/**
 * @typedef {Object} UserProfile
 * @property {string} id
 * @property {string} email
 * @property {string} fullName
 * @property {'admin'|'staff'} role
 * @property {boolean} isActive
 * @property {string | null} lastLoginAt
 * @property {string} createdAt
 */

/**
 * Maps a raw database row from `itsi.profiles` joined with `auth.users` to a `UserProfile`.
 * @param {Record<string, unknown>} row
 * @returns {UserProfile}
 */
export function mapProfileRow(row) {
  return {
    id: String(row.id),
    email: row.email ? String(row.email) : '',
    fullName: String(row.full_name),
    role: /** @type {'admin'|'staff'} */ (row.role),
    isActive: Boolean(row.is_active),
    lastLoginAt: row.last_login_at ? new Date(String(row.last_login_at)).toISOString() : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}
