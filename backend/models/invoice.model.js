const pool = require('../config/database');

const InvoiceModel = {
  async findAll({ status, supplierId } = {}) {
    const conds = [];
    const vals = [];
    if (status)     { conds.push(`i.status = $${vals.length + 1}`);      vals.push(status); }
    if (supplierId) { conds.push(`i.supplier_id = $${vals.length + 1}`); vals.push(supplierId); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT i.*, s.nome AS supplier_nome, s.cnpj AS supplier_cnpj
       FROM invoices i
       LEFT JOIN suppliers s ON s.id = i.supplier_id
       ${where}
       ORDER BY i.data_emissao DESC`,
      vals
    );
    return rows;
  },

  async findById(id) {
    const { rows: invs } = await pool.query(
      `SELECT i.*, s.nome AS supplier_nome, s.cnpj AS supplier_cnpj, s.email AS supplier_email
       FROM invoices i
       LEFT JOIN suppliers s ON s.id = i.supplier_id
       WHERE i.id = $1`,
      [id]
    );
    if (!invs[0]) return null;
    const { rows: items } = await pool.query(
      `SELECT ii.*, p.name AS product_name
       FROM invoice_items ii
       LEFT JOIN products p ON p.id = ii.product_id
       WHERE ii.invoice_id = $1
       ORDER BY ii.criado_em`,
      [id]
    );
    return { ...invs[0], items };
  },

  async findByChave(chaveAcesso) {
    const { rows } = await pool.query('SELECT * FROM invoices WHERE chave_acesso = $1', [chaveAcesso]);
    return rows[0] || null;
  },

  async create(data) {
    const { rows } = await pool.query(
      `INSERT INTO invoices
         (numero_nf, serie, chave_acesso, supplier_id, data_emissao,
          valor_produtos, valor_frete, valor_desconto, valor_ipi,
          valor_icms, valor_pis, valor_cofins, valor_total,
          natureza_operacao, xml_content, purchase_order_id, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       RETURNING *`,
      [
        data.numeroNf, data.serie || null, data.chaveAcesso || null,
        data.supplierId, data.dataEmissao,
        data.valorProdutos || 0, data.valorFrete || 0,
        data.valorDesconto || 0, data.valorIpi || 0,
        data.valorIcms || 0, data.valorPis || 0,
        data.valorCofins || 0, data.valorTotal || 0,
        data.naturezaOperacao || null, data.xmlContent || null,
        data.purchaseOrderId || null, data.createdBy || null,
      ]
    );
    return rows[0];
  },

  async createItem(data) {
    const { rows } = await pool.query(
      `INSERT INTO invoice_items
         (invoice_id, product_id, code_supplier, ean, ncm, description,
          unit, quantity, unit_price, total, cfop)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        data.invoiceId, data.productId || null,
        data.codeSupplier || null, data.ean || null,
        data.ncm || null, data.description,
        data.unit || null, data.quantity,
        data.unitPrice, data.total, data.cfop || null,
      ]
    );
    return rows[0];
  },

  async updateStatus(id, status) {
    const { rows } = await pool.query(
      `UPDATE invoices SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    return rows[0] || null;
  },

  async updatePurchaseOrder(id, purchaseOrderId) {
    const { rows } = await pool.query(
      `UPDATE invoices SET purchase_order_id = $1 WHERE id = $2 RETURNING *`,
      [purchaseOrderId, id]
    );
    return rows[0] || null;
  },
};

module.exports = InvoiceModel;
