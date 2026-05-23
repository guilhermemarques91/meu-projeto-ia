// Testa os models mockando o pool do pg — valida construção de SQL/params
// e mapeamento de resultados, sem depender de um banco real.
jest.mock('../../config/database', () => ({ query: jest.fn() }));

const pool = require('../../config/database');

const SupplierModel = require('../../models/supplier.model');
const ProductModel = require('../../models/product.model');
const CustomerModel = require('../../models/customer.model');
const InvoiceModel = require('../../models/invoice.model');
const OpportunityModel = require('../../models/opportunity.model');
const ActivityModel = require('../../models/activity.model');
const ContactModel = require('../../models/contact.model');
const UserModel = require('../../models/user.model');
const PurchaseOrderModel = require('../../models/purchase_order.model');
const PurchaseOrderItemModel = require('../../models/purchase_order_item.model');
const PurchaseReceiptModel = require('../../models/purchase_receipt.model');
const AuditModel = require('../../models/audit.model');
const EstoqueModel = require('../../models/estoque.model');

const rows = (r) => ({ rows: r });
beforeEach(() => jest.clearAllMocks());

// ── SupplierModel ────────────────────────────────────────────────────────────
describe('SupplierModel', () => {
  test('findAll sem filtro não inclui WHERE', async () => {
    pool.query.mockResolvedValue(rows([{ id: 's1' }]));
    await SupplierModel.findAll();
    expect(pool.query.mock.calls[0][0]).not.toContain('WHERE');
  });

  test('findAll com ativo aplica WHERE parametrizado', async () => {
    pool.query.mockResolvedValue(rows([]));
    await SupplierModel.findAll({ ativo: true });
    expect(pool.query.mock.calls[0][0]).toContain('WHERE ativo = $1');
    expect(pool.query.mock.calls[0][1]).toEqual([true]);
  });

  test('findById retorna null quando não encontra', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(SupplierModel.findById('x')).resolves.toBeNull();
  });

  test('findByCnpj normaliza dígitos antes de consultar', async () => {
    pool.query.mockResolvedValue(rows([{ id: 's1' }]));
    await SupplierModel.findByCnpj('14.200.166/0001-87');
    expect(pool.query.mock.calls[0][1]).toEqual(['14200166000187']);
  });

  test('create insere com parâmetros', async () => {
    pool.query.mockResolvedValue(rows([{ id: 's1' }]));
    const r = await SupplierModel.create({ nome: 'Forn' });
    expect(r).toEqual({ id: 's1' });
    expect(pool.query.mock.calls[0][1][0]).toBe('Forn');
  });

  test('update sem campos válidos cai em findById', async () => {
    pool.query.mockResolvedValue(rows([{ id: 's1' }]));
    await SupplierModel.update('s1', { campo_invalido: 'x' });
    expect(pool.query.mock.calls[0][0]).toContain('SELECT * FROM suppliers WHERE id');
  });

  test('update com campos válidos monta SET', async () => {
    pool.query.mockResolvedValue(rows([{ id: 's1' }]));
    await SupplierModel.update('s1', { nome: 'Novo' });
    expect(pool.query.mock.calls[0][0]).toContain('UPDATE suppliers SET');
  });
});

