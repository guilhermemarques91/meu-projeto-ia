const svc = require('../../services/purchaseOrderService');
const PurchaseOrderModel     = require('../../models/purchase_order.model');
const PurchaseOrderItemModel = require('../../models/purchase_order_item.model');
const SupplierModel          = require('../../models/supplier.model');

jest.mock('../../models/purchase_order.model');
jest.mock('../../models/purchase_order_item.model');
jest.mock('../../models/supplier.model');

// Preserva a função pura canTransitionTo sem mock
const { canTransitionTo } = jest.requireActual('../../models/purchase_order.model');

const mockSupplier = { id: 'sup-1', nome: 'Fornecedor Teste', ativo: true };
const mockPO = {
  id: 'po-1', po_number: 'PO-123', supplier_id: 'sup-1',
  status: 'draft', subtotal: 0, total_amount: 0, items: [],
};
const mockItem = { id: 'item-1', purchase_order_id: 'po-1', description: 'Produto A', quantity: 2, unit_price: 50, subtotal: 100 };

beforeEach(() => jest.clearAllMocks());

// ── calculateTotals ──────────────────────────────────────────────────────────
describe('calculateTotals', () => {
  test('calcula subtotal, tax 10% e total corretamente', () => {
    const items = [{ subtotal: 100 }, { subtotal: 200 }];
    const result = svc.calculateTotals(items);
    expect(result.subtotal).toBe(300);
    expect(result.tax).toBe(30);
    expect(result.totalAmount).toBe(330);
    expect(result.shippingCost).toBe(0);
  });

  test('retorna zeros para lista vazia', () => {
    const result = svc.calculateTotals([]);
    expect(result.subtotal).toBe(0);
    expect(result.totalAmount).toBe(0);
  });
});

// ── canTransitionTo ──────────────────────────────────────────────────────────
describe('canTransitionTo', () => {
  test.each([
    ['draft',     'sent',      true],
    ['draft',     'cancelled', true],
    ['draft',     'confirmed', false],
    ['sent',      'confirmed', true],
    ['sent',      'cancelled', true],
    ['sent',      'received',  false],
    ['confirmed', 'received',  true],
    ['confirmed', 'partial',   true],
    ['confirmed', 'cancelled', true],
    ['received',  'sent',      false],
    ['cancelled', 'draft',     false],
  ])('%s → %s deve ser %s', (from, to, expected) => {
    expect(canTransitionTo(from, to)).toBe(expected);
  });
});

// ── createPurchaseOrder ──────────────────────────────────────────────────────
describe('createPurchaseOrder', () => {
  test('cria PO com dados válidos', async () => {
    SupplierModel.findById.mockResolvedValue(mockSupplier);
    PurchaseOrderModel.create.mockResolvedValue(mockPO);
    PurchaseOrderItemModel.create.mockResolvedValue(mockItem);
    PurchaseOrderModel.updateTotals.mockResolvedValue(mockPO);
    PurchaseOrderModel.findById.mockResolvedValue({ ...mockPO, items: [mockItem] });

    const result = await svc.createPurchaseOrder(1, {
      supplierId: 'sup-1',
      items: [{ description: 'Produto A', quantity: 2, unitPrice: 50 }],
    });

    expect(PurchaseOrderModel.create).toHaveBeenCalledWith(expect.objectContaining({ supplierId: 'sup-1' }));
    expect(PurchaseOrderItemModel.create).toHaveBeenCalledTimes(1);
    expect(PurchaseOrderModel.updateTotals).toHaveBeenCalled();
    expect(result.items).toHaveLength(1);
  });

  test('lança erro se supplierId ausente', async () => {
    await expect(svc.createPurchaseOrder(1, { items: [{}] }))
      .rejects.toMatchObject({ message: 'supplierId obrigatório', status: 400 });
  });

  test('lança erro se items vazio', async () => {
    await expect(svc.createPurchaseOrder(1, { supplierId: 'sup-1', items: [] }))
      .rejects.toMatchObject({ message: 'Mínimo 1 item obrigatório', status: 400 });
  });

  test('lança erro se supplier não encontrado', async () => {
    SupplierModel.findById.mockResolvedValue(null);
    await expect(svc.createPurchaseOrder(1, { supplierId: 'nao-existe', items: [{}] }))
      .rejects.toMatchObject({ message: 'Supplier não encontrado', status: 404 });
  });
});

