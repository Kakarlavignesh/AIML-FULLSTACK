const db = require('../config/db');
const bcrypt = require('bcryptjs');

class User {
  static async findById(id) {
    const result = await db.query('SELECT * FROM users WHERE id = $1', [id]);
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      googleId: row.google_id,
      email: row.email,
      password: row.password,
      displayName: row.display_name,
      firstName: row.first_name,
      lastName: row.last_name,
      image: row.image,
      createdAt: row.created_at
    };
  }

  static async findOne(params) {
    const keys = Object.keys(params);
    if (keys.length === 0) return null;
    
    let key = keys[0];
    let value = params[key];
    
    // Map camelCase to snake_case for column names
    if (key === 'googleId') key = 'google_id';
    
    const result = await db.query(`SELECT * FROM users WHERE ${key} = $1`, [value]);
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      googleId: row.google_id,
      email: row.email,
      password: row.password,
      displayName: row.display_name,
      firstName: row.first_name,
      lastName: row.last_name,
      image: row.image,
      createdAt: row.created_at
    };
  }

  static async create(userData) {
    let passwordHash = null;
    if (userData.password) {
      passwordHash = await bcrypt.hash(userData.password, 10);
    }
    
    const result = await db.query(
      `INSERT INTO users (google_id, email, password, display_name, first_name, last_name, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        userData.googleId || null,
        userData.email || null,
        passwordHash,
        userData.displayName || (userData.firstName + ' ' + userData.lastName),
        userData.firstName || null,
        userData.lastName || null,
        userData.image || 'https://ui-avatars.com/api/?name=User&background=random'
      ]
    );
    return result.rows[0];
  }

  static async isValidPassword(userRecord, password) {
    if (!userRecord.password) return false;
    return await bcrypt.compare(password, userRecord.password);
  }
}

module.exports = User;
