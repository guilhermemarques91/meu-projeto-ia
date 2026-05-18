import api from './api';

const BASE = '/api/opportunities';

const OpportunityService = {
  async listar(filtros = {}) {
    const params = new URLSearchParams(filtros).toString();
    const { data } = await api.get(`${BASE}${params ? `?${params}` : ''}`);
    return data;
  },

  async buscarPorId(id) {
    const { data } = await api.get(`${BASE}/${id}`);
    return data;
  },

  async criar(payload) {
    const { data } = await api.post(BASE, payload);
    return data;
  },

  async atualizar(id, payload) {
    const { data } = await api.put(`${BASE}/${id}`, payload);
    return data;
  },

  async moverStatus(id, status) {
    const { data } = await api.post(`${BASE}/${id}/status`, { status });
    return data;
  },
};

export default OpportunityService;