// ── addItem ──────────────────────────────────────────────────────────────────
describe('addItem', () => {
  test('adiciona item em PO draft', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ ...mockPO, items: [] });
    PurchaseOrderItemModel.create.mockResolvedValue(mockItem);
    PurchaseOrderItemModel.findByOrder.mockResolvedValue([mockItem]);
    PurchaseOrderModel.updateTotals.mockResolvedValue(mockPO);

    const result = await svc.addItem('po-1', { description: 'Produto A', quantity: 2, unitPrice: 50 });
    expect(result).toEqual(mockItem);
  });

  test('rejeita addItem em PO não-draft', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ ...mockPO, status: 'sent' });
    await expect(svc.addItem('po-1', { description: 'X', quantity: 1, unitPrice: 10 }))
      .rejects.toMatchObject({ status: 400 });
  });

  test('rejeita item sem description', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(mockPO);
    await expect(svc.addItem('po-1', { quantity: 1, unitPrice: 10 }))
      .rejects.toMatchObject({ message: 'description obrigatório' });
  });

  test('rejeita item com quantity <= 0', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(mockPO);
    await expect(svc.addItem('po-1', { description: 'X', quantity: 0, unitPrice: 10 }))
      .rejects.toMatchObject({ message: 'quantity deve ser > 0' });
  });
});

// ── removeItem ───────────────────────────────────────────────────────────────
describe('removeItem', () => {
  test('remove item existente', async () => {
    PurchaseOrderItemModel.findById.mockResolvedValue(mockItem);
    PurchaseOrderItemModel.delete.mockResolvedValue();
    PurchaseOrderItemModel.findByOrder.mockResolvedValue([]);
    PurchaseOrderModel.updateTotals.mockResolvedValue(mockPO);

    await expect(svc.removeItem('item-1')).resolves.toBeUndefined();
    expect(PurchaseOrderItemModel.delete).toHaveBeenCalledWith('item-1');
  });

  test('lança erro se item não encontrado', async () => {
    PurchaseOrderItemModel.findById.mockResolvedValue(null);
    await expect(svc.removeItem('nao-existe')).rejects.toMatchObject({ status: 404 });
  });
});

// ── consultas ────────────────────────────────────────────────────────────────
describe('getPurchaseOrders / getPurchaseOrderById', () => {
  test('getPurchaseOrders retorna lista', async () => {
    PurchaseOrderModel.findAll.mockResolvedValue([mockPO]);
    await expect(svc.getPurchaseOrders({ status: 'draft' })).resolves.toEqual([mockPO]);
  });

  test('getPurchaseOrderById retorna PO existente', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(mockPO);
    await expect(svc.getPurchaseOrderById('po-1')).resolves.toEqual(mockPO);
  });

  test('getPurchaseOrderById lança 404 para PO inexistente', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(null);
    await expect(svc.getPurchaseOrderById('nao-existe')).rejects.toMatchObject({ status: 404 });
  });
});

// ── updatePurchaseOrder ──────────────────────────────────────────────────────
describe('updatePurchaseOrder', () => {
  test('atualiza PO em rascunho', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(mockPO);
    PurchaseOrderModel.update.mockResolvedValue({ ...mockPO, notes: 'nova nota' });
    const result = await svc.updatePurchaseOrder('po-1', { notes: 'nova nota' });
    expect(result.notes).toBe('nova nota');
  });

  test('lança 404 para PO inexistente', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(null);
    await expect(svc.updatePurchaseOrder('nao-existe', {})).rejects.toMatchObject({ status: 404 });
  });

  test('bloqueia edição quando status não é draft', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ ...mockPO, status: 'confirmed' });
    await expect(svc.updatePurchaseOrder('po-1', { notes: 'x' }))
      .rejects.toMatchObject({ status: 400, message: 'Só é possível editar POs em rascunho' });
  });
});

// ── transições ───────────────────────────────────────────────────────────────
describe('transições de status', () => {
  test('sendPurchaseOrder de draft para sent', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(mockPO);
    PurchaseOrderModel.canTransitionTo.mockReturnValue(true);
    PurchaseOrderModel.transition.mockResolvedValue({ ...mockPO, status: 'sent' });

    const result = await svc.sendPurchaseOrder('po-1');
    expect(result.status).toBe('sent');
    expect(PurchaseOrderModel.transition).toHaveBeenCalledWith('po-1', 'sent');
  });

  test('confirmPurchaseOrder de sent para confirmed', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ ...mockPO, status: 'sent' });
    PurchaseOrderModel.canTransitionTo.mockReturnValue(true);
    PurchaseOrderModel.transition.mockResolvedValue({ ...mockPO, status: 'confirmed' });

    const result = await svc.confirmPurchaseOrder('po-1');
    expect(result.status).toBe('confirmed');
  });

  test('receivePurchaseOrder de confirmed para received', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ ...mockPO, status: 'confirmed' });
    PurchaseOrderModel.canTransitionTo.mockReturnValue(true);
    PurchaseOrderModel.transition.mockResolvedValue({ ...mockPO, status: 'received' });

    const result = await svc.receivePurchaseOrder('po-1');
    expect(result.status).toBe('received');
  });

  test('rejeita transição inválida', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ ...mockPO, status: 'received' });
    PurchaseOrderModel.canTransitionTo.mockReturnValue(false);
    await expect(svc.sendPurchaseOrder('po-1'))
      .rejects.toMatchObject({ status: 400 });
  });

  test('rejeita transição se PO não encontrada', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(null);
    await expect(svc.sendPurchaseOrder('nao-existe'))
      .rejects.toMatchObject({ status: 404 });
  });
});