// ── ProductModel ─────────────────────────────────────────────────────────────
describe('ProductModel', () => {
  test('findAll filtra por ativo e supplierId', async () => {
    pool.query.mockResolvedValue(rows([]));
    await ProductModel.findAll({ ativo: true, supplierId: 's1' });
    expect(pool.query.mock.calls[0][1]).toEqual([true, 's1']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(ProductModel.findById('x')).resolves.toBeNull();
  });

  test('findByCode consulta por code', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'p1' }]));
    await ProductModel.findByCode('P001');
    expect(pool.query.mock.calls[0][1]).toEqual(['P001']);
  });

  test('findByEan retorna null para EAN inválido sem consultar', async () => {
    await expect(ProductModel.findByEan('SEM GTIN')).resolves.toBeNull();
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('findByEan consulta para EAN válido', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'p1' }]));
    await ProductModel.findByEan('7890000000017');
    expect(pool.query.mock.calls[0][1]).toEqual(['7890000000017']);
  });

  test('create usa defaults UN e preço 0', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'p1' }]));
    await ProductModel.create({ name: 'Prod' });
    const params = pool.query.mock.calls[0][1];
    expect(params).toContain('UN');
    expect(params).toContain(0);
  });

  test('update ignora campos não permitidos', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'p1' }]));
    await ProductModel.update('p1', { hacking: 1 });
    expect(pool.query.mock.calls[0][0]).toContain('SELECT');
  });

  test('update com unit_price monta UPDATE', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'p1' }]));
    await ProductModel.update('p1', { unit_price: 50 });
    expect(pool.query.mock.calls[0][0]).toContain('UPDATE products SET');
  });
});

// ── CustomerModel ────────────────────────────────────────────────────────────
describe('CustomerModel', () => {
  test('findAll aplica filtros ativo, papel e search', async () => {
    pool.query.mockResolvedValue(rows([]));
    await CustomerModel.findAll({ ativo: true, papel: 'cliente', search: 'abc' });
    const [sql, params] = pool.query.mock.calls[0];
    expect(sql).toContain('WHERE');
    expect(params).toEqual([true, 'cliente', '%abc%']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(CustomerModel.findById('x')).resolves.toBeNull();
  });

  test('create insere apenas colunas presentes', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'c1' }]));
    await CustomerModel.create({ nome: 'Cliente', email: 'c@x.com' });
    expect(pool.query.mock.calls[0][0]).toContain('INSERT INTO customers');
  });

  test('update sem campos válidos cai em findById', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'c1' }]));
    await CustomerModel.update('c1', { invalido: 1 });
    expect(pool.query.mock.calls[0][0]).toContain('SELECT * FROM customers');
  });

  test('update com campo válido monta SET', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'c1' }]));
    await CustomerModel.update('c1', { nome: 'Novo' });
    expect(pool.query.mock.calls[0][0]).toContain('UPDATE customers SET');
  });
});

// ── InvoiceModel ─────────────────────────────────────────────────────────────
describe('InvoiceModel', () => {
  test('findAll filtra por status e supplierId', async () => {
    pool.query.mockResolvedValue(rows([]));
    await InvoiceModel.findAll({ status: 'pending', supplierId: 's1' });
    expect(pool.query.mock.calls[0][1]).toEqual(['pending', 's1']);
  });

  test('findById retorna null quando nota ausente', async () => {
    pool.query.mockResolvedValueOnce(rows([]));
    await expect(InvoiceModel.findById('x')).resolves.toBeNull();
  });

  test('findById agrega items quando nota existe', async () => {
    pool.query
      .mockResolvedValueOnce(rows([{ id: 'inv1' }]))
      .mockResolvedValueOnce(rows([{ id: 'it1' }]));
    const r = await InvoiceModel.findById('inv1');
    expect(r.items).toEqual([{ id: 'it1' }]);
  });

  test('findByChave consulta por chave_acesso', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'inv1' }]));
    await InvoiceModel.findByChave('CHAVE123');
    expect(pool.query.mock.calls[0][1]).toEqual(['CHAVE123']);
  });

  test('create insere nota fiscal', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'inv1' }]));
    await InvoiceModel.create({ numeroNf: '1', supplierId: 's1', dataEmissao: new Date() });
    expect(pool.query.mock.calls[0][0]).toContain('INSERT INTO invoices');
  });

  test('createItem insere item da nota', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'it1' }]));
    await InvoiceModel.createItem({ invoiceId: 'inv1', description: 'X', quantity: 1, unitPrice: 1, total: 1 });
    expect(pool.query.mock.calls[0][0]).toContain('INSERT INTO invoice_items');
  });

  test('updateStatus atualiza status', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'inv1', status: 'confirmed' }]));
    const r = await InvoiceModel.updateStatus('inv1', 'confirmed');
    expect(r.status).toBe('confirmed');
  });

  test('updatePurchaseOrder vincula PO', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'inv1' }]));
    await InvoiceModel.updatePurchaseOrder('inv1', 'po1');
    expect(pool.query.mock.calls[0][1]).toEqual(['po1', 'inv1']);
  });
});

