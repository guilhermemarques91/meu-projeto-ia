const ContactService = require('../services/contact.service');

const getContacts = async (req, res) => {
  try {
    const data = await ContactService.listarPorCliente(req.params.customerId);
    res.json({ count: data.length, data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const createContact = async (req, res) => {
  try {
    const data = await ContactService.criar({ ...req.body, customer_id: req.params.customerId });
    res.status(201).json({ message: 'Contato criado', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const updateContact = async (req, res) => {
  try {
    const data = await ContactService.atualizar(req.params.id, req.body);
    res.json({ message: 'Contato atualizado', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const deleteContact = async (req, res) => {
  try {
    await ContactService.deletar(req.params.id);
    res.json({ message: 'Contato removido' });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

module.exports = { getContacts, createContact, updateContact, deleteContact };
