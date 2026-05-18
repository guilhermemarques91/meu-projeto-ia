const ContactModel = require('../models/contact.model');
const CustomerModel = require('../models/customer.model');

const ContactService = {
  async listarPorCliente(customerId) {
    const customer = await CustomerModel.findById(customerId);
    if (!customer) { const e = new Error('Cliente não encontrado'); e.status = 404; throw e; }
    return ContactModel.findByCustomer(customerId);
  },

  async buscarPorId(id) {
    const contact = await ContactModel.findById(id);
    if (!contact) { const e = new Error('Contato não encontrado'); e.status = 404; throw e; }
    return contact;
  },

  async criar(dados) {
    if (!dados.nome) { const e = new Error('Nome é obrigatório'); e.status = 400; throw e; }
    const customer = await CustomerModel.findById(dados.customer_id);
    if (!customer) { const e = new Error('Cliente não encontrado'); e.status = 404; throw e; }
    return ContactModel.create(dados);
  },

  async atualizar(id, dados) {
    await this.buscarPorId(id);
    return ContactModel.update(id, dados);
  },

  async deletar(id) {
    const deleted = await ContactModel.delete(id);
    if (!deleted) { const e = new Error('Contato não encontrado'); e.status = 404; throw e; }
  },
};

module.exports = ContactService;
