import api from './api';

const BASE = '/api/customers';

const CustomerService = {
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

  async listarContatos(customerId) {
    const { data } = await api.get(`${BASE}/${customerId}/contacts`);
    return data;
  },

  async criarContato(customerId, payload) {
    const { data } = await api.post(`${BASE}/${customerId}/contacts`, payload);
    return data;
  },

  async deletarContato(contactId) {
    const { data } = await api.delete(`${BASE}/contacts/${contactId}`);
    return data;
  },
};

export default CustomerService;
