import api from './api';

const BASE = '/api/products';

const ProductService = {
  listar:     (filtros = {}) => api.get(BASE, { params: filtros }),
  buscarPorId:(id)           => api.get(`${BASE}/${id}`),
  criar:      (payload)      => api.post(BASE, payload),
  atualizar:  (id, payload)  => api.put(`${BASE}/${id}`, payload),
};

export default ProductService;
