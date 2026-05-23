const svc = require('../../services/product.service');
const ProductModel = require('../../models/product.model');
const SupplierModel = require('../../models/supplier.model');

jest.mock('../../models/product.model');
jest.mock('../../models/supplier.model');

const mockProduct = { id: 'prod-1', name: 'Produto A', code: 'P001', unit_price: 10 };

beforeEach(() => jest.clearAllMocks());

describe('product.service - getProducts', () => {
  test('retorna lista de produtos', async () => {
    ProductModel.findAll.mockResolvedValue([mockProduct]);
    const result = await svc.getProducts({ ativo: true });
    expect(result).toEqual([mockProduct]);
    expect(ProductModel.findAll).toHaveBeenCalledWith({ ativo: true });
  });
});

describe('product.service - getProductById', () => {
  test('retorna produto existente', async () => {
    ProductModel.findById.mockResolvedValue(mockProduct);
    await expect(svc.getProductById('prod-1')).resolves.toEqual(mockProduct);
  });

  test('lança 404 para produto inexistente', async () => {
    ProductModel.findById.mockResolvedValue(null);
    await expect(svc.getProductById('nao-existe'))
      .rejects.toMatchObject({ status: 404, message: 'Produto não encontrado' });
  });
});

describe('product.service - createProduct', () => {
  test('cria produto com dados válidos', async () => {
    ProductModel.create.mockResolvedValue(mockProduct);
    const result = await svc.createProduct({ name: 'Produto A' });
    expect(result).toEqual(mockProduct);
    expect(ProductModel.create).toHaveBeenCalled();
  });

  test('lança 400 quando name ausente', async () => {
    await expect(svc.createProduct({}))
      .rejects.toMatchObject({ status: 400, message: 'name obrigatório' });
    expect(ProductModel.create).not.toHaveBeenCalled();
  });

  test('lança 404 quando supplierId não existe', async () => {
    SupplierModel.findById.mockResolvedValue(null);
    await expect(svc.createProduct({ name: 'X', supplierId: 'sup-x' }))
      .rejects.toMatchObject({ status: 404, message: 'Fornecedor não encontrado' });
  });

  test('aceita supplierId existente', async () => {
    SupplierModel.findById.mockResolvedValue({ id: 'sup-1' });
    ProductModel.create.mockResolvedValue(mockProduct);
    await expect(svc.createProduct({ name: 'X', supplierId: 'sup-1' })).resolves.toEqual(mockProduct);
  });

  test('bloqueia código duplicado com 409', async () => {
    ProductModel.findByCode.mockResolvedValue(mockProduct);
    await expect(svc.createProduct({ name: 'X', code: 'P001' }))
      .rejects.toMatchObject({ status: 409, message: 'Código já cadastrado' });
  });
});

describe('product.service - updateProduct', () => {
  test('lança 404 para produto inexistente', async () => {
    ProductModel.findById.mockResolvedValue(null);
    await expect(svc.updateProduct('nao-existe', { name: 'X' }))
      .rejects.toMatchObject({ status: 404 });
  });

  test('mapeia campos camelCase para snake_case e ignora undefined', async () => {
    ProductModel.findById.mockResolvedValue(mockProduct);
    ProductModel.update.mockResolvedValue({ ...mockProduct, unit_price: 99 });

    await svc.updateProduct('prod-1', { unitPrice: 99, supplierId: 'sup-1' });

    expect(ProductModel.update).toHaveBeenCalledWith('prod-1', {
      unit_price: 99,
      supplier_id: 'sup-1',
    });
  });
});
