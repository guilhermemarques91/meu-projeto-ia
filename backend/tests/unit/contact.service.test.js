const svc = require('../../services/contact.service');
const ContactModel = require('../../models/contact.model');
const CustomerModel = require('../../models/customer.model');

jest.mock('../../models/contact.model');
jest.mock('../../models/customer.model');

const mockContact = { id: 'ct-1', nome: 'João', customer_id: 'cli-1' };
const mockCustomer = { id: 'cli-1', nome: 'Cliente' };

beforeEach(() => jest.clearAllMocks());

describe('contact.service - listarPorCliente', () => {
  test('retorna contatos do cliente existente', async () => {
    CustomerModel.findById.mockResolvedValue(mockCustomer);
    ContactModel.findByCustomer.mockResolvedValue([mockContact]);
    await expect(svc.listarPorCliente('cli-1')).resolves.toEqual([mockContact]);
  });

  test('lança 404 quando cliente não existe', async () => {
    CustomerModel.findById.mockResolvedValue(null);
    await expect(svc.listarPorCliente('nao-existe'))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('contact.service - buscarPorId', () => {
  test('retorna contato existente', async () => {
    ContactModel.findById.mockResolvedValue(mockContact);
    await expect(svc.buscarPorId('ct-1')).resolves.toEqual(mockContact);
  });

  test('lança 404 para contato inexistente', async () => {
    ContactModel.findById.mockResolvedValue(null);
    await expect(svc.buscarPorId('nao-existe')).rejects.toMatchObject({ status: 404 });
  });
});

describe('contact.service - criar', () => {
  test('cria contato com nome válido e cliente existente', async () => {
    CustomerModel.findById.mockResolvedValue(mockCustomer);
    ContactModel.create.mockResolvedValue(mockContact);
    await expect(svc.criar({ nome: 'João', customer_id: 'cli-1' })).resolves.toEqual(mockContact);
  });

  test('lança 400 quando nome ausente', async () => {
    await expect(svc.criar({ customer_id: 'cli-1' }))
      .rejects.toMatchObject({ status: 400, message: 'Nome é obrigatório' });
  });

  test('lança 404 quando cliente não existe', async () => {
    CustomerModel.findById.mockResolvedValue(null);
    await expect(svc.criar({ nome: 'João', customer_id: 'nao-existe' }))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('contact.service - atualizar / deletar', () => {
  test('atualiza contato existente', async () => {
    ContactModel.findById.mockResolvedValue(mockContact);
    ContactModel.update.mockResolvedValue({ ...mockContact, nome: 'Novo' });
    await expect(svc.atualizar('ct-1', { nome: 'Novo' })).resolves.toMatchObject({ nome: 'Novo' });
  });

  test('atualizar lança 404 para contato inexistente', async () => {
    ContactModel.findById.mockResolvedValue(null);
    await expect(svc.atualizar('nao-existe', {})).rejects.toMatchObject({ status: 404 });
  });

  test('deletar remove contato existente', async () => {
    ContactModel.delete.mockResolvedValue(true);
    await expect(svc.deletar('ct-1')).resolves.toBeUndefined();
  });

  test('deletar lança 404 quando contato não existe', async () => {
    ContactModel.delete.mockResolvedValue(false);
    await expect(svc.deletar('nao-existe')).rejects.toMatchObject({ status: 404 });
  });
});
