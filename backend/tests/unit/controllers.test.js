// Testa os controllers mockando a camada de service.
// Verifica parsing de req, delegação ao service e formato da resposta HTTP.
jest.mock('../../services/product.service');
jest.mock('../../services/invoice.service');
jest.mock('../../services/customer.service');
jest.mock('../../services/opportunity.service');
jest.mock('../../services/activity.service');
jest.mock('../../services/contact.service');
jest.mock('../../services/auth.service');
jest.mock('../../services/purchaseOrderService');
jest.mock('../../services/purchaseReceiptService');
jest.mock('../../services/estoque.service');
jest.mock('../../models/supplier.model');

const productService = require('../../services/product.service');
const invoiceService = require('../../services/invoice.service');
const customerService = require('../../services/customer.service');
const opportunityService = require('../../services/opportunity.service');
const activityService = require('../../services/activity.service');
const contactService = require('../../services/contact.service');
const authService = require('../../services/auth.service');
const poService = require('../../services/purchaseOrderService');
const receiptService = require('../../services/purchaseReceiptService');
const estoqueService = require('../../services/estoque.service');
const SupplierModel = require('../../models/supplier.model');

const productCtrl = require('../../controllers/product.controller');
const invoiceCtrl = require('../../controllers/invoice.controller');
const customerCtrl = require('../../controllers/customer.controller');
const opportunityCtrl = require('../../controllers/opportunity.controller');
const activityCtrl = require('../../controllers/activity.controller');
const contactCtrl = require('../../controllers/contact.controller');
const authCtrl = require('../../controllers/auth.controller');
const supplierCtrl = require('../../controllers/supplier.controller');
const poCtrl = require('../../controllers/purchaseOrderController');
const receiptCtrl = require('../../controllers/purchaseReceiptController');
const estoqueCtrl = require('../../controllers/estoque.controller');

// Helpers para simular req/res/next
function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}
const next = jest.fn();

beforeEach(() => jest.clearAllMocks());

// ── product.controller (padrão next(err)) ────────────────────────────────────
describe('product.controller', () => {
  test('getProducts responde com data', async () => {
    productService.getProducts.mockResolvedValue([{ id: 'p1' }]);
    const res = mockRes();
    await productCtrl.getProducts({ query: {} }, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: [{ id: 'p1' }] });
  });

  test('getProductById delega erro ao next', async () => {
    productService.getProductById.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    const res = mockRes();
    await productCtrl.getProductById({ params: { id: 'x' } }, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ status: 404 }));
  });

  test('createProduct responde 201', async () => {
    productService.createProduct.mockResolvedValue({ id: 'p1' });
    const res = mockRes();
    await productCtrl.createProduct({ body: { name: 'X' } }, res, next);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('updateProduct responde com data', async () => {
    productService.updateProduct.mockResolvedValue({ id: 'p1' });
    const res = mockRes();
    await productCtrl.updateProduct({ params: { id: 'p1' }, body: {} }, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: { id: 'p1' } });
  });
});

// ── invoice.controller ───────────────────────────────────────────────────────
describe('invoice.controller', () => {
  test('previewXml responde com data', async () => {
    invoiceService.previewXml.mockResolvedValue({ numeroNf: '1' });
    const res = mockRes();
    await invoiceCtrl.previewXml({ body: { xmlContent: '<x/>' } }, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: { numeroNf: '1' } });
  });

  test('importarNfe usa req.user.id e responde 201', async () => {
    invoiceService.importarNfe.mockResolvedValue({ id: 'inv1' });
    const res = mockRes();
    await invoiceCtrl.importarNfe({ user: { id: 'u1' }, body: {} }, res, next);
    expect(invoiceService.importarNfe).toHaveBeenCalledWith('u1', {});
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('getInvoices responde com lista', async () => {
    invoiceService.getInvoices.mockResolvedValue([]);
    const res = mockRes();
    await invoiceCtrl.getInvoices({ query: {} }, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: [] });
  });

  test('getInvoiceById delega erro ao next', async () => {
    invoiceService.getInvoiceById.mockRejectedValue(new Error('x'));
    const res = mockRes();
    await invoiceCtrl.getInvoiceById({ params: { id: 'x' } }, res, next);
    expect(next).toHaveBeenCalled();
  });

  test('confirmarNfe responde com data', async () => {
    invoiceService.confirmarNfe.mockResolvedValue({ status: 'confirmed' });
    const res = mockRes();
    await invoiceCtrl.confirmarNfe({ params: { id: 'inv1' }, user: { id: 1 } }, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: { status: 'confirmed' } });
  });

  test('cancelarNfe responde com data', async () => {
    invoiceService.cancelarNfe.mockResolvedValue({ status: 'cancelled' });
    const res = mockRes();
    await invoiceCtrl.cancelarNfe({ params: { id: 'inv1' } }, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: { status: 'cancelled' } });
  });
});

