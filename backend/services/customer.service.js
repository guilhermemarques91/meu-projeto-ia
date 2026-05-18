const CustomerModel = require('../models/customer.model');

const CustomerService = {
  async listar(filtros) {
    return CustomerModel.findAll(filtros);
  },

  async buscarPorId(id) {
    const customer = await CustomerModel.findById(id);
    if (!customer) { const e = new Error('Cliente não encontrado'); e.status = 404; throw e; }
    return customer;
  },

  async criar(dados) {
    if (!dados.nome) { const e = new Error('Nome é obrigatório'); e.status = 400; throw e; }
    return CustomerModel.create(dados);
  },

  async atualizar(id, dados) {
    await this.buscarPorId(id);
    const updated = await CustomerModel.update(id, dados);
    return updated;
  },
};

module.exports = CustomerService;
