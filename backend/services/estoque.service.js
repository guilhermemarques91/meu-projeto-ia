const pool = require('../config/database');
const EstoqueModel = require('../models/estoque.model');

// Lê o saldo atual de um produto dentro de uma transação, travando a linha
// (FOR UPDATE) para evitar condição de corrida entre movimentações concorrentes.
async function lerSaldoBloqueado(client, produtoId) {
  const { rows } = await client.query(
    'SELECT estoque_atual FROM products WHERE id = $1 FOR UPDATE',
    [produtoId]
  );
  if (!rows[0]) {
    throw Object.assign(new Error(`Produto ${produtoId} não encontrado`), { status: 404 });
  }
  return Number(rows[0].estoque_atual);
}

// Aplica uma movimentação (delta) a um produto dentro de uma transação aberta:
// registra o histórico e atualiza o saldo. Retorna o novo saldo.
async function aplicarMovimentacao(client, { produtoId, tipo, delta, origem, origemId, observacao, criadoPor }) {
  const saldoAntes = await lerSaldoBloqueado(client, produtoId);
  const saldoDepois = saldoAntes + delta;
  await EstoqueModel.inserirMovimentacao(client, {
    produtoId,
    tipo,
    quantidade: Math.abs(delta),
    saldoAntes,
    saldoDepois,
    origem,
    origemId,
    observacao,
    criadoPor,
  });
  await EstoqueModel.ajustarSaldoProduto(client, produtoId, delta);
  return saldoDepois;
}

// Retorna o saldo atual de um produto (0 se nunca movimentado / sem saldo).
async function getSaldo(produtoId) {
  const saldo = await EstoqueModel.getSaldoAtual(produtoId);
  if (saldo === null) {
    throw Object.assign(new Error('Produto não encontrado'), { status: 404 });
  }
  return saldo;
}

// Processa a entrada de estoque de todos os itens de uma NF-e confirmada.
// Transação atômica: ou todos os itens entram, ou nenhum.
async function entradaNfe(invoiceId, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: itens } = await client.query(
      `SELECT product_id, quantity FROM invoice_items
       WHERE invoice_id = $1 AND product_id IS NOT NULL`,
      [invoiceId]
    );
    for (const item of itens) {
      await aplicarMovimentacao(client, {
        produtoId: item.product_id,
        tipo: 'entrada',
        delta: Number(item.quantity),
        origem: 'nfe',
        origemId: invoiceId,
        criadoPor: userId,
      });
    }
    await client.query('COMMIT');
    return { invoiceId, itensProcessados: itens.length };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Baixa de estoque ao fechar um pedido. itens: Array<{ produto_id, quantidade }>.
// Transação atômica.
async function baixaPedido(pedidoId, itens) {
  if (!Array.isArray(itens) || itens.length === 0) {
    throw Object.assign(new Error('itens obrigatórios'), { status: 400 });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of itens) {
      await aplicarMovimentacao(client, {
        produtoId: item.produto_id,
        tipo: 'saida',
        delta: -Math.abs(Number(item.quantidade)),
        origem: 'pedido',
        origemId: pedidoId,
      });
    }
    await client.query('COMMIT');
    return { pedidoId, itensProcessados: itens.length };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Ajuste manual de estoque. quantidade positiva = ajuste de entrada,
// negativa = perda. Transação atômica.
async function ajustarEstoque(produtoId, quantidade, observacao, userId) {
  const delta = Number(quantidade);
  if (!produtoId || Number.isNaN(delta) || delta === 0) {
    throw Object.assign(new Error('produto_id e quantidade (diferente de zero) são obrigatórios'), { status: 400 });
  }
  const tipo = delta > 0 ? 'ajuste' : 'perda';
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const saldoDepois = await aplicarMovimentacao(client, {
      produtoId,
      tipo,
      delta,
      origem: 'ajuste_manual',
      observacao,
      criadoPor: userId,
    });
    await client.query('COMMIT');
    return { produtoId, tipo, saldoDepois };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getAlertasEstoqueMinimo() {
  return EstoqueModel.getAlertasEstoqueMinimo();
}

async function getMovimentacoes(filtros = {}) {
  return EstoqueModel.getMovimentacoes(filtros);
}

module.exports = {
  getSaldo,
  entradaNfe,
  baixaPedido,
  ajustarEstoque,
  getAlertasEstoqueMinimo,
  getMovimentacoes,
};
