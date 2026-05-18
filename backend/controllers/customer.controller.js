const CustomerService = require('../services/customer.service');

const getCustomers = async (req, res) => {
  try {
    const { ativo, papel, search } = req.query;
    const filtros = {};
    if (ativo !== undefined) filtros.ativo = ativo !== 'false';
    if (papel)  filtros.papel = papel;
    if (search) filtros.search = search;
    const data = await CustomerService.listar(filtros);
    res.json({ count: data.length, data });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const getCustomerById = async (req, res) => {
  try {
    const data = await CustomerService.buscarPorId(req.params.id);
    res.json(data);
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const createCustomer = async (req, res) => {
  try {
    const data = await CustomerService.criar(req.body);
    res.status(201).json({ message: 'Cadastro criado', data });
  } catch (err) {
    console.error('[customer.create]', err.message, err.stack?.split('\n')[1]);
    res.status(err.status || 500).json({ error: err.message });
  }
};

const updateCustomer = async (req, res) => {
  try {
    const data = await CustomerService.atualizar(req.params.id, req.body);
    res.json({ message: 'Cadastro atualizado', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

module.exports = { getCustomers, getCustomerById, createCustomer, updateCustomer };
