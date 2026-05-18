import api from './api';

const BASE = '/api/activities';

const ActivityService = {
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

  async concluir(id) {
    const { data } = await api.post(`${BASE}/${id}/concluir`);
    return data;
  },

  async deletar(id) {
    const { data } = await api.delete(`${BASE}/${id}`);
    return data;
  },
};

export default ActivityService;