// ── estoque.controller (padrão next(err)) ────────────────────────────────────
describe('estoque.controller', () => {
  test('getSaldo responde com produto_id e saldo', async () => {
    estoqueService.getSaldo.mockResolvedValue(15);
    const res = mockRes();
    await estoqueCtrl.getSaldo({ query: { produto_id: 'p1' } }, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: { produto_id: 'p1', saldo: 15 } });
  });

  test('getMovimentacoes repassa req.query ao service', async () => {
    estoqueService.getMovimentacoes.mockResolvedValue([{ id: 'm1' }]);
    const res = mockRes();
    await estoqueCtrl.getMovimentacoes({ query: { tipo: 'entrada' } }, res, next);
    expect(estoqueService.getMovimentacoes).toHaveBeenCalledWith({ tipo: 'entrada' });
    expect(res.json).toHaveBeenCalledWith({ data: [{ id: 'm1' }] });
  });

  test('getAlertas responde com a lista', async () => {
    estoqueService.getAlertasEstoqueMinimo.mockResolvedValue([{ id: 'p1' }]);
    const res = mockRes();
    await estoqueCtrl.getAlertas({}, res, next);
    expect(res.json).toHaveBeenCalledWith({ data: [{ id: 'p1' }] });
  });

  test('ajustarEstoque responde 201 e usa req.user.id', async () => {
    estoqueService.ajustarEstoque.mockResolvedValue({ tipo: 'ajuste', saldoDepois: 5 });
    const res = mockRes();
    await estoqueCtrl.ajustarEstoque(
      { body: { produto_id: 'p1', quantidade: 5, observacao: 'ok' }, user: { id: 7 } }, res, next
    );
    expect(estoqueService.ajustarEstoque).toHaveBeenCalledWith('p1', 5, 'ok', 7);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('getSaldo delega erro ao next', async () => {
    estoqueService.getSaldo.mockRejectedValue(new Error('x'));
    const res = mockRes();
    await estoqueCtrl.getSaldo({ query: {} }, res, next);
    expect(next).toHaveBeenCalled();
  });
});

// ── customer.controller (padrão res.status(err.status)) ──────────────────────
describe('customer.controller', () => {
  test('getCustomers monta filtros e responde com count', async () => {
    customerService.listar.mockResolvedValue([{ id: 'c1' }]);
    const res = mockRes();
    await customerCtrl.getCustomers({ query: { ativo: 'true', papel: 'cliente', search: 'a' } }, res);
    expect(customerService.listar).toHaveBeenCalledWith({ ativo: true, papel: 'cliente', search: 'a' });
    expect(res.json).toHaveBeenCalledWith({ count: 1, data: [{ id: 'c1' }] });
  });

  test('getCustomers retorna 500 em erro', async () => {
    customerService.listar.mockRejectedValue(new Error('boom'));
    const res = mockRes();
    await customerCtrl.getCustomers({ query: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('getCustomerById propaga status do erro', async () => {
    customerService.buscarPorId.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    const res = mockRes();
    await customerCtrl.getCustomerById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('createCustomer responde 201', async () => {
    customerService.criar.mockResolvedValue({ id: 'c1' });
    const res = mockRes();
    await customerCtrl.createCustomer({ body: { nome: 'X' } }, res);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('createCustomer propaga status 400 de validação', async () => {
    customerService.criar.mockRejectedValue(Object.assign(new Error('Nome'), { status: 400 }));
    const res = mockRes();
    await customerCtrl.createCustomer({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('updateCustomer responde com mensagem', async () => {
    customerService.atualizar.mockResolvedValue({ id: 'c1' });
    const res = mockRes();
    await customerCtrl.updateCustomer({ params: { id: 'c1' }, body: {} }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Cadastro atualizado' }));
  });
});

// ── opportunity.controller ───────────────────────────────────────────────────
describe('opportunity.controller', () => {
  test('getOpportunities responde com count', async () => {
    opportunityService.listar.mockResolvedValue([]);
    const res = mockRes();
    await opportunityCtrl.getOpportunities({ query: { status: 'proposta' } }, res);
    expect(res.json).toHaveBeenCalledWith({ count: 0, data: [] });
  });

  test('getOpportunityById propaga 404', async () => {
    opportunityService.buscarPorId.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    const res = mockRes();
    await opportunityCtrl.getOpportunityById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('createOpportunity usa req.user.id e responde 201', async () => {
    opportunityService.criar.mockResolvedValue({ id: 'o1' });
    const res = mockRes();
    await opportunityCtrl.createOpportunity({ body: {}, user: { id: 'u1' } }, res);
    expect(opportunityService.criar).toHaveBeenCalledWith({}, 'u1');
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('updateOpportunity responde com mensagem', async () => {
    opportunityService.atualizar.mockResolvedValue({ id: 'o1' });
    const res = mockRes();
    await opportunityCtrl.updateOpportunity({ params: { id: 'o1' }, body: {} }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Oportunidade atualizada' }));
  });

  test('moveStatus propaga 422 de transição inválida', async () => {
    opportunityService.moverStatus.mockRejectedValue(Object.assign(new Error('x'), { status: 422 }));
    const res = mockRes();
    await opportunityCtrl.moveStatus({ params: { id: 'o1' }, body: { status: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(422);
  });
});

// ── activity.controller ──────────────────────────────────────────────────────
describe('activity.controller', () => {
  test('getActivities responde com count', async () => {
    activityService.listar.mockResolvedValue([]);
    const res = mockRes();
    await activityCtrl.getActivities({ query: {} }, res);
    expect(res.json).toHaveBeenCalledWith({ count: 0, data: [] });
  });

  test('getActivityById propaga 404', async () => {
    activityService.buscarPorId.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    const res = mockRes();
    await activityCtrl.getActivityById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('createActivity responde 201', async () => {
    activityService.criar.mockResolvedValue({ id: 'a1' });
    const res = mockRes();
    await activityCtrl.createActivity({ body: {}, user: { id: 'u1' } }, res);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('updateActivity responde com mensagem', async () => {
    activityService.atualizar.mockResolvedValue({ id: 'a1' });
    const res = mockRes();
    await activityCtrl.updateActivity({ params: { id: 'a1' }, body: {} }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Atividade atualizada' }));
  });

  test('concludeActivity responde com mensagem', async () => {
    activityService.concluir.mockResolvedValue({ id: 'a1' });
    const res = mockRes();
    await activityCtrl.concludeActivity({ params: { id: 'a1' } }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Atividade concluída' }));
  });

  test('deleteActivity responde com mensagem', async () => {
    activityService.deletar.mockResolvedValue();
    const res = mockRes();
    await activityCtrl.deleteActivity({ params: { id: 'a1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Atividade removida' });
  });

  test('deleteActivity propaga 404', async () => {
    activityService.deletar.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    const res = mockRes();
    await activityCtrl.deleteActivity({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

// ── contact.controller ───────────────────────────────────────────────────────
describe('contact.controller', () => {
  test('getContacts responde com count', async () => {
    contactService.listarPorCliente.mockResolvedValue([]);
    const res = mockRes();
    await contactCtrl.getContacts({ params: { customerId: 'c1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ count: 0, data: [] });
  });

  test('createContact injeta customer_id da rota', async () => {
    contactService.criar.mockResolvedValue({ id: 'ct1' });
    const res = mockRes();
    await contactCtrl.createContact({ params: { customerId: 'c1' }, body: { nome: 'X' } }, res);
    expect(contactService.criar).toHaveBeenCalledWith({ nome: 'X', customer_id: 'c1' });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('updateContact responde com mensagem', async () => {
    contactService.atualizar.mockResolvedValue({ id: 'ct1' });
    const res = mockRes();
    await contactCtrl.updateContact({ params: { id: 'ct1' }, body: {} }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Contato atualizado' }));
  });

  test('deleteContact propaga 404', async () => {
    contactService.deletar.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    const res = mockRes();
    await contactCtrl.deleteContact({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

// ── auth.controller ──────────────────────────────────────────────────────────
describe('auth.controller', () => {
  test('register responde 201', async () => {
    authService.register.mockResolvedValue({ id: 'u1' });
    const res = mockRes();
    await authCtrl.register({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('register propaga 409', async () => {
    authService.register.mockRejectedValue(Object.assign(new Error('x'), { status: 409 }));
    const res = mockRes();
    await authCtrl.register({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(409);
  });

  test('login responde 200 com resultado', async () => {
    authService.login.mockResolvedValue({ token: 't' });
    const res = mockRes();
    await authCtrl.login({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('login propaga 401', async () => {
    authService.login.mockRejectedValue(Object.assign(new Error('x'), { status: 401 }));
    const res = mockRes();
    await authCtrl.login({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('logout extrai token do header e responde 200', async () => {
    authService.logout.mockResolvedValue();
    const res = mockRes();
    await authCtrl.logout({ headers: { authorization: 'Bearer abc' } }, res);
    expect(authService.logout).toHaveBeenCalledWith('abc');
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('logout sem header não chama service', async () => {
    const res = mockRes();
    await authCtrl.logout({ headers: {} }, res);
    expect(authService.logout).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('me retorna req.user', async () => {
    const res = mockRes();
    await authCtrl.me({ user: { id: 'u1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ user: { id: 'u1' } });
  });

  test('refresh responde 200', async () => {
    authService.refreshToken.mockResolvedValue({ token: 't' });
    const res = mockRes();
    await authCtrl.refresh({ body: { refreshToken: 'r' } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

// ── supplier.controller (chama SupplierModel direto) ─────────────────────────
describe('supplier.controller', () => {
  test('getSuppliers responde com count e data', async () => {
    SupplierModel.findAll.mockResolvedValue([{ id: 's1' }]);
    const res = mockRes();
    await supplierCtrl.getSuppliers({}, res);
    expect(res.json).toHaveBeenCalledWith({ count: 1, data: [{ id: 's1' }] });
  });

  test('getSuppliers retorna 500 em erro', async () => {
    SupplierModel.findAll.mockRejectedValue(new Error('boom'));
    const res = mockRes();
    await supplierCtrl.getSuppliers({}, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('getSupplierById retorna 404 quando ausente', async () => {
    SupplierModel.findById.mockResolvedValue(null);
    const res = mockRes();
    await supplierCtrl.getSupplierById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('getSupplierById retorna fornecedor', async () => {
    SupplierModel.findById.mockResolvedValue({ id: 's1' });
    const res = mockRes();
    await supplierCtrl.getSupplierById({ params: { id: 's1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ id: 's1' });
  });

  test('createSupplier responde 201', async () => {
    SupplierModel.create.mockResolvedValue({ id: 's1' });
    const res = mockRes();
    await supplierCtrl.createSupplier({ body: { nome: 'X' } }, res);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('updateSupplier retorna 404 quando ausente', async () => {
    SupplierModel.update.mockResolvedValue(null);
    const res = mockRes();
    await supplierCtrl.updateSupplier({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('updateSupplier responde com mensagem', async () => {
    SupplierModel.update.mockResolvedValue({ id: 's1' });
    const res = mockRes();
    await supplierCtrl.updateSupplier({ params: { id: 's1' }, body: {} }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Fornecedor atualizado' }));
  });
});

// ── purchaseOrderController ──────────────────────────────────────────────────
describe('purchaseOrderController', () => {
  test('createPurchaseOrder usa req.user.id e responde 201', async () => {
    poService.createPurchaseOrder.mockResolvedValue({ id: 'po1' });
    const res = mockRes();
    await poCtrl.createPurchaseOrder({ user: { id: 'u1' }, body: {} }, res);
    expect(poService.createPurchaseOrder).toHaveBeenCalledWith('u1', {});
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('createPurchaseOrder propaga status do erro', async () => {
    poService.createPurchaseOrder.mockRejectedValue(Object.assign(new Error('x'), { status: 400 }));
    const res = mockRes();
    await poCtrl.createPurchaseOrder({ user: { id: 'u1' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('getPurchaseOrders responde com count', async () => {
    poService.getPurchaseOrders.mockResolvedValue([]);
    const res = mockRes();
    await poCtrl.getPurchaseOrders({ query: {} }, res);
    expect(res.json).toHaveBeenCalledWith({ count: 0, data: [] });
  });

  test('getPurchaseOrderById propaga 404', async () => {
    poService.getPurchaseOrderById.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    const res = mockRes();
    await poCtrl.getPurchaseOrderById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('updatePurchaseOrder responde com mensagem', async () => {
    poService.updatePurchaseOrder.mockResolvedValue({ id: 'po1' });
    const res = mockRes();
    await poCtrl.updatePurchaseOrder({ params: { id: 'po1' }, body: {} }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'PO atualizado' }));
  });

  test('addItem responde 201', async () => {
    poService.addItem.mockResolvedValue({ id: 'it1' });
    const res = mockRes();
    await poCtrl.addItem({ params: { id: 'po1' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('removeItem responde com mensagem', async () => {
    poService.removeItem.mockResolvedValue();
    const res = mockRes();
    await poCtrl.removeItem({ params: { itemId: 'it1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ message: 'Item removido' });
  });

  test('sendPurchaseOrder responde com data', async () => {
    poService.sendPurchaseOrder.mockResolvedValue({ status: 'sent' });
    const res = mockRes();
    await poCtrl.sendPurchaseOrder({ params: { id: 'po1' } }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'PO enviado' }));
  });

  test('confirmPurchaseOrder propaga 400 de transição inválida', async () => {
    poService.confirmPurchaseOrder.mockRejectedValue(Object.assign(new Error('x'), { status: 400 }));
    const res = mockRes();
    await poCtrl.confirmPurchaseOrder({ params: { id: 'po1' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('receivePurchaseOrder responde com data', async () => {
    poService.receivePurchaseOrder.mockResolvedValue({ status: 'received' });
    const res = mockRes();
    await poCtrl.receivePurchaseOrder({ params: { id: 'po1' } }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'PO recebido' }));
  });

  test('cancelPurchaseOrder responde com data', async () => {
    poService.cancelPurchaseOrder.mockResolvedValue({ status: 'cancelled' });
    const res = mockRes();
    await poCtrl.cancelPurchaseOrder({ params: { id: 'po1' } }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'PO cancelado' }));
  });
});

// ── purchaseReceiptController ────────────────────────────────────────────────
describe('purchaseReceiptController', () => {
  test('createReceipt usa req.user.id e responde 201', async () => {
    receiptService.createReceipt.mockResolvedValue({ id: 'r1' });
    const res = mockRes();
    await receiptCtrl.createReceipt({ user: { id: 'u1' }, body: {} }, res);
    expect(receiptService.createReceipt).toHaveBeenCalledWith('u1', {});
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('createReceipt propaga 400', async () => {
    receiptService.createReceipt.mockRejectedValue(Object.assign(new Error('x'), { status: 400 }));
    const res = mockRes();
    await receiptCtrl.createReceipt({ user: { id: 'u1' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('getReceipts responde com count', async () => {
    receiptService.getReceipts.mockResolvedValue([]);
    const res = mockRes();
    await receiptCtrl.getReceipts({}, res);
    expect(res.json).toHaveBeenCalledWith({ count: 0, data: [] });
  });

  test('getReceiptsByPO responde com count', async () => {
    receiptService.getReceiptsByPO.mockResolvedValue([{ id: 'r1' }]);
    const res = mockRes();
    await receiptCtrl.getReceiptsByPO({ params: { poId: 'po1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ count: 1, data: [{ id: 'r1' }] });
  });

  test('getReceipts retorna 500 em erro', async () => {
    receiptService.getReceipts.mockRejectedValue(new Error('boom'));
    const res = mockRes();
    await receiptCtrl.getReceipts({}, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('getReceiptsByPO retorna 500 em erro', async () => {
    receiptService.getReceiptsByPO.mockRejectedValue(new Error('boom'));
    const res = mockRes();
    await receiptCtrl.getReceiptsByPO({ params: { poId: 'po1' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

// ── Fallbacks de status em erros sem .status ─────────────────────────────────
// Cobre os ramos `err.status || X` quando o erro não traz status definido.
describe('controllers - fallback de status em erros sem status', () => {
  test('activity: getActivityById sem status cai em 500', async () => {
    activityService.buscarPorId.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await activityCtrl.getActivityById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('activity: createActivity sem status cai em 500', async () => {
    activityService.criar.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await activityCtrl.createActivity({ body: {}, user: { id: 'u1' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('activity: updateActivity sem status cai em 500', async () => {
    activityService.atualizar.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await activityCtrl.updateActivity({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('activity: concludeActivity sem status cai em 500', async () => {
    activityService.concluir.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await activityCtrl.concludeActivity({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('opportunity: getOpportunityById sem status cai em 500', async () => {
    opportunityService.buscarPorId.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await opportunityCtrl.getOpportunityById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('opportunity: createOpportunity sem status cai em 500', async () => {
    opportunityService.criar.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await opportunityCtrl.createOpportunity({ body: {}, user: { id: 'u1' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('opportunity: updateOpportunity sem status cai em 500', async () => {
    opportunityService.atualizar.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await opportunityCtrl.updateOpportunity({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('opportunity: moveStatus sem status cai em 500', async () => {
    opportunityService.moverStatus.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await opportunityCtrl.moveStatus({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('contact: getContacts sem status cai em 500', async () => {
    contactService.listarPorCliente.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await contactCtrl.getContacts({ params: { customerId: 'c1' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('contact: createContact sem status cai em 500', async () => {
    contactService.criar.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await contactCtrl.createContact({ params: { customerId: 'c1' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('contact: updateContact sem status cai em 500', async () => {
    contactService.atualizar.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await contactCtrl.updateContact({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('purchaseOrder: getPurchaseOrders sem status cai em 500', async () => {
    poService.getPurchaseOrders.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.getPurchaseOrders({ query: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('purchaseOrder: getPurchaseOrderById sem status cai em 500', async () => {
    poService.getPurchaseOrderById.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.getPurchaseOrderById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('purchaseOrder: updatePurchaseOrder sem status cai em 400', async () => {
    poService.updatePurchaseOrder.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.updatePurchaseOrder({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('purchaseOrder: addItem sem status cai em 400', async () => {
    poService.addItem.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.addItem({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('purchaseOrder: removeItem sem status cai em 400', async () => {
    poService.removeItem.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.removeItem({ params: { itemId: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('purchaseOrder: sendPurchaseOrder sem status cai em 400', async () => {
    poService.sendPurchaseOrder.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.sendPurchaseOrder({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('purchaseOrder: receivePurchaseOrder sem status cai em 400', async () => {
    poService.receivePurchaseOrder.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.receivePurchaseOrder({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('purchaseOrder: cancelPurchaseOrder sem status cai em 400', async () => {
    poService.cancelPurchaseOrder.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await poCtrl.cancelPurchaseOrder({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('purchaseReceipt: createReceipt sem status cai em 400', async () => {
    receiptService.createReceipt.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await receiptCtrl.createReceipt({ user: { id: 'u1' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('supplier: getSupplierById retorna 500 em erro', async () => {
    SupplierModel.findById.mockRejectedValue(new Error('boom'));
    const res = mockRes();
    await supplierCtrl.getSupplierById({ params: { id: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('supplier: createSupplier propaga status do erro quando presente', async () => {
    SupplierModel.create.mockRejectedValue(Object.assign(new Error('dup'), { status: 409 }));
    const res = mockRes();
    await supplierCtrl.createSupplier({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(409);
  });

  test('supplier: updateSupplier retorna 500 em erro', async () => {
    SupplierModel.update.mockRejectedValue(new Error('boom'));
    const res = mockRes();
    await supplierCtrl.updateSupplier({ params: { id: 'x' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('auth: logout retorna 500 em erro', async () => {
    authService.logout.mockRejectedValue(new Error('boom'));
    const res = mockRes();
    await authCtrl.logout({ headers: { authorization: 'Bearer abc' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('auth: refresh sem status cai em 500', async () => {
    authService.refreshToken.mockRejectedValue(new Error('erro genérico'));
    const res = mockRes();
    await authCtrl.refresh({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
