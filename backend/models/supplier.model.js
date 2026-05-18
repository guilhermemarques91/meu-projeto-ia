const pool = require('../config/database');

const SupplierModel = {
  async findAll({ ativo } = {}) {
    const conditions = [];
    const values = [];
    if (ativo !== undefined) { conditions.push(`ativo = $${values.length + 1}`); values.push(ativo); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(`SELECT * FROM suppliers ${where} ORDER BY nome`, values);
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM suppliers WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async findByCnpj(cnpj) {
    const digits = String(cnpj).replace(/\D/g, '');
    const { rows } = await pool.query(
      `SELECT * FROM suppliers WHERE regexp_replace(cnpj, '[^0-9]', '', 'g') = $1`,
      [digits]
    );
    return rows[0] || null;
  },

  async create({ nome, cnpj, email, telefone, endereco }) {
    const { rows } = await pool.query(
      `INSERT INTO suppliers (nome, cnpj, email, telefone, endereco)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [nome, cnpj || null, email || null, telefone || null, endereco || null]
    );
    return rows[0];
  },

  async update(id, fields) {
    const allowed = ['nome', 'cnpj', 'email', 'telefone', 'endereco', 'ativo'];
    const sets = [];
    const values = [];
    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k)) { sets.push(`${k} = $${values.length + 1}`); values.push(v); }
    }
    if (!sets.length) return this.findById(id);
    sets.push(`atualizado_em = NOW()`);
    values.push(id);
    const { rows } = await pool.query(
      `UPDATE suppliers SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return rows[0] || null;
  },
};

module.exports = SupplierModel;
