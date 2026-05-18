const pool = require('../config/database');

const PurchaseReceiptModel = {
  async create({ purchaseOrderId, receiptNumber, notes, receivedBy, totalReceivedAmount }) {
    const { rows } = await pool.query(
      `INSERT INTO purchase_receipts
         (purchase_order_id, receipt_number, notes, received_by, total_received_amount)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [purchaseOrderId, receiptNumber, notes || null, receivedBy || null, totalReceivedAmount || 0]
    );
    return rows[0];
  },

  async findAll() {
    const { rows } = await pool.query(
      `SELECT r.*, po.po_number, po.total_amount
       FROM purchase_receipts r
       LEFT JOIN purchase_orders po ON po.id = r.purchase_order_id
       ORDER BY r.criado_em DESC`
    );
    return rows;
  },

  async findByOrder(purchaseOrderId) {
    const { rows } = await pool.query(
      'SELECT * FROM purchase_receipts WHERE purchase_order_id = $1 ORDER BY criado_em DESC',
      [purchaseOrderId]
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM purchase_receipts WHERE id = $1', [id]);
    return rows[0] || null;
  },
};

module.exports = PurchaseReceiptModel;
