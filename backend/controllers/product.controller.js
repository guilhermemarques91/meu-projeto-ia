const productService = require('../services/product.service');

async function getProducts(req, res, next) {
  try {
    const list = await productService.getProducts(req.query);
    res.json({ data: list });
  } catch (err) { next(err); }
}

async function getProductById(req, res, next) {
  try {
    const p = await productService.getProductById(req.params.id);
    res.json({ data: p });
  } catch (err) { next(err); }
}

async function createProduct(req, res, next) {
  try {
    const p = await productService.createProduct(req.body);
    res.status(201).json({ data: p });
  } catch (err) { next(err); }
}

async function updateProduct(req, res, next) {
  try {
    const p = await productService.updateProduct(req.params.id, req.body);
    res.json({ data: p });
  } catch (err) { next(err); }
}

module.exports = { getProducts, getProductById, createProduct, updateProduct };
