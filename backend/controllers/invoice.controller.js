const invoiceService = require('../services/invoice.service');

async function previewXml(req, res, next) {
  try {
    const data = await invoiceService.previewXml(req.body.xmlContent);
    res.json({ data });
  } catch (err) { next(err); }
}

async function importarNfe(req, res, next) {
  try {
    const inv = await invoiceService.importarNfe(req.user.id, req.body);
    res.status(201).json({ data: inv });
  } catch (err) { next(err); }
}

async function getInvoices(req, res, next) {
  try {
    const list = await invoiceService.getInvoices(req.query);
    res.json({ data: list });
  } catch (err) { next(err); }
}

async function getInvoiceById(req, res, next) {
  try {
    const inv = await invoiceService.getInvoiceById(req.params.id);
    res.json({ data: inv });
  } catch (err) { next(err); }
}

async function confirmarNfe(req, res, next) {
  try {
    const inv = await invoiceService.confirmarNfe(req.params.id, req.user.id);
    res.json({ data: inv });
  } catch (err) { next(err); }
}

async function cancelarNfe(req, res, next) {
  try {
    const inv = await invoiceService.cancelarNfe(req.params.id);
    res.json({ data: inv });
  } catch (err) { next(err); }
}

module.exports = { previewXml, importarNfe, getInvoices, getInvoiceById, confirmarNfe, cancelarNfe };
