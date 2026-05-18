const pool = require('../config/database');

const OpportunityModel = {
  async findAll({ status, customer_id, responsavel_id } = {}) {
    const conditions = [];
    const values = [];
    if (status)          { conditions.push(`o.status = $${values.length + 1}`); values.push(status); }
    if (customer_id)     { conditions.push(`o.customer_id = $${values.length + 1}`); values.push(customer_id); }
    if (responsavel_id)  { conditions.push(`o.responsavel_id = $${values.length + 1}`); values.push(responsavel_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT o.*, c.nome AS customer_nome, u.nome AS responsavel_nome
       FROM opportunities o
       LEFT JOIN customers c ON c.id = o.customer_id
       LEFT JOIN users u ON u.id = o.responsavel_id
       ${where}
       ORDER BY o.criado_em DESC`,
      values
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT o.*, c.nome AS customer_nome, u.nome AS responsavel_nome
       FROM opportunities o
       LEFT JOIN customers c ON c.id = o.customer_id
       LEFT JOIN users u ON u.id = o.responsavel_id
       WHERE o.id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async nextNumero() {
    const { rows } = await pool.query("SELECT COUNT(*)+1 AS n FROM opportunities");
    return `OPP-${String(rows[0].n).padStart(5, '0')}`;
  },

  async create({ customer_id, titulo, descricao, valor, probabilidade, status, data_prevista, responsavel_id, criado_por }) {
    const numero = await this.nextNumero();
    const { rows } = await pool.query(
      `INSERT INTO opportunities (numero, customer_id, titulo, descricao, valor, probabilidade, status, data_prevista, responsavel_id, criado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [numero, customer_id, titulo, descricao || null, valor, probabilidade ?? 50, status || 'prospeccao', data_prevista || null, responsavel_id || null, criado_por || null]
    );
    return rows[0];
  },

  async update(id, fields) {
    const allowed = ['titulo', 'descricao', 'valor', 'probabilidade', 'status', 'data_prevista', 'responsavel_id', 'customer_id'];
    const sets = [];
    const values = [];
    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k)) { sets.push(`${k} = $${values.length + 1}`); values.push(v); }
    }
    if (!sets.length) return this.findById(id);
    sets.push(`atualizado_em = NOW()`);
    values.push(id);
    const { rows } = await pool.query(
      `UPDATE opportunities SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return rows[0] || null;
  },
};

module.exports = OpportunityModel;
