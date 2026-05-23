const PurchaseOrderModel = require('../models/purchase_order.model');
const PurchaseOrderItemModel = require('../models/purchase_order_item.model');
const SupplierModel = require('../models/supplier.model');

function calculateTotals(items) {
  const subtotal = items.reduce((sum, i) => sum + parseFloat(i.subtotal || i.quantity * i.unit_price || 0), 0);
  const tax = parseFloat((subtotal * 0.10).toFixed(2));
  const shippingCost = 0;
  return {
    subtotal:    parseFloat(subtotal.toFixed(2)),
    tax,
    shippingCost,
    totalAmount: parseFloat((subtotal + tax + shippingCost).toFixed(2)),
  };
}

async function createPurchaseOrder(userId, data) {
  if (!data.supplierId) throw Object.assign(new Error('supplierId obrigatório'), { status: 400 });
  if (!data.items || data.items.length === 0) throw Object.assign(new Error('Mínimo 1 item obrigatório'), { status: 400 });

  const supplier = await SupplierModel.findById(data.supplierId);
  if (!supplier) throw Object.assign(new Error('Supplier não encontrado'), { status: 404 });

  const po = await PurchaseOrderModel.create({
    supplierId:   data.supplierId,
    poNumber:     `PO-${Date.now()}`,
    paymentTerms: data.paymentTerms || '30 dias',
    notes:        data.notes,
    orderMethod:  data.orderMethod || null,
    createdBy:    userId,
  });

  const items = await Promise.all(
    data.items.map((item) =>
      PurchaseOrderItemModel.create({
        purchaseOrderId: po.id,
        productId:       item.productId || null,
        description:     item.description,
        quantity:        item.quantity,
        unitPrice:       item.unitPrice,
      })
    )
  );

  const totals = calculateTotals(items);
  await PurchaseOrderModel.updateTotals(po.id, totals);

  return PurchaseOrderModel.findById(po.id);
}

async function getPurchaseOrders(filters = {}) {
  return PurchaseOrderModel.findAll(filters);
}

async function getPurchaseOrderById(id) {
  const po = await PurchaseOrderModel.findById(id);
  if (!po) throw Object.assign(new Error('PO não encontrada'), { status: 404 });
  return po;
}

async function updatePurchaseOrder(id, fields) {
  const po = await PurchaseOrderModel.findById(id);
  if (!po) throw Object.assign(new Error('PO não encontrada'), { status: 404 });
  if (po.status !== 'draft') throw Object.assign(new Error('Só é possível editar POs em rascunho'), { status: 400 });
  return PurchaseOrderModel.update(id, fields);
}

async function addItem(purchaseOrderId, itemData) {
  const po = await PurchaseOrderModel.findById(purchaseOrderId);
  if (!po) throw Object.assign(new Error('PO não encontrada'), { status: 404 });
  if (po.status !== 'draft') throw Object.assign(new Error('Só é possível adicionar itens em rascunho'), { status: 400 });

  if (!itemData.description) throw Object.assign(new Error('description obrigatório'), { status: 400 });
  if (!itemData.quantity || itemData.quantity <= 0) throw Object.assign(new Error('quantity deve ser > 0'), { status: 400 });
  if (itemData.unitPrice === undefined || itemData.unitPrice < 0) throw Object.assign(new Error('unitPrice inválido'), { status: 400 });

  const item = await PurchaseOrderItemModel.create({
    purchaseOrderId,
    productId:   itemData.productId || null,
    description: itemData.description,
    quantity:    itemData.quantity,
    unitPrice:   itemData.unitPrice,
  });

  const allItems = await PurchaseOrderItemModel.findByOrder(purchaseOrderId);
  const totals = calculateTotals(allItems);
  await PurchaseOrderModel.updateTotals(purchaseOrderId, totals);

  return item;
}

async function removeItem(itemId) {
  const item = await PurchaseOrderItemModel.findById(itemId);
  if (!item) throw Object.assign(new Error('Item não encontrado'), { status: 404 });
  await PurchaseOrderItemModel.delete(itemId);

  const allItems = await PurchaseOrderItemModel.findByOrder(item.purchase_order_id);
  const totals = calculateTotals(allItems);
  await PurchaseOrderModel.updateTotals(item.purchase_order_id, totals);
}

async function _transition(id, newStatus) {
  const po = await PurchaseOrderModel.findById(id);
  if (!po) throw Object.assign(new Error('PO não encontrada'), { status: 404 });
  if (!PurchaseOrderModel.canTransitionTo(po.status, newStatus)) {
    throw Object.assign(new Error(`Transição inválida: ${po.status} → ${newStatus}`), { status: 400 });
  }
  return PurchaseOrderModel.transition(id, newStatus);
}

const sendPurchaseOrder     = (id) => _transition(id, 'sent');
const confirmPurchaseOrder  = (id) => _transition(id, 'confirmed');
const receivePurchaseOrder  = (id) => _transition(id, 'received');
const cancelPurchaseOrder   = (id) => _transition(id, 'cancelled');

module.exports = {
  createPurchaseOrder,
  getPurchaseOrders,
  getPurchaseOrderById,
  updatePurchaseOrder,
  addItem,
  removeItem,
  sendPurchaseOrder,
  confirmPurchaseOrder,
  receivePurchaseOrder,
  cancelPurchaseOrder,
  calculateTotals,
};
