const pool = require('../config/database');

const VALID_TRANSITIONS = {
  draft:     ['sent', 'cancelled'],
  sent:      ['confirmed', 'cancelled'],
  confirmed: ['partial', 'received', 'cancelled'],
  partial:   ['partial', 'received', 'cancelled'],
  received:  [],
  cancelled: [],
};

function canTransitionTo(currentStatus, newStatus) {
  return VALID_TRANSITIONS[currentStatus]?.includes(newStatus) || false;
}

const PurchaseOrderModel = {
  canTransitionTo,

  async findAll({ status, supplierId } = {}) {
    const conditions = [];
    const values = [];
    if (status)     { conditions.push(`po.status = $${values.length + 1}`);      values.push(status); }
    if (supplierId) { conditions.push(`po.supplier_id = $${values.length + 1}`); values.push(supplierId); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT po.*, s.nome AS supplier_nome, s.cnpj AS supplier_cnpj
       FROM purchase_orders po
       LEFT JOIN suppliers s ON s.id = po.supplier_id
       ${where}
       ORDER BY po.criado_em DESC`,
      values
    );
    return rows;
  },

  async findById(id) {
    const { rows: pos } = await pool.query(
      `SELECT po.*, s.nome AS supplier_nome, s.cnpj AS supplier_cnpj, s.email AS supplier_email
       FROM purchase_orders po
       LEFT JOIN suppliers s ON s.id = po.supplier_id
       WHERE po.id = $1`,
      [id]
    );
    if (!pos[0]) return null;
    const { rows: items } = await pool.query(
      'SELECT * FROM purchase_order_items WHERE purchase_order_id = $1 ORDER BY criado_em',
      [id]
    );
    return { ...pos[0], items };
  },

  async create({ supplierId, poNumber, paymentTerms, notes, orderMethod, createdBy }) {
    const { rows } = await pool.query(
      `INSERT INTO purchase_orders (supplier_id, po_number, payment_terms, notes, order_method, created_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [supplierId, poNumber, paymentTerms || null, notes || null, orderMethod || null, createdBy || null]
    );
    return rows[0];
  },

  async updateTotals(id, { subtotal, tax, shippingCost, totalAmount }) {
    const { rows } = await pool.query(
      `UPDATE purchase_orders
       SET subtotal=$1, tax=$2, shipping_cost=$3, total_amount=$4, atualizado_em=NOW()
       WHERE id=$5 RETURNING *`,
      [subtotal, tax, shippingCost, totalAmount, id]
    );
    return rows[0];
  },

  async transition(id, newStatus) {
    const tsField = {
      sent:      'sent_at',
      confirmed: 'confirmed_at',
      received:  'received_at',
      cancelled: 'cancelled_at',
    }[newStatus];
    const extra = tsField ? `, ${tsField} = NOW()` : '';
    const { rows } = await pool.query(
      `UPDATE purchase_orders SET status=$1${extra}, atualizado_em=NOW() WHERE id=$2 RETURNING *`,
      [newStatus, id]
    );
    return rows[0];
  },

  async update(id, fields) {
    const allowed = ['payment_terms', 'notes', 'shipping_cost', 'order_method'];
    const sets = [];
    const values = [];
    for (const [k, v] of Object.entries(fields)) {
      if (allowed.includes(k)) { sets.push(`${k} = $${values.length + 1}`); values.push(v); }
    }
    if (!sets.length) return this.findById(id);
    sets.push('atualizado_em = NOW()');
    values.push(id);
    const { rows } = await pool.query(
      `UPDATE purchase_orders SET ${sets.join(', ')} WHERE id=$${values.length} RETURNING *`,
      values
    );
    return rows[0];
  },
};

module.exports = PurchaseOrderModel;
