const pool = require('../config/database');

const ContactModel = {
  async findByCustomer(customerId) {
    const { rows } = await pool.query(
      'SELECT * FROM contacts WHERE customer_id = $1 ORDER BY principal DESC, nome',
      [customerId]
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM contacts WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async create({ customer_id, nome, email, telefone, cargo, principal }) {
    if (principal) {
      await pool.query('UPDATE contacts SET principal = false WHERE customer_id = $1', [customer_id]);
    }
    const { rows } = await pool.query(
      `INSERT INTO contacts (customer_id, nome, email, telefone, cargo, principal)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [customer_id, nome, email || null, telefone || null, cargo || null, principal || false]
    );
    return rows[0];
  },

  async update(id, fields) {
    const allowed = ['nome', 'email', 'telefone', 'cargo', 'principal'];
    const sets = [];
    const values = [];

    if (fields.principal) {
      const { rows } = await pool.query('SELECT customer_id FROM contacts WHERE id = $1', [id]);
      if (rows[0]) await pool.query('UPDATE contacts SET principal = false WHERE customer_id = $1', [rows[0].customer_id]);
    }

    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k)) { sets.push(`${k} = $${values.length + 1}`); values.push(v); }
    }
    if (!sets.length) return this.findById(id);
    values.push(id);
    const { rows } = await pool.query(
      `UPDATE contacts SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rowCount } = await pool.query('DELETE FROM contacts WHERE id = $1', [id]);
    return rowCount > 0;
  },
};

module.exports = ContactModel;
