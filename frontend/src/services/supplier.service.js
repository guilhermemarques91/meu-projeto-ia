import api from './api';

const BASE = '/api/suppliers';

const SupplierService = {
  async listar() {
    const { data } = await api.get(BASE);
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
};

export default SupplierService;
