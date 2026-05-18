const PurchaseReceiptModel = require('../models/purchase_receipt.model');
const PurchaseOrderModel   = require('../models/purchase_order.model');

async function createReceipt(userId, data) {
  if (!data.purchaseOrderId) throw Object.assign(new Error('purchaseOrderId obrigatório'), { status: 400 });

  const po = await PurchaseOrderModel.findById(data.purchaseOrderId);
  if (!po) throw Object.assign(new Error('PO não encontrada'), { status: 404 });
  if (!['confirmed', 'partial'].includes(po.status)) {
    throw Object.assign(new Error('PO deve estar confirmada para registrar recebimento'), { status: 400 });
  }

  const receipt = await PurchaseReceiptModel.create({
    purchaseOrderId:      data.purchaseOrderId,
    receiptNumber:        `REC-${Date.now()}`,
    notes:                data.notes,
    receivedBy:           userId,
    totalReceivedAmount:  data.totalReceivedAmount || po.total_amount,
  });

  await PurchaseOrderModel.transition(data.purchaseOrderId, 'received');

  return PurchaseReceiptModel.findById(receipt.id);
}

async function getReceipts() {
  return PurchaseReceiptModel.findAll();
}

async function getReceiptsByPO(purchaseOrderId) {
  return PurchaseReceiptModel.findByOrder(purchaseOrderId);
}

module.exports = { createReceipt, getReceipts, getReceiptsByPO };
