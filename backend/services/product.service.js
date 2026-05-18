const ProductModel  = require('../models/product.model');
const SupplierModel = require('../models/supplier.model');

async function getProducts(filters = {}) {
  return ProductModel.findAll(filters);
}

async function getProductById(id) {
  const p = await ProductModel.findById(id);
  if (!p) throw Object.assign(new Error('Produto não encontrado'), { status: 404 });
  return p;
}

async function createProduct(data) {
  if (!data.name) throw Object.assign(new Error('name obrigatório'), { status: 400 });
  if (data.supplierId) {
    const s = await SupplierModel.findById(data.supplierId);
    if (!s) throw Object.assign(new Error('Fornecedor não encontrado'), { status: 404 });
  }
  if (data.code) {
    const existing = await ProductModel.findByCode(data.code);
    if (existing) throw Object.assign(new Error('Código já cadastrado'), { status: 409 });
  }
  return ProductModel.create(data);
}

async function updateProduct(id, fields) {
  const p = await ProductModel.findById(id);
  if (!p) throw Object.assign(new Error('Produto não encontrado'), { status: 404 });
  const mapped = {
    code:       fields.code,
    ean:        fields.ean,
    ncm:        fields.ncm,
    name:       fields.name,
    unit:       fields.unit,
    unit_price: fields.unitPrice,
    supplier_id:fields.supplierId,
    ativo:      fields.ativo,
  };
  return ProductModel.update(id, Object.fromEntries(Object.entries(mapped).filter(([,v]) => v !== undefined)));
}

module.exports = { getProducts, getProductById, createProduct, updateProduct };
