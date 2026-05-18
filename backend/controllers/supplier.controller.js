const SupplierModel = require('../models/supplier.model');

const getSuppliers = async (req, res) => {
  try {
    const suppliers = await SupplierModel.findAll({ ativo: true });
    res.json({ count: suppliers.length, data: suppliers });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const getSupplierById = async (req, res) => {
  try {
    const supplier = await SupplierModel.findById(req.params.id);
    if (!supplier) return res.status(404).json({ error: 'Fornecedor não encontrado' });
    res.json(supplier);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const createSupplier = async (req, res) => {
  try {
    const supplier = await SupplierModel.create(req.body);
    res.status(201).json({ message: 'Fornecedor criado', data: supplier });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const updateSupplier = async (req, res) => {
  try {
    const supplier = await SupplierModel.update(req.params.id, req.body);
    if (!supplier) return res.status(404).json({ error: 'Fornecedor não encontrado' });
    res.json({ message: 'Fornecedor atualizado', data: supplier });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { getSuppliers, getSupplierById, createSupplier, updateSupplier };
