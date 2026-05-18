const pool = require('../config/database');

const ALLOWED_UPDATE = [
  'nome','nome_fantasia','tipo','papel','email','telefone','celular','website',
  'cpf_cnpj','ie','ie_st','im','suframa',
  'regime_tributario','cnae','cnae_descricao','natureza_juridica',
  'cep','logradouro','numero','complemento','bairro','cidade','estado','codigo_ibge',
  'segmento','observacoes','ativo',
];

const CustomerModel = {
  async findAll({ ativo, papel, search } = {}) {
    const conditions = [];
    const values = [];
    if (ativo !== undefined) { conditions.push(`ativo = $${values.length + 1}`); values.push(ativo); }
    if (papel)               { conditions.push(`(papel = $${values.length + 1} OR papel = 'ambos')`); values.push(papel); }
    if (search)              {
      conditions.push(`(nome ILIKE $${values.length + 1} OR nome_fantasia ILIKE $${values.length + 1} OR cpf_cnpj ILIKE $${values.length + 1})`);
      values.push(`%${search}%`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(`SELECT * FROM customers ${where} ORDER BY nome`, values);
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM customers WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async create(data) {
    const fields = [...new Set(['nome', ...ALLOWED_UPDATE.filter(k => k !== 'ativo')])];
    const present = fields.filter(k => data[k] !== undefined);
    const colNames = present.join(', ');
    const placeholders = present.map((_, i) => `$${i + 1}`).join(', ');
    const vals = present.map(k => data[k] || null);
    const { rows } = await pool.query(
      `INSERT INTO customers (${colNames}) VALUES (${placeholders}) RETURNING *`,
      vals
    );
    return rows[0];
  },

  async update(id, fields) {
    const sets = [];
    const values = [];
    for (const [k, v] of Object.entries(fields)) {
      if (ALLOWED_UPDATE.includes(k)) { sets.push(`${k} = $${values.length + 1}`); values.push(v); }
    }
    if (!sets.length) return this.findById(id);
    sets.push(`atualizado_em = NOW()`);
    values.push(id);
    const { rows } = await pool.query(
      `UPDATE customers SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return rows[0] || null;
  },
};

module.exports = CustomerModel;
