// Mocka o model de persistência e o pool pg — nenhum teste toca o banco real.
jest.mock('../../models/estoque.model');
jest.mock('../../config/database');

const svc = require('../../services/estoque.service');
const EstoqueModel = require('../../models/estoque.model');
const pool = require('../../config/database');

// Client de transação fake: responde a BEGIN/COMMIT/ROLLBACK e ao
// SELECT ... FOR UPDATE (saldo) e ao SELECT invoice_items.
function criarClientFake({ saldo = 0, invoiceItems = [] } = {}) {
  const client = {
    saldo,
    invoiceItems,
    query: jest.fn(async (sql) => {
      if (/FOR UPDATE/.test(sql))            return { rows: [{ estoque_atual: client.saldo }] };
      if (/FROM invoice_items/.test(sql))    return { rows: client.invoiceItems };
      return { rows: [] }; // BEGIN / COMMIT / ROLLBACK
    }),
    release: jest.fn(),
  };
  return client;
}

beforeEach(() => {
  jest.clearAllMocks();
  EstoqueModel.inserirMovimentacao.mockResolvedValue({});
  EstoqueModel.ajustarSaldoProduto.mockResolvedValue({ estoque_atual: 0 });
});

describe('estoque.service - getSaldo', () => {
  test('retorna número do saldo atual', async () => {
    EstoqueModel.getSaldoAtual.mockResolvedValue(42);
    await expect(svc.getSaldo('prod-1')).resolves.toBe(42);
  });

  test('retorna 0 para produto sem histórico de movimentação', async () => {
    EstoqueModel.getSaldoAtual.mockResolvedValue(0);
    await expect(svc.getSaldo('prod-1')).resolves.toBe(0);
  });

  test('lança 404 quando produto não existe', async () => {
    EstoqueModel.getSaldoAtual.mockResolvedValue(null);
    await expect(svc.getSaldo('nao-existe')).rejects.toMatchObject({ status: 404 });
  });
});

describe('estoque.service - entradaNfe', () => {
  test('insere uma movimentação de entrada para cada item da NF-e', async () => {
    const client = criarClientFake({
      saldo: 10,
      invoiceItems: [
        { product_id: 'prod-1', quantity: '5' },
        { product_id: 'prod-2', quantity: '3' },
      ],
    });
    pool.connect.mockResolvedValue(client);

    const result = await svc.entradaNfe('inv-1', 7);

    expect(EstoqueModel.inserirMovimentacao).toHaveBeenCalledTimes(2);
    expect(EstoqueModel.inserirMovimentacao).toHaveBeenCalledWith(
      client,
      expect.objectContaining({ tipo: 'entrada', origem: 'nfe', origemId: 'inv-1', criadoPor: 7 })
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(result).toEqual({ invoiceId: 'inv-1', itensProcessados: 2 });
  });

  test('faz rollback quando a atualização do produto falha', async () => {
    const client = criarClientFake({
      saldo: 10,
      invoiceItems: [{ product_id: 'prod-1', quantity: '5' }],
    });
    pool.connect.mockResolvedValue(client);
    EstoqueModel.ajustarSaldoProduto.mockRejectedValue(new Error('falha no UPDATE'));

    await expect(svc.entradaNfe('inv-1', 7)).rejects.toThrow('falha no UPDATE');
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(client.query).not.toHaveBeenCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalled();
  });
});

describe('estoque.service - baixaPedido', () => {
  test('cria movimentações do tipo saida', async () => {
    const client = criarClientFake({ saldo: 20 });
    pool.connect.mockResolvedValue(client);

    await svc.baixaPedido('ped-1', [{ produto_id: 'prod-1', quantidade: 4 }]);

    expect(EstoqueModel.inserirMovimentacao).toHaveBeenCalledWith(
      client,
      expect.objectContaining({ tipo: 'saida', origem: 'pedido', quantidade: 4 })
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  test('lança 400 quando itens ausentes ou vazios', async () => {
    await expect(svc.baixaPedido('ped-1', [])).rejects.toMatchObject({ status: 400 });
  });
});

describe('estoque.service - ajustarEstoque', () => {
  test('quantidade positiva gera movimentação tipo ajuste', async () => {
    const client = criarClientFake({ saldo: 5 });
    pool.connect.mockResolvedValue(client);

    const result = await svc.ajustarEstoque('prod-1', 10, 'inventário', 7);

    expect(EstoqueModel.inserirMovimentacao).toHaveBeenCalledWith(
      client,
      expect.objectContaining({ tipo: 'ajuste', quantidade: 10, criadoPor: 7 })
    );
    expect(result).toMatchObject({ tipo: 'ajuste', saldoDepois: 15 });
  });

  test('quantidade negativa gera movimentação tipo perda', async () => {
    const client = criarClientFake({ saldo: 5 });
    pool.connect.mockResolvedValue(client);

    const result = await svc.ajustarEstoque('prod-1', -2, 'quebra', 7);

    expect(EstoqueModel.inserirMovimentacao).toHaveBeenCalledWith(
      client,
      expect.objectContaining({ tipo: 'perda', quantidade: 2 })
    );
    expect(result).toMatchObject({ tipo: 'perda', saldoDepois: 3 });
  });

  test('lança 400 quando quantidade é zero', async () => {
    await expect(svc.ajustarEstoque('prod-1', 0, '', 7)).rejects.toMatchObject({ status: 400 });
  });
});

describe('estoque.service - getAlertasEstoqueMinimo', () => {
  test('retorna a lista de produtos abaixo do mínimo', async () => {
    const alertas = [{ id: 'prod-1', estoque_atual: 1, estoque_minimo: 5 }];
    EstoqueModel.getAlertasEstoqueMinimo.mockResolvedValue(alertas);
    await expect(svc.getAlertasEstoqueMinimo()).resolves.toEqual(alertas);
  });
});

describe('estoque.service - getMovimentacoes', () => {
  test('repassa filtros ao model e retorna a lista', async () => {
    const movs = [{ id: 'mov-1', tipo: 'entrada' }];
    EstoqueModel.getMovimentacoes.mockResolvedValue(movs);
    await expect(svc.getMovimentacoes({ tipo: 'entrada' })).resolves.toEqual(movs);
    expect(EstoqueModel.getMovimentacoes).toHaveBeenCalledWith({ tipo: 'entrada' });
  });
});
