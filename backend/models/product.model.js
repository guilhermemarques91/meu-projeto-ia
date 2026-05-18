const pool = require('../config/database');

const ProductModel = {
  async findAll({ ativo, supplierId } = {}) {
    const conds = [];
    const vals = [];
    if (ativo !== undefined) { conds.push(`p.ativo = $${vals.length + 1}`);        vals.push(ativo); }
    if (supplierId)          { conds.push(`p.supplier_id = $${vals.length + 1}`);  vals.push(supplierId); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT p.*, s.nome AS supplier_nome
       FROM products p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       ${where}
       ORDER BY p.name`,
      vals
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT p.*, s.nome AS supplier_nome
       FROM products p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       WHERE p.id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByCode(code) {
    const { rows } = await pool.query('SELECT * FROM products WHERE code = $1', [code]);
    return rows[0] || null;
  },

  async findByEan(ean) {
    if (!ean || ean === 'SEM GTIN' || ean === '0') return null;
    const { rows } = await pool.query('SELECT * FROM products WHERE ean = $1', [ean]);
    return rows[0] || null;
  },

  async create({ code, ean, ncm, name, unit, unitPrice, supplierId }) {
    const { rows } = await pool.query(
      `INSERT INTO products (code, ean, ncm, name, unit, unit_price, supplier_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [code || null, ean || null, ncm || null, name, unit || 'UN',
       parseFloat(unitPrice) || 0, supplierId || null]
    );
    return rows[0];
  },

  async update(id, fields) {
    const allowed = ['code','ean','ncm','name','unit','unit_price','supplier_id','ativo'];
    const sets = [];
    const vals = [];
    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k)) { sets.push(`${k} = $${vals.length + 1}`); vals.push(v); }
    }
    if (!sets.length) return this.findById(id);
    sets.push('atualizado_em = NOW()');
    vals.push(id);
    const { rows } = await pool.query(
      `UPDATE products SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING *`,
      vals
    );
    return rows[0] || null;
  },
};

module.exports = ProductModel;
