const svc = require('../services/purchaseOrderService');

const createPurchaseOrder = async (req, res) => {
  try {
    const po = await svc.createPurchaseOrder(req.user.id, req.body);
    res.status(201).json({ message: 'PO criado com sucesso', data: po });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const getPurchaseOrders = async (req, res) => {
  try {
    const pos = await svc.getPurchaseOrders(req.query);
    res.json({ count: pos.length, data: pos });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const getPurchaseOrderById = async (req, res) => {
  try {
    const po = await svc.getPurchaseOrderById(req.params.id);
    res.json(po);
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const updatePurchaseOrder = async (req, res) => {
  try {
    const po = await svc.updatePurchaseOrder(req.params.id, req.body);
    res.json({ message: 'PO atualizado', data: po });
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

const addItem = async (req, res) => {
  try {
    const item = await svc.addItem(req.params.id, req.body);
    res.status(201).json({ message: 'Item adicionado', data: item });
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

const removeItem = async (req, res) => {
  try {
    await svc.removeItem(req.params.itemId);
    res.json({ message: 'Item removido' });
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

const sendPurchaseOrder    = async (req, res) => {
  try { res.json({ message: 'PO enviado',    data: await svc.sendPurchaseOrder(req.params.id) }); }
  catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

const confirmPurchaseOrder = async (req, res) => {
  try { res.json({ message: 'PO confirmado', data: await svc.confirmPurchaseOrder(req.params.id) }); }
  catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

const receivePurchaseOrder = async (req, res) => {
  try { res.json({ message: 'PO recebido',   data: await svc.receivePurchaseOrder(req.params.id) }); }
  catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

const cancelPurchaseOrder  = async (req, res) => {
  try { res.json({ message: 'PO cancelado',  data: await svc.cancelPurchaseOrder(req.params.id) }); }
  catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

module.exports = {
  createPurchaseOrder, getPurchaseOrders, getPurchaseOrderById,
  updatePurchaseOrder, addItem, removeItem,
  sendPurchaseOrder, confirmPurchaseOrder, receivePurchaseOrder, cancelPurchaseOrder,
};
