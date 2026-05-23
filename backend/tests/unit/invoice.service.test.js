// Preserva parseNfe/formatCnpj reais; mocka apenas os models de persistência.
jest.mock('../../models/invoice.model');
jest.mock('../../models/supplier.model');
jest.mock('../../models/product.model');
// confirmarNfe delega a entrada de estoque ao estoque.service — mockado para
// não tocar o banco real (entradaNfe abre uma conexão pg).
jest.mock('../../services/estoque.service');

const svc = require('../../services/invoice.service');
const nfeService = require('../../services/nfe.service');
const InvoiceModel = require('../../models/invoice.model');
const SupplierModel = require('../../models/supplier.model');
const ProductModel = require('../../models/product.model');
const estoqueService = require('../../services/estoque.service');

const xmlNfe = `<NFe>
  <infNFe Id="NFe35200114200166000187550010000000099123456789">
    <ide><nNF>99</nNF><serie>1</serie><dhEmi>2026-05-20T10:00:00-03:00</dhEmi></ide>
    <emit><CNPJ>14200166000187</CNPJ><xNome>Fornecedor Teste</xNome></emit>
    <det><prod>
      <cProd>SUP-01</cProd><cEAN>7890000000017</cEAN><NCM>21069090</NCM>
      <xProd>Produto NFe</xProd><uCom>UN</uCom><qCom>3</qCom>
      <vUnCom>10</vUnCom><vProd>30</vProd><CFOP>5102</CFOP>
    </prod></det>
    <total><ICMSTot><vProd>30</vProd><vNF>30</vNF></ICMSTot></total>
  </infNFe>
</NFe>`;

const mockSupplier = { id: 'sup-1', nome: 'Fornecedor Teste' };
const mockInvoice = { id: 'inv-1', numero_nf: '99', items: [] };

beforeEach(() => jest.clearAllMocks());

describe('invoice.service - previewXml', () => {
  test('retorna preview estruturado equivalente ao parseNfe do XML', async () => {
    const preview = await svc.previewXml(xmlNfe);
    // previewXml delega para nfeService.parseNfe — confirma equivalência da saída.
    expect(preview).toEqual(nfeService.parseNfe(xmlNfe));
    expect(preview.numeroNf).toBe('99');
    expect(preview.fornecedor.nome).toBe('Fornecedor Teste');
    expect(preview.itens).toHaveLength(1);
  });

  test('previewXml propaga erro 400 de XML inválido', async () => {
    await expect(svc.previewXml('<root/>')).rejects.toMatchObject({ status: 400 });
  });
});

