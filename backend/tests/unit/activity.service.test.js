const svc = require('../../services/activity.service');
const ActivityModel = require('../../models/activity.model');

jest.mock('../../models/activity.model');

const mockActivity = { id: 'act-1', titulo: 'Ligar para cliente', tipo: 'ligacao', status: 'pendente' };

beforeEach(() => jest.clearAllMocks());

describe('activity.service - listar', () => {
  test('retorna lista filtrada por cliente', async () => {
    ActivityModel.findAll.mockResolvedValue([mockActivity]);
    const result = await svc.listar({ customer_id: 'cli-1' });
    expect(result).toEqual([mockActivity]);
    expect(ActivityModel.findAll).toHaveBeenCalledWith({ customer_id: 'cli-1' });
  });
});

describe('activity.service - buscarPorId', () => {
  test('retorna atividade existente', async () => {
    ActivityModel.findById.mockResolvedValue(mockActivity);
    await expect(svc.buscarPorId('act-1')).resolves.toEqual(mockActivity);
  });

  test('lança 404 para atividade inexistente', async () => {
    ActivityModel.findById.mockResolvedValue(null);
    await expect(svc.buscarPorId('nao-existe'))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('activity.service - criar', () => {
  test('cria atividade válida usando userId como responsavel padrão', async () => {
    ActivityModel.create.mockResolvedValue(mockActivity);
    await svc.criar({ titulo: 'Ligar', tipo: 'ligacao' }, 'user-1');
    expect(ActivityModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ responsavel_id: 'user-1' })
    );
  });

  test('preserva responsavel_id explícito quando informado', async () => {
    ActivityModel.create.mockResolvedValue(mockActivity);
    await svc.criar({ titulo: 'Ligar', tipo: 'ligacao', responsavel_id: 'user-9' }, 'user-1');
    expect(ActivityModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ responsavel_id: 'user-9' })
    );
  });

  test('lança 400 quando titulo ausente', async () => {
    await expect(svc.criar({ tipo: 'ligacao' }, 'user-1'))
      .rejects.toMatchObject({ status: 400, message: 'Título é obrigatório' });
  });

  test('lança 400 quando tipo ausente', async () => {
    await expect(svc.criar({ titulo: 'X' }, 'user-1'))
      .rejects.toMatchObject({ status: 400, message: 'Tipo é obrigatório' });
  });
});

describe('activity.service - atualizar / concluir', () => {
  test('atualiza atividade existente', async () => {
    ActivityModel.findById.mockResolvedValue(mockActivity);
    ActivityModel.update.mockResolvedValue({ ...mockActivity, titulo: 'Novo' });
    const result = await svc.atualizar('act-1', { titulo: 'Novo' });
    expect(result.titulo).toBe('Novo');
  });

  test('preenche data_conclusao ao mudar status para concluido', async () => {
    ActivityModel.findById.mockResolvedValue(mockActivity);
    ActivityModel.update.mockResolvedValue(mockActivity);
    await svc.atualizar('act-1', { status: 'concluido' });
    expect(ActivityModel.update).toHaveBeenCalledWith(
      'act-1',
      expect.objectContaining({ status: 'concluido', data_conclusao: expect.any(String) })
    );
  });

  test('atualizar lança 404 para atividade inexistente', async () => {
    ActivityModel.findById.mockResolvedValue(null);
    await expect(svc.atualizar('nao-existe', { titulo: 'X' }))
      .rejects.toMatchObject({ status: 404 });
  });

  test('concluir define status concluido e data_conclusao', async () => {
    ActivityModel.findById.mockResolvedValue(mockActivity);
    ActivityModel.update.mockResolvedValue({ ...mockActivity, status: 'concluido' });
    const result = await svc.concluir('act-1');
    expect(result.status).toBe('concluido');
  });
});

describe('activity.service - deletar', () => {
  test('remove atividade existente', async () => {
    ActivityModel.delete.mockResolvedValue(true);
    await expect(svc.deletar('act-1')).resolves.toBeUndefined();
  });

  test('lança 404 quando atividade não existe', async () => {
    ActivityModel.delete.mockResolvedValue(false);
    await expect(svc.deletar('nao-existe'))
      .rejects.toMatchObject({ status: 404 });
  });
});