// ── OpportunityModel ─────────────────────────────────────────────────────────
describe('OpportunityModel', () => {
  test('findAll filtra por status, customer e responsavel', async () => {
    pool.query.mockResolvedValue(rows([]));
    await OpportunityModel.findAll({ status: 'proposta', customer_id: 'c1', responsavel_id: 'u1' });
    expect(pool.query.mock.calls[0][1]).toEqual(['proposta', 'c1', 'u1']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(OpportunityModel.findById('x')).resolves.toBeNull();
  });

  test('nextNumero gera código sequencial', async () => {
    pool.query.mockResolvedValue(rows([{ n: 7 }]));
    await expect(OpportunityModel.nextNumero()).resolves.toBe('OPP-00007');
  });

  test('create gera numero e insere', async () => {
    pool.query
      .mockResolvedValueOnce(rows([{ n: 1 }]))
      .mockResolvedValueOnce(rows([{ id: 'opp1' }]));
    const r = await OpportunityModel.create({ customer_id: 'c1', titulo: 'T', valor: 100 });
    expect(r).toEqual({ id: 'opp1' });
  });

  test('update sem campos válidos cai em findById', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'opp1' }]));
    await OpportunityModel.update('opp1', { invalido: 1 });
    expect(pool.query.mock.calls[0][0]).toContain('SELECT');
  });

  test('update com status monta SET', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'opp1' }]));
    await OpportunityModel.update('opp1', { status: 'negociacao' });
    expect(pool.query.mock.calls[0][0]).toContain('UPDATE opportunities SET');
  });
});

// ── ActivityModel ────────────────────────────────────────────────────────────
describe('ActivityModel', () => {
  test('findAll filtra por todos os critérios', async () => {
    pool.query.mockResolvedValue(rows([]));
    await ActivityModel.findAll({ customer_id: 'c1', opportunity_id: 'o1', status: 'pendente', responsavel_id: 'u1' });
    expect(pool.query.mock.calls[0][1]).toEqual(['c1', 'o1', 'pendente', 'u1']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(ActivityModel.findById('x')).resolves.toBeNull();
  });

  test('create insere atividade com status default pendente', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'a1' }]));
    await ActivityModel.create({ tipo: 'ligacao', titulo: 'T', responsavel_id: 'u1' });
    expect(pool.query.mock.calls[0][1]).toContain('pendente');
  });

  test('update sem campos válidos cai em findById', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'a1' }]));
    await ActivityModel.update('a1', { invalido: 1 });
    expect(pool.query.mock.calls[0][0]).toContain('SELECT');
  });

  test('update com status monta SET', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'a1' }]));
    await ActivityModel.update('a1', { status: 'concluido' });
    expect(pool.query.mock.calls[0][0]).toContain('UPDATE activities SET');
  });

  test('delete retorna true quando rowCount > 0', async () => {
    pool.query.mockResolvedValue({ rowCount: 1 });
    await expect(ActivityModel.delete('a1')).resolves.toBe(true);
  });

  test('delete retorna false quando rowCount = 0', async () => {
    pool.query.mockResolvedValue({ rowCount: 0 });
    await expect(ActivityModel.delete('x')).resolves.toBe(false);
  });
});

