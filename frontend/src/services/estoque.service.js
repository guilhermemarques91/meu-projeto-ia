import api from './api';

const BASE = '/api/estoque';

const EstoqueService = {
  getSaldo:       (produtoId)    => api.get(`${BASE}/saldo`, { params: { produto_id: produtoId } }),
  getMovimentacoes:(filtros = {})=> api.get(`${BASE}/movimentacoes`, { params: filtros }),
  getAlertas:     ()            => api.get(`${BASE}/alertas`),
  ajustarEstoque: (dados)       => api.post(`${BASE}/ajuste`, dados),
};

export default EstoqueService;
