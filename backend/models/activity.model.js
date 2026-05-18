const pool = require('../config/database');

const ActivityModel = {
  async findAll({ customer_id, opportunity_id, status, responsavel_id } = {}) {
    const conditions = [];
    const values = [];
    if (customer_id)    { conditions.push(`a.customer_id = $${values.length + 1}`); values.push(customer_id); }
    if (opportunity_id) { conditions.push(`a.opportunity_id = $${values.length + 1}`); values.push(opportunity_id); }
    if (status)         { conditions.push(`a.status = $${values.length + 1}`); values.push(status); }
    if (responsavel_id) { conditions.push(`a.responsavel_id = $${values.length + 1}`); values.push(responsavel_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT a.*, c.nome AS customer_nome, o.titulo AS opp_titulo, u.nome AS responsavel_nome
       FROM activities a
       LEFT JOIN customers c ON c.id = a.customer_id
       LEFT JOIN opportunities o ON o.id = a.opportunity_id
       LEFT JOIN users u ON u.id = a.responsavel_id
       ${where}
       ORDER BY COALESCE(a.data_agendada, a.criado_em) DESC`,
      values
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT a.*, c.nome AS customer_nome, o.titulo AS opp_titulo, u.nome AS responsavel_nome
       FROM activities a
       LEFT JOIN customers c ON c.id = a.customer_id
       LEFT JOIN opportunities o ON o.id = a.opportunity_id
       LEFT JOIN users u ON u.id = a.responsavel_id
       WHERE a.id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async create({ customer_id, opportunity_id, tipo, titulo, descricao, data_agendada, status, responsavel_id }) {
    const { rows } = await pool.query(
      `INSERT INTO activities (customer_id, opportunity_id, tipo, titulo, descricao, data_agendada, status, responsavel_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [customer_id || null, opportunity_id || null, tipo, titulo, descricao || null, data_agendada || null, status || 'pendente', responsavel_id]
    );
    return rows[0];
  },

  async update(id, fields) {
    const allowed = ['titulo', 'descricao', 'tipo', 'data_agendada', 'data_conclusao', 'status', 'responsavel_id', 'customer_id', 'opportunity_id'];
    const sets = [];
    const values = [];
    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k)) { sets.push(`${k} = $${values.length + 1}`); values.push(v); }
    }
    if (!sets.length) return this.findById(id);
    values.push(id);
    const { rows } = await pool.query(
      `UPDATE activities SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rowCount } = await pool.query('DELETE FROM activities WHERE id = $1', [id]);
    return rowCount > 0;
  },
};

module.exports = ActivityModel;
