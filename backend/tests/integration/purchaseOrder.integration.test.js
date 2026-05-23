const request = require('supertest');
const app     = require('../../server');
const svc     = require('../../services/purchaseOrderService');
const jwt     = require('jsonwebtoken');

jest.mock('../../services/purchaseOrderService');

function makeToken(perfil = 'admin') {
  return jwt.sign({ id: 1, email: 'admin@erp.local', perfil }, process.env.JWT_SECRET || 'erp_jwt_s3cr3t_2024_dev_only');
}

const adminToken   = makeToken('admin');
const gerenteToken = makeToken('gerente');
const operToken    = makeToken('operador');

// supplierId precisa ser um UUID válido — o createSchema (Joi) exige string().uuid().
const SUPPLIER_UUID = '11111111-1111-1111-1111-111111111111';

const mockPO = {
  id: 'po-uuid-1', po_number: 'PO-123', status: 'draft',
  supplier_id: SUPPLIER_UUID, subtotal: 100, total_amount: 110,
  items: [{ id: 'item-1', description: 'Produto A', quantity: 2, unit_price: 50, subtotal: 100 }],
};

beforeEach(() => jest.clearAllMocks());

// ── POST /api/purchase-orders ─────────────────────────────────────────────────
describe('POST /api/purchase-orders', () => {
  test('cria PO com sucesso (admin)', async () => {
    svc.createPurchaseOrder.mockResolvedValue(mockPO);
    const res = await request(app)
      .post('/api/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ supplierId: SUPPLIER_UUID, items: [{ description: 'Produto A', quantity: 2, unitPrice: 50 }] });

    expect(res.status).toBe(201);
    expect(res.body.data.po_number).toBe('PO-123');
  });

  test('retorna 401 sem token', async () => {
    const res = await request(app).post('/api/purchase-orders').send({});
    expect(res.status).toBe(401);
  });

  test('retorna 403 para perfil operador', async () => {
    const res = await request(app)
      .post('/api/purchase-orders')
      .set('Authorization', `Bearer ${operToken}`)
      .send({ supplierId: 'sup-1', items: [] });
    expect(res.status).toBe(403);
  });

  test('retorna 400 se service lançar erro', async () => {
    // items é opcional no schema; ao omiti-lo o body passa na validação Joi
    // e o erro 400 vem do service (regra de negócio: mínimo 1 item).
    svc.createPurchaseOrder.mockRejectedValue(Object.assign(new Error('Mínimo 1 item obrigatório'), { status: 400 }));
    const res = await request(app)
      .post('/api/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ supplierId: SUPPLIER_UUID });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/item/i);
  });
});

// ── GET /api/purchase-orders ──────────────────────────────────────────────────
describe('GET /api/purchase-orders', () => {
  test('lista POs autenticado', async () => {
    svc.getPurchaseOrders.mockResolvedValue([mockPO]);
    const res = await request(app)
      .get('/api/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.data).toHaveLength(1);
  });

  test('filtra por status via query', async () => {
    svc.getPurchaseOrders.mockResolvedValue([]);
    await request(app)
      .get('/api/purchase-orders?status=draft')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(svc.getPurchaseOrders).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft' }));
  });
});

// ── GET /api/purchase-orders/:id ─────────────────────────────────────────────
describe('GET /api/purchase-orders/:id', () => {
  test('retorna PO por id', async () => {
    svc.getPurchaseOrderById.mockResolvedValue(mockPO);
    const res = await request(app)
      .get('/api/purchase-orders/po-uuid-1')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('po-uuid-1');
  });

  test('retorna 404 se não encontrado', async () => {
    svc.getPurchaseOrderById.mockRejectedValue(Object.assign(new Error('PO não encontrada'), { status: 404 }));
    const res = await request(app)
      .get('/api/purchase-orders/nao-existe')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});

// ── PUT /api/purchase-orders/:id ─────────────────────────────────────────────
describe('PUT /api/purchase-orders/:id', () => {
  test('atualiza PO (gerente)', async () => {
    svc.updatePurchaseOrder.mockResolvedValue({ ...mockPO, notes: 'Urgente' });
    const res = await request(app)
      .put('/api/purchase-orders/po-uuid-1')
      .set('Authorization', `Bearer ${gerenteToken}`)
      .send({ notes: 'Urgente' });
    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBe('Urgente');
  });
});

// ── POST /api/purchase-orders/:id/items ──────────────────────────────────────
describe('POST /api/purchase-orders/:id/items', () => {
  test('adiciona item', async () => {
    svc.addItem.mockResolvedValue({ id: 'item-2', description: 'Produto B', quantity: 1, unit_price: 30, subtotal: 30 });
    const res = await request(app)
      .post('/api/purchase-orders/po-uuid-1/items')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Produto B', quantity: 1, unitPrice: 30 });
    expect(res.status).toBe(201);
    expect(res.body.data.description).toBe('Produto B');
  });
});

// ── DELETE /api/purchase-orders/:id/items/:itemId ────────────────────────────
describe('DELETE /api/purchase-orders/:id/items/:itemId', () => {
  test('remove item', async () => {
    svc.removeItem.mockResolvedValue();
    const res = await request(app)
      .delete('/api/purchase-orders/po-uuid-1/items/item-1')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/removido/i);
  });
});

// ── Transições de status ──────────────────────────────────────────────────────
describe('Transições de status', () => {
  test('POST /:id/send', async () => {
    svc.sendPurchaseOrder.mockResolvedValue({ ...mockPO, status: 'sent' });
    const res = await request(app)
      .post('/api/purchase-orders/po-uuid-1/send')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('sent');
  });

  test('POST /:id/confirm', async () => {
    svc.confirmPurchaseOrder.mockResolvedValue({ ...mockPO, status: 'confirmed' });
    const res = await request(app)
      .post('/api/purchase-orders/po-uuid-1/confirm')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('confirmed');
  });

  test('POST /:id/receive', async () => {
    svc.receivePurchaseOrder.mockResolvedValue({ ...mockPO, status: 'received' });
    const res = await request(app)
      .post('/api/purchase-orders/po-uuid-1/receive')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('received');
  });

  test('retorna 400 em transição inválida', async () => {
    svc.sendPurchaseOrder.mockRejectedValue(Object.assign(new Error('Transição inválida'), { status: 400 }));
    const res = await request(app)
      .post('/api/purchase-orders/po-uuid-1/send')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });
});