describe('invoice.service - importarNfe', () => {
  test('lança 400 quando xmlContent ausente', async () => {
    await expect(svc.importarNfe('user-1', {}))
      .rejects.toMatchObject({ status: 400, message: 'xmlContent obrigatório' });
  });

  test('rejeita chave de acesso duplicada com 409', async () => {
    InvoiceModel.findByChave.mockResolvedValue({ id: 'inv-existente' });
    await expect(svc.importarNfe('user-1', { xmlContent: xmlNfe }))
      .rejects.toMatchObject({ status: 409 });
  });

  test('cria fornecedor automaticamente quando não existe', async () => {
    InvoiceModel.findByChave.mockResolvedValue(null);
    SupplierModel.findByCnpj.mockResolvedValue(null);
    SupplierModel.create.mockResolvedValue(mockSupplier);
    InvoiceModel.create.mockResolvedValue(mockInvoice);
    ProductModel.findByEan.mockResolvedValue(null);
    ProductModel.findByCode.mockResolvedValue(null);
    ProductModel.create.mockResolvedValue({ id: 'prod-novo' });
    InvoiceModel.createItem.mockResolvedValue({});
    InvoiceModel.findById.mockResolvedValue(mockInvoice);

    await svc.importarNfe('user-1', { xmlContent: xmlNfe });

    expect(SupplierModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Fornecedor Teste' })
    );
  });

  test('vincula produto existente por EAN sem criar produto novo', async () => {
    InvoiceModel.findByChave.mockResolvedValue(null);
    SupplierModel.findByCnpj.mockResolvedValue(mockSupplier);
    InvoiceModel.create.mockResolvedValue(mockInvoice);
    ProductModel.findByEan.mockResolvedValue({ id: 'prod-existente' });
    InvoiceModel.createItem.mockResolvedValue({});
    InvoiceModel.findById.mockResolvedValue(mockInvoice);

    await svc.importarNfe('user-1', { xmlContent: xmlNfe });

    expect(ProductModel.create).not.toHaveBeenCalled();
    expect(ProductModel.update).toHaveBeenCalledWith('prod-existente', { unit_price: 10 });
    expect(InvoiceModel.createItem).toHaveBeenCalledWith(
      expect.objectContaining({ productId: 'prod-existente' })
    );
  });

  test('cria produto novo quando não encontrado por EAN nem código', async () => {
    InvoiceModel.findByChave.mockResolvedValue(null);
    SupplierModel.findByCnpj.mockResolvedValue(mockSupplier);
    InvoiceModel.create.mockResolvedValue(mockInvoice);
    ProductModel.findByEan.mockResolvedValue(null);
    ProductModel.findByCode.mockResolvedValue(null);
    ProductModel.create.mockResolvedValue({ id: 'prod-novo' });
    InvoiceModel.createItem.mockResolvedValue({});
    InvoiceModel.findById.mockResolvedValue(mockInvoice);

    await svc.importarNfe('user-1', { xmlContent: xmlNfe });

    expect(ProductModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Produto NFe', supplierId: 'sup-1' })
    );
    expect(InvoiceModel.createItem).toHaveBeenCalledWith(
      expect.objectContaining({ productId: 'prod-novo' })
    );
  });
});

describe('invoice.service - getInvoices / getInvoiceById', () => {
  test('getInvoices retorna lista', async () => {
    InvoiceModel.findAll.mockResolvedValue([mockInvoice]);
    await expect(svc.getInvoices({})).resolves.toEqual([mockInvoice]);
  });

  test('getInvoiceById lança 404 para nota inexistente', async () => {
    InvoiceModel.findById.mockResolvedValue(null);
    await expect(svc.getInvoiceById('nao-existe'))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('invoice.service - confirmarNfe', () => {
  test('confirma nota pendente e dispara entrada de estoque', async () => {
    InvoiceModel.findById.mockResolvedValue({ id: 'inv-1', status: 'pending' });
    InvoiceModel.updateStatus.mockResolvedValue({ id: 'inv-1', status: 'confirmed' });
    estoqueService.entradaNfe.mockResolvedValue({ invoiceId: 'inv-1', itensProcessados: 0 });
    const result = await svc.confirmarNfe('inv-1', 7);
    expect(result.status).toBe('confirmed');
    expect(InvoiceModel.updateStatus).toHaveBeenCalledWith('inv-1', 'confirmed');
    expect(estoqueService.entradaNfe).toHaveBeenCalledWith('inv-1', 7);
  });

  test('rejeita nota que não está em status pending', async () => {
    InvoiceModel.findById.mockResolvedValue({ id: 'inv-1', status: 'confirmed' });
    await expect(svc.confirmarNfe('inv-1'))
      .rejects.toMatchObject({ status: 400 });
  });

  test('lança 404 para nota inexistente', async () => {
    InvoiceModel.findById.mockResolvedValue(null);
    await expect(svc.confirmarNfe('nao-existe')).rejects.toMatchObject({ status: 404 });
  });
});

describe('invoice.service - cancelarNfe', () => {
  test('cancela nota pendente', async () => {
    InvoiceModel.findById.mockResolvedValue({ id: 'inv-1', status: 'pending' });
    InvoiceModel.updateStatus.mockResolvedValue({ id: 'inv-1', status: 'cancelled' });
    const result = await svc.cancelarNfe('inv-1');
    expect(result.status).toBe('cancelled');
  });

  test('rejeita nota já confirmada', async () => {
    InvoiceModel.findById.mockResolvedValue({ id: 'inv-1', status: 'confirmed' });
    await expect(svc.cancelarNfe('inv-1'))
      .rejects.toMatchObject({ status: 400, message: 'Nota já confirmada não pode ser cancelada' });
  });
});
