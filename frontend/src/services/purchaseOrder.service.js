import api from './api';

const BASE = '/api/purchase-orders';

const PurchaseOrderService = {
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

  async adicionarItem(id, item) {
    const { data } = await api.post(`${BASE}/${id}/items`, item);
    return data;
  },

  async removerItem(id, itemId) {
    const { data } = await api.delete(`${BASE}/${id}/items/${itemId}`);
    return data;
  },

  async enviar(id)    { const { data } = await api.post(`${BASE}/${id}/send`);    return data; },
  async confirmar(id) { const { data } = await api.post(`${BASE}/${id}/confirm`); return data; },
  async receber(id)   { const { data } = await api.post(`${BASE}/${id}/receive`); return data; },
  async cancelar(id)  { const { data } = await api.post(`${BASE}/${id}/cancel`);  return data; },
};

export default PurchaseOrderService;
