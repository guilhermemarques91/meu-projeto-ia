const svc = require('../services/purchaseReceiptService');

const createReceipt = async (req, res) => {
  try {
    const receipt = await svc.createReceipt(req.user.id, req.body);
    res.status(201).json({ message: 'Recebimento registrado', data: receipt });
  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }
};

const getReceipts = async (req, res) => {
  try {
    const receipts = await svc.getReceipts();
    res.json({ count: receipts.length, data: receipts });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const getReceiptsByPO = async (req, res) => {
  try {
    const receipts = await svc.getReceiptsByPO(req.params.poId);
    res.json({ count: receipts.length, data: receipts });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { createReceipt, getReceipts, getReceiptsByPO };
