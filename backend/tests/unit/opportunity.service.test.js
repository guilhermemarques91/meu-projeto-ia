const svc = require('../../services/opportunity.service');
const OpportunityModel = require('../../models/opportunity.model');

jest.mock('../../models/opportunity.model');

const mockOpp = { id: 'opp-1', titulo: 'Oportunidade A', customer_id: 'cli-1', status: 'prospeccao' };

beforeEach(() => jest.clearAllMocks());

describe('opportunity.service - listar', () => {
  test('retorna lista filtrada por cliente', async () => {
    OpportunityModel.findAll.mockResolvedValue([mockOpp]);
    const result = await svc.listar({ customer_id: 'cli-1' });
    expect(result).toEqual([mockOpp]);
    expect(OpportunityModel.findAll).toHaveBeenCalledWith({ customer_id: 'cli-1' });
  });
});

describe('opportunity.service - buscarPorId', () => {
  test('retorna oportunidade existente', async () => {
    OpportunityModel.findById.mockResolvedValue(mockOpp);
    await expect(svc.buscarPorId('opp-1')).resolves.toEqual(mockOpp);
  });

  test('lança 404 para oportunidade inexistente', async () => {
    OpportunityModel.findById.mockResolvedValue(null);
    await expect(svc.buscarPorId('nao-existe'))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('opportunity.service - criar', () => {
  test('cria oportunidade válida com criado_por', async () => {
    OpportunityModel.create.mockResolvedValue(mockOpp);
    await svc.criar({ titulo: 'Oportunidade A', customer_id: 'cli-1' }, 'user-1');
    expect(OpportunityModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ criado_por: 'user-1', customer_id: 'cli-1' })
    );
  });

  test('lança 400 quando titulo ausente', async () => {
    await expect(svc.criar({ customer_id: 'cli-1' }, 'user-1'))
      .rejects.toMatchObject({ status: 400, message: 'Título é obrigatório' });
  });

  test('lança 400 quando customer_id ausente', async () => {
    await expect(svc.criar({ titulo: 'X' }, 'user-1'))
      .rejects.toMatchObject({ status: 400, message: 'Cliente é obrigatório' });
  });
});

describe('opportunity.service - atualizar / transições', () => {
  test('permite transição válida prospeccao → negociacao', async () => {
    OpportunityModel.findById.mockResolvedValue({ ...mockOpp, status: 'prospeccao' });
    OpportunityModel.update.mockResolvedValue({ ...mockOpp, status: 'negociacao' });
    const result = await svc.atualizar('opp-1', { status: 'negociacao' });
    expect(result.status).toBe('negociacao');
  });

  test('rejeita transição inválida prospeccao → fechado_ganho com 422', async () => {
    OpportunityModel.findById.mockResolvedValue({ ...mockOpp, status: 'prospeccao' });
    await expect(svc.atualizar('opp-1', { status: 'fechado_ganho' }))
      .rejects.toMatchObject({ status: 422 });
    expect(OpportunityModel.update).not.toHaveBeenCalled();
  });

  test('rejeita transição a partir de estado terminal (fechado_ganho)', async () => {
    OpportunityModel.findById.mockResolvedValue({ ...mockOpp, status: 'fechado_ganho' });
    await expect(svc.atualizar('opp-1', { status: 'negociacao' }))
      .rejects.toMatchObject({ status: 422 });
  });

  test('atualização sem mudança de status não valida transição', async () => {
    OpportunityModel.findById.mockResolvedValue({ ...mockOpp, status: 'prospeccao' });
    OpportunityModel.update.mockResolvedValue({ ...mockOpp, titulo: 'Novo' });
    await expect(svc.atualizar('opp-1', { titulo: 'Novo' })).resolves.toBeDefined();
  });

  test('moverStatus delega para atualizar', async () => {
    OpportunityModel.findById.mockResolvedValue({ ...mockOpp, status: 'prospeccao' });
    OpportunityModel.update.mockResolvedValue({ ...mockOpp, status: 'cancelado' });
    const result = await svc.moverStatus('opp-1', 'cancelado');
    expect(result.status).toBe('cancelado');
  });
});
