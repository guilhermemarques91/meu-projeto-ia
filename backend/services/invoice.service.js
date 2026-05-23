const { parseNfe }    = require('./nfe.service');
const InvoiceModel    = require('../models/invoice.model');
const SupplierModel   = require('../models/supplier.model');
const ProductModel    = require('../models/product.model');
const estoqueService  = require('./estoque.service');

async function previewXml(xmlContent) {
  return parseNfe(xmlContent);
}

async function importarNfe(userId, { xmlContent, purchaseOrderId }) {
  if (!xmlContent) throw Object.assign(new Error('xmlContent obrigatório'), { status: 400 });

  const nfe = parseNfe(xmlContent);

  // Verifica duplicata por chave de acesso
  if (nfe.chaveAcesso) {
    const exist = await InvoiceModel.findByChave(nfe.chaveAcesso);
    if (exist) throw Object.assign(new Error('Nota Fiscal já importada (chave duplicada)'), { status: 409 });
  }

  // Localiza ou cria fornecedor
  let supplier = await SupplierModel.findByCnpj(nfe.fornecedor.cnpj);
  if (!supplier) {
    supplier = await SupplierModel.create({
      nome:     nfe.fornecedor.nome,
      cnpj:     formatCnpj(nfe.fornecedor.cnpj),
      email:    nfe.fornecedor.email,
      telefone: nfe.fornecedor.telefone,
      endereco: nfe.fornecedor.endereco,
    });
  }

  // Cria a nota fiscal
  const invoice = await InvoiceModel.create({
    numeroNf:         nfe.numeroNf,
    serie:            nfe.serie,
    chaveAcesso:      nfe.chaveAcesso,
    supplierId:       supplier.id,
    dataEmissao:      nfe.dataEmissao,
    ...nfe.totais,
    naturezaOperacao: nfe.naturezaOperacao,
    xmlContent,
    purchaseOrderId:  purchaseOrderId || null,
    createdBy:        userId,
  });

  // Processa itens: tenta encontrar produto existente por EAN ou código do fornecedor
  for (const item of nfe.itens) {
    let product = null;

    if (item.ean) {
      product = await ProductModel.findByEan(item.ean);
    }
    if (!product && item.codeSupplier) {
      product = await ProductModel.findByCode(item.codeSupplier);
    }

    // Cria produto se não existir
    if (!product) {
      product = await ProductModel.create({
        code:       item.codeSupplier || null,
        ean:        item.ean || null,
        ncm:        item.ncm || null,
        name:       item.description,
        unit:       item.unit,
        unitPrice:  item.unitPrice,
        supplierId: supplier.id,
      });
    } else {
      // Atualiza o último preço de compra
      await ProductModel.update(product.id, { unit_price: item.unitPrice });
    }

    await InvoiceModel.createItem({
      invoiceId:    invoice.id,
      productId:    product.id,
      codeSupplier: item.codeSupplier,
      ean:          item.ean,
      ncm:          item.ncm,
      description:  item.description,
      unit:         item.unit,
      quantity:     item.quantity,
      unitPrice:    item.unitPrice,
      total:        item.total,
      cfop:         item.cfop,
    });
  }

  return InvoiceModel.findById(invoice.id);
}

async function getInvoices(filters = {}) {
  return InvoiceModel.findAll(filters);
}

async function getInvoiceById(id) {
  const inv = await InvoiceModel.findById(id);
  if (!inv) throw Object.assign(new Error('Nota Fiscal não encontrada'), { status: 404 });
  return inv;
}

async function confirmarNfe(id, userId) {
  const inv = await InvoiceModel.findById(id);
  if (!inv) throw Object.assign(new Error('Nota Fiscal não encontrada'), { status: 404 });
  if (inv.status !== 'pending') throw Object.assign(new Error('Apenas notas pendentes podem ser confirmadas'), { status: 400 });
  const confirmada = await InvoiceModel.updateStatus(id, 'confirmed');
  // Confirmação dispara a entrada de estoque dos itens da NF-e (transação própria).
  // Erros propagam — uma falha no estoque não pode passar despercebida.
  await estoqueService.entradaNfe(id, userId);
  return confirmada;
}

async function cancelarNfe(id) {
  const inv = await InvoiceModel.findById(id);
  if (!inv) throw Object.assign(new Error('Nota Fiscal não encontrada'), { status: 404 });
  if (inv.status === 'confirmed') throw Object.assign(new Error('Nota já confirmada não pode ser cancelada'), { status: 400 });
  return InvoiceModel.updateStatus(id, 'cancelled');
}

function formatCnpj(digits) {
  const d = String(digits).replace(/\D/g, '').padStart(14, '0');
  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8,12)}-${d.slice(12,14)}`;
}

module.exports = { previewXml, importarNfe, getInvoices, getInvoiceById, confirmarNfe, cancelarNfe };