// ── ContactModel ─────────────────────────────────────────────────────────────
describe('ContactModel', () => {
  test('findByCustomer consulta por customer_id', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'ct1' }]));
    await ContactModel.findByCustomer('c1');
    expect(pool.query.mock.calls[0][1]).toEqual(['c1']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(ContactModel.findById('x')).resolves.toBeNull();
  });

  test('create sem principal não reseta outros contatos', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'ct1' }]));
    await ContactModel.create({ customer_id: 'c1', nome: 'João' });
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  test('create com principal reseta os demais antes de inserir', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'ct1' }]));
    await ContactModel.create({ customer_id: 'c1', nome: 'João', principal: true });
    expect(pool.query).toHaveBeenCalledTimes(2);
    expect(pool.query.mock.calls[0][0]).toContain('UPDATE contacts SET principal = false');
  });

  test('update com principal reseta os demais contatos do cliente', async () => {
    pool.query
      .mockResolvedValueOnce(rows([{ customer_id: 'c1' }]))
      .mockResolvedValueOnce(rows([]))
      .mockResolvedValueOnce(rows([{ id: 'ct1' }]));
    await ContactModel.update('ct1', { principal: true, nome: 'Novo' });
    expect(pool.query.mock.calls[1][0]).toContain('UPDATE contacts SET principal = false');
  });

  test('update sem campos válidos cai em findById', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'ct1' }]));
    await ContactModel.update('ct1', { invalido: 1 });
    expect(pool.query.mock.calls[0][0]).toContain('SELECT * FROM contacts WHERE id');
  });

  test('delete retorna boolean conforme rowCount', async () => {
    pool.query.mockResolvedValue({ rowCount: 1 });
    await expect(ContactModel.delete('ct1')).resolves.toBe(true);
    pool.query.mockResolvedValue({ rowCount: 0 });
    await expect(ContactModel.delete('x')).resolves.toBe(false);
  });
});

// ── UserModel ────────────────────────────────────────────────────────────────
describe('UserModel', () => {
  test('findByEmail filtra somente ativos', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'u1' }]));
    await UserModel.findByEmail('a@x.com');
    expect(pool.query.mock.calls[0][0]).toContain('ativo = true');
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(UserModel.findById('x')).resolves.toBeNull();
  });

  test('create usa perfil default operador', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'u1' }]));
    await UserModel.create({ nome: 'N', email: 'e', senha_hash: 'h' });
    expect(pool.query.mock.calls[0][1]).toContain('operador');
  });

  test('updateLastLogin executa UPDATE', async () => {
    pool.query.mockResolvedValue(rows([]));
    await UserModel.updateLastLogin('u1');
    expect(pool.query.mock.calls[0][0]).toContain('ultimo_login = NOW()');
  });
});

