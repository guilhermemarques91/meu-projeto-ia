const estoqueService = require('../services/estoque.service');

async function getSaldo(req, res, next) {
  try {
    const saldo = await estoqueService.getSaldo(req.query.produto_id);
    res.json({ data: { produto_id: req.query.produto_id, saldo } });
  } catch (err) { next(err); }
}

async function getMovimentacoes(req, res, next) {
  try {
    const list = await estoqueService.getMovimentacoes(req.query);
    res.json({ data: list });
  } catch (err) { next(err); }
}

async function getAlertas(req, res, next) {
  try {
    const list = await estoqueService.getAlertasEstoqueMinimo();
    res.json({ data: list });
  } catch (err) { next(err); }
}

async function ajustarEstoque(req, res, next) {
  try {
    const { produto_id, quantidade, observacao } = req.body;
    const result = await estoqueService.ajustarEstoque(produto_id, quantidade, observacao, req.user.id);
    res.status(201).json({ data: result });
  } catch (err) { next(err); }
}

module.exports = { getSaldo, getMovimentacoes, getAlertas, ajustarEstoque };
