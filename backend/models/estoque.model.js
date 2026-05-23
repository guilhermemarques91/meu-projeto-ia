const pool = require('../config/database');

const EstoqueModel = {
  // Aceita um client de transação ou o pool — permite uso atômico no service.
  async inserirMovimentacao(executor, dados) {
    const { rows } = await executor.query(
      `INSERT INTO estoque_movimentacoes
         (produto_id, tipo, quantidade, saldo_antes, saldo_depois,
          origem, origem_id, observacao, criado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        dados.produtoId, dados.tipo, dados.quantidade,
        dados.saldoAntes, dados.saldoDepois,
        dados.origem || null, dados.origemId || null,
        dados.observacao || null, dados.criadoPor || null,
      ]
    );
    return rows[0];
  },

  async getSaldoAtual(produtoId) {
    const { rows } = await pool.query(
      'SELECT estoque_atual FROM products WHERE id = $1',
      [produtoId]
    );
    return rows[0] ? Number(rows[0].estoque_atual) : null;
  },

  // Atualiza o saldo do produto somando o delta (positivo ou negativo).
  async ajustarSaldoProduto(executor, produtoId, delta) {
    const { rows } = await executor.query(
      `UPDATE products
       SET estoque_atual = estoque_atual + $1, atualizado_em = NOW()
       WHERE id = $2
       RETURNING estoque_atual`,
      [delta, produtoId]
    );
    return rows[0] || null;
  },

  async getMovimentacoes({ produto_id, tipo, origem, inicio, fim } = {}) {
    const conds = [];
    const vals = [];
    if (produto_id) { conds.push(`m.produto_id = $${vals.length + 1}`); vals.push(produto_id); }
    if (tipo)       { conds.push(`m.tipo = $${vals.length + 1}`);       vals.push(tipo); }
    if (origem)     { conds.push(`m.origem = $${vals.length + 1}`);     vals.push(origem); }
    if (inicio)     { conds.push(`m.criado_em >= $${vals.length + 1}`); vals.push(inicio); }
    if (fim)        { conds.push(`m.criado_em <= $${vals.length + 1}`); vals.push(fim); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT m.*, p.name AS produto_nome, u.nome AS criado_por_nome
       FROM estoque_movimentacoes m
       LEFT JOIN products p ON p.id = m.produto_id
       LEFT JOIN users u    ON u.id = m.criado_por
       ${where}
       ORDER BY m.criado_em DESC`,
      vals
    );
    return rows;
  },

  async getAlertasEstoqueMinimo() {
    const { rows } = await pool.query(
      `SELECT id, code, name, unit, estoque_atual, estoque_minimo
       FROM products
       WHERE estoque_minimo IS NOT NULL
         AND estoque_atual <= estoque_minimo
       ORDER BY name`
    );
    return rows;
  },
};

module.exports = EstoqueModel;