// ── PurchaseOrderModel ───────────────────────────────────────────────────────
describe('PurchaseOrderModel', () => {
  test('canTransitionTo aceita transição válida e rejeita inválida', () => {
    expect(PurchaseOrderModel.canTransitionTo('draft', 'sent')).toBe(true);
    expect(PurchaseOrderModel.canTransitionTo('received', 'sent')).toBe(false);
    expect(PurchaseOrderModel.canTransitionTo('inexistente', 'sent')).toBe(false);
  });

  test('findAll filtra por status e supplierId', async () => {
    pool.query.mockResolvedValue(rows([]));
    await PurchaseOrderModel.findAll({ status: 'draft', supplierId: 's1' });
    expect(pool.query.mock.calls[0][1]).toEqual(['draft', 's1']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValueOnce(rows([]));
    await expect(PurchaseOrderModel.findById('x')).resolves.toBeNull();
  });

  test('findById agrega items', async () => {
    pool.query
      .mockResolvedValueOnce(rows([{ id: 'po1' }]))
      .mockResolvedValueOnce(rows([{ id: 'it1' }]));
    const r = await PurchaseOrderModel.findById('po1');
    expect(r.items).toEqual([{ id: 'it1' }]);
  });

  test('create insere PO', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'po1' }]));
    await PurchaseOrderModel.create({ supplierId: 's1', poNumber: 'PO-1' });
    expect(pool.query.mock.calls[0][0]).toContain('INSERT INTO purchase_orders');
  });

  test('updateTotals atualiza valores', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'po1' }]));
    await PurchaseOrderModel.updateTotals('po1', { subtotal: 100, tax: 10, shippingCost: 0, totalAmount: 110 });
    expect(pool.query.mock.calls[0][1]).toEqual([100, 10, 0, 110, 'po1']);
  });

  test('transition adiciona timestamp para status mapeado', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'po1', status: 'sent' }]));
    await PurchaseOrderModel.transition('po1', 'sent');
    expect(pool.query.mock.calls[0][0]).toContain('sent_at = NOW()');
  });

  test('transition sem timestamp para status partial', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'po1', status: 'partial' }]));
    await PurchaseOrderModel.transition('po1', 'partial');
    expect(pool.query.mock.calls[0][0]).not.toContain('_at = NOW()');
  });

  test('update sem campos válidos cai em findById', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'po1' }]));
    await PurchaseOrderModel.update('po1', { invalido: 1 });
    expect(pool.query.mock.calls[0][0]).toContain('SELECT');
  });

  test('update com notes monta SET', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'po1' }]));
    await PurchaseOrderModel.update('po1', { notes: 'obs' });
    expect(pool.query.mock.calls[0][0]).toContain('UPDATE purchase_orders SET');
  });
});

// ── PurchaseOrderItemModel ───────────────────────────────────────────────────
describe('PurchaseOrderItemModel', () => {
  test('create insere item (sem produto vinculado)', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'it1' }]));
    await PurchaseOrderItemModel.create({ purchaseOrderId: 'po1', description: 'X', quantity: 2, unitPrice: 5 });
    expect(pool.query.mock.calls[0][1]).toEqual(['po1', null, 'X', 2, 5]);
  });

  test('create insere item com product_id quando informado', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'it1' }]));
    await PurchaseOrderItemModel.create({
      purchaseOrderId: 'po1', productId: 'prod-uuid', description: 'X', quantity: 2, unitPrice: 5,
    });
    expect(pool.query.mock.calls[0][1]).toEqual(['po1', 'prod-uuid', 'X', 2, 5]);
  });

  test('findByOrder consulta itens da PO', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'it1' }]));
    await PurchaseOrderItemModel.findByOrder('po1');
    expect(pool.query.mock.calls[0][1]).toEqual(['po1']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(PurchaseOrderItemModel.findById('x')).resolves.toBeNull();
  });

  test('delete executa DELETE', async () => {
    pool.query.mockResolvedValue(rows([]));
    await PurchaseOrderItemModel.delete('it1');
    expect(pool.query.mock.calls[0][0]).toContain('DELETE FROM purchase_order_items');
  });
});

// ── PurchaseReceiptModel ─────────────────────────────────────────────────────
describe('PurchaseReceiptModel', () => {
  test('create insere recebimento', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'r1' }]));
    await PurchaseReceiptModel.create({ purchaseOrderId: 'po1', receiptNumber: 'REC-1' });
    expect(pool.query.mock.calls[0][0]).toContain('INSERT INTO purchase_receipts');
  });

  test('findAll retorna lista', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'r1' }]));
    await expect(PurchaseReceiptModel.findAll()).resolves.toEqual([{ id: 'r1' }]);
  });

  test('findByOrder consulta por PO', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'r1' }]));
    await PurchaseReceiptModel.findByOrder('po1');
    expect(pool.query.mock.calls[0][1]).toEqual(['po1']);
  });

  test('findById retorna null quando ausente', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(PurchaseReceiptModel.findById('x')).resolves.toBeNull();
  });
});

