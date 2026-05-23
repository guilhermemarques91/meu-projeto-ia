const svc = require('../../services/customer.service');
const CustomerModel = require('../../models/customer.model');

jest.mock('../../models/customer.model');

const mockCustomer = { id: 'cli-1', nome: 'Cliente Teste', cpf_cnpj: '12345678000190' };

beforeEach(() => jest.clearAllMocks());

describe('customer.service - listar', () => {
  test('retorna lista de clientes', async () => {
    CustomerModel.findAll.mockResolvedValue([mockCustomer]);
    await expect(svc.listar({ ativo: true })).resolves.toEqual([mockCustomer]);
    expect(CustomerModel.findAll).toHaveBeenCalledWith({ ativo: true });
  });
});

describe('customer.service - buscarPorId', () => {
  test('retorna cliente existente', async () => {
    CustomerModel.findById.mockResolvedValue(mockCustomer);
    await expect(svc.buscarPorId('cli-1')).resolves.toEqual(mockCustomer);
  });

  test('lança 404 para cliente inexistente', async () => {
    CustomerModel.findById.mockResolvedValue(null);
    await expect(svc.buscarPorId('nao-existe'))
      .rejects.toMatchObject({ status: 404, message: 'Cliente não encontrado' });
  });
});

describe('customer.service - criar', () => {
  test('cria cliente com nome válido', async () => {
    CustomerModel.create.mockResolvedValue(mockCustomer);
    await expect(svc.criar({ nome: 'Cliente Teste' })).resolves.toEqual(mockCustomer);
  });

  test('lança 400 quando nome ausente', async () => {
    await expect(svc.criar({}))
      .rejects.toMatchObject({ status: 400, message: 'Nome é obrigatório' });
    expect(CustomerModel.create).not.toHaveBeenCalled();
  });
});

describe('customer.service - atualizar', () => {
  test('atualiza cliente existente', async () => {
    CustomerModel.findById.mockResolvedValue(mockCustomer);
    CustomerModel.update.mockResolvedValue({ ...mockCustomer, nome: 'Novo Nome' });
    const result = await svc.atualizar('cli-1', { nome: 'Novo Nome' });
    expect(result.nome).toBe('Novo Nome');
  });

  test('lança 404 ao atualizar cliente inexistente', async () => {
    CustomerModel.findById.mockResolvedValue(null);
    await expect(svc.atualizar('nao-existe', { nome: 'X' }))
      .rejects.toMatchObject({ status: 404 });
    expect(CustomerModel.update).not.toHaveBeenCalled();
  });
});
