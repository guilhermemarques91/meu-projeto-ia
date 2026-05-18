const pool = require('../config/database');

const UserModel = {
  async findByEmail(email) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND ativo = true',
      [email]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await pool.query(
      'SELECT id, nome, email, perfil, ativo, criado_em FROM users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  },

  async create({ nome, email, senha_hash, perfil = 'operador' }) {
    const { rows } = await pool.query(
      `INSERT INTO users (nome, email, senha_hash, perfil)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nome, email, perfil, criado_em`,
      [nome, email, senha_hash, perfil]
    );
    return rows[0];
  },

  async updateLastLogin(id) {
    await pool.query('UPDATE users SET ultimo_login = NOW() WHERE id = $1', [id]);
  },
};

module.exports = UserModel;