// ── AuditModel ───────────────────────────────────────────────────────────────
describe('AuditModel', () => {
  test('log insere registro de auditoria', async () => {
    pool.query.mockResolvedValue(rows([]));
    await AuditModel.log({ userId: 'u1', action: 'CREATE', entity: 'product', entityId: 'p1', ip: '1.2.3.4' });
    expect(pool.query.mock.calls[0][0]).toContain('INSERT INTO audit_logs');
    expect(pool.query.mock.calls[0][1]).toEqual(['u1', 'CREATE', 'product', 'p1', '1.2.3.4']);
  });

  test('log tolera campos opcionais ausentes', async () => {
    pool.query.mockResolvedValue(rows([]));
    await AuditModel.log({ action: 'LOGIN' });
    expect(pool.query.mock.calls[0][1]).toEqual([null, 'LOGIN', null, null, null]);
  });
});

// ── EstoqueModel ─────────────────────────────────────────────────────────────
describe('EstoqueModel', () => {
  test('inserirMovimentacao usa o executor recebido e parametriza os dados', async () => {
    const executor = { query: jest.fn().mockResolvedValue(rows([{ id: 'mov1' }])) };
    await EstoqueModel.inserirMovimentacao(executor, {
      produtoId: 'p1', tipo: 'entrada', quantidade: 5,
      saldoAntes: 0, saldoDepois: 5, origem: 'nfe', origemId: 'inv1', criadoPor: 7,
    });
    expect(executor.query.mock.calls[0][0]).toContain('INSERT INTO estoque_movimentacoes');
    expect(executor.query.mock.calls[0][1]).toEqual(['p1', 'entrada', 5, 0, 5, 'nfe', 'inv1', null, 7]);
  });

  test('getSaldoAtual retorna número quando o produto existe', async () => {
    pool.query.mockResolvedValue(rows([{ estoque_atual: '12.5' }]));
    await expect(EstoqueModel.getSaldoAtual('p1')).resolves.toBe(12.5);
  });

  test('getSaldoAtual retorna null quando o produto não existe', async () => {
    pool.query.mockResolvedValue(rows([]));
    await expect(EstoqueModel.getSaldoAtual('x')).resolves.toBeNull();
  });

  test('ajustarSaldoProduto soma o delta via UPDATE parametrizado', async () => {
    const executor = { query: jest.fn().mockResolvedValue(rows([{ estoque_atual: '8' }])) };
    await EstoqueModel.ajustarSaldoProduto(executor, 'p1', -2);
    expect(executor.query.mock.calls[0][0]).toContain('UPDATE products');
    expect(executor.query.mock.calls[0][1]).toEqual([-2, 'p1']);
  });

  test('getMovimentacoes sem filtros não inclui WHERE', async () => {
    pool.query.mockResolvedValue(rows([]));
    await EstoqueModel.getMovimentacoes();
    expect(pool.query.mock.calls[0][0]).not.toContain('WHERE');
  });

  test('getMovimentacoes aplica todos os filtros parametrizados', async () => {
    pool.query.mockResolvedValue(rows([]));
    await EstoqueModel.getMovimentacoes({
      produto_id: 'p1', tipo: 'saida', origem: 'pedido', inicio: '2026-01-01', fim: '2026-12-31',
    });
    expect(pool.query.mock.calls[0][0]).toContain('WHERE');
    expect(pool.query.mock.calls[0][1]).toEqual(['p1', 'saida', 'pedido', '2026-01-01', '2026-12-31']);
  });

  test('getAlertasEstoqueMinimo consulta produtos abaixo do mínimo', async () => {
    pool.query.mockResolvedValue(rows([{ id: 'p1' }]));
    const r = await EstoqueModel.getAlertasEstoqueMinimo();
    expect(pool.query.mock.calls[0][0]).toContain('estoque_atual <= estoque_minimo');
    expect(r).toEqual([{ id: 'p1' }]);
  });
});
