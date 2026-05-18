import api from './api';

const BASE = '/api/invoices';

const InvoiceService = {
  preview:    (xmlContent)           => api.post(`${BASE}/preview`, { xmlContent }),
  importar:   (payload)              => api.post(`${BASE}/import`,  payload),
  listar:     (filtros = {})         => api.get(BASE, { params: filtros }),
  buscarPorId:(id)                   => api.get(`${BASE}/${id}`),
  confirmar:  (id)                   => api.post(`${BASE}/${id}/confirm`),
  cancelar:   (id)                   => api.post(`${BASE}/${id}/cancel`),
};

export default InvoiceService;
