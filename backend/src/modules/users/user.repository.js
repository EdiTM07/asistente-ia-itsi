import { mapProfileRow } from './user.mapper.js';

/**
 * Creates the users repository (parameterized SQL on `itsi.profiles` joined with `auth.users`).
 * @param {{ db: import('pg').Pool }} deps
 */
export function createUserRepository({ db }) {
  return {
    /**
     * Lists all user profiles ordered by creation date descending.
     * @returns {Promise<import('./user.mapper.js').UserProfile[]>}
     */
    async findAll() {
      const result = await db.query(
        `SELECT p.id, u.email, p.full_name, p.role, p.is_active, p.last_login_at, p.created_at
         FROM itsi.profiles p
         LEFT JOIN auth.users u ON u.id = p.id
         ORDER BY p.created_at DESC`,
      );
      return result.rows.map(mapProfileRow);
    },

    /**
     * Finds a single profile by its UUID.
     * @param {string} id
     * @returns {Promise<import('./user.mapper.js').UserProfile | null>}
     */
    async findById(id) {
      const result = await db.query(
        `SELECT p.id, u.email, p.full_name, p.role, p.is_active, p.last_login_at, p.created_at
         FROM itsi.profiles p
         LEFT JOIN auth.users u ON u.id = p.id
         WHERE p.id = $1`,
        [id],
      );
      return result.rowCount > 0 ? mapProfileRow(result.rows[0]) : null;
    },

    /**
     * Inserts a new profile row.
     * @param {{ id: string, fullName: string, role: 'admin'|'staff', isActive?: boolean }} input
     * @returns {Promise<import('./user.mapper.js').UserProfile>}
     */
    async create({ id, fullName, role, isActive = true }) {
      await db.query(
        `INSERT INTO itsi.profiles (id, full_name, role, is_active)
         VALUES ($1, $2, $3, $4)`,
        [id, fullName, role, isActive],
      );
      return this.findById(id);
    },

    /**
     * Updates editable profile fields (`full_name`, `role`, `is_active`).
     * @param {string} id
     * @param {{ fullName?: string, role?: 'admin'|'staff', isActive?: boolean }} fields
     * @returns {Promise<import('./user.mapper.js').UserProfile | null>}
     */
    async update(id, fields) {
      const sets = [];
      const values = [];

      if (fields.fullName !== undefined) {
        values.push(fields.fullName);
        sets.push(`full_name = $${values.length}`);
      }
      if (fields.role !== undefined) {
        values.push(fields.role);
        sets.push(`role = $${values.length}`);
      }
      if (fields.isActive !== undefined) {
        values.push(fields.isActive);
        sets.push(`is_active = $${values.length}`);
      }

      if (sets.length === 0) {
        return this.findById(id);
      }

      values.push(id);
      const result = await db.query(
        `UPDATE itsi.profiles
         SET ${sets.join(', ')}
         WHERE id = $${values.length}
         RETURNING id`,
        values,
      );

      if (result.rowCount === 0) {
        return null;
      }
      return this.findById(id);
    },

    /**
     * Updates `last_login_at` timestamp to current UTC time.
     * @param {string} id
     * @returns {Promise<void>}
     */
    async touchLastLogin(id) {
      await db.query(`UPDATE itsi.profiles SET last_login_at = now() WHERE id = $1`, [id]);
    },
  };
}
