const pool = require('../config/database');

const PurchaseOrderItemModel = {
  async create({ purchaseOrderId, description, quantity, unitPrice, productId }) {
    const { rows } = await pool.query(
      `INSERT INTO purchase_order_items (purchase_order_id, product_id, description, quantity, unit_price)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [purchaseOrderId, productId || null, description, parseFloat(quantity), parseFloat(unitPrice)]
    );
    return rows[0];
  },

  async findByOrder(purchaseOrderId) {
    const { rows } = await pool.query(
      'SELECT * FROM purchase_order_items WHERE purchase_order_id = $1 ORDER BY criado_em',
      [purchaseOrderId]
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM purchase_order_items WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async delete(id) {
    await pool.query('DELETE FROM purchase_order_items WHERE id = $1', [id]);
  },
};

module.exports = PurchaseOrderItemModel;
