const { XMLParser } = require('fast-xml-parser');

const parserOpts = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseAttributeValue: true,
  allowBooleanAttributes: true,
  trimValues: true,
};

function parseNfe(xmlString) {
  const parser = new XMLParser(parserOpts);
  const doc = parser.parse(xmlString);

  // Suporta <nfeProc> ou <NFe> direto
  const nfe = doc?.nfeProc?.NFe ?? doc?.NFe;
  if (!nfe) throw Object.assign(new Error('XML não contém estrutura NFe válida'), { status: 400 });

  const infNFe = nfe.infNFe;
  if (!infNFe) throw Object.assign(new Error('Elemento infNFe não encontrado'), { status: 400 });

  // Chave de acesso (Id sem prefixo "NFe")
  const chaveRaw = infNFe['@_Id'] || '';
  const chaveAcesso = chaveRaw.replace(/^NFe/, '');

  const ide   = infNFe.ide   || {};
  const emit  = infNFe.emit  || {};
  const total = infNFe.total?.ICMSTot || {};

  // Itens (det pode ser array ou objeto único)
  const detRaw = infNFe.det || [];
  const dets   = Array.isArray(detRaw) ? detRaw : [detRaw];

  const fornecedor = {
    cnpj:    String(emit.CNPJ || '').padStart(14, '0'),
    nome:    emit.xNome || '',
    fantasia:emit.xFant || null,
    email:   emit.email || null,
    telefone:String(emit.fone || ''),
    endereco: [
      emit.enderEmit?.xLgr, emit.enderEmit?.nro,
      emit.enderEmit?.xBairro, emit.enderEmit?.xMun,
      emit.enderEmit?.UF, emit.enderEmit?.CEP,
    ].filter(Boolean).join(', '),
  };

  const itens = dets.map((det) => {
    const prod = det.prod || {};
    const ean  = String(prod.cEAN || '');
    return {
      codeSupplier: String(prod.cProd || ''),
      ean:          ean === 'SEM GTIN' || ean === '0' ? null : ean,
      ncm:          String(prod.NCM || ''),
      description:  String(prod.xProd || ''),
      unit:         String(prod.uCom || 'UN'),
      quantity:     parseFloat(prod.qCom) || 0,
      unitPrice:    parseFloat(prod.vUnCom) || 0,
      total:        parseFloat(prod.vProd) || 0,
      cfop:         String(prod.CFOP || ''),
    };
  });

  return {
    chaveAcesso: chaveAcesso || null,
    numeroNf:    String(ide.nNF || ''),
    serie:       String(ide.serie || ''),
    dataEmissao: ide.dhEmi ? new Date(ide.dhEmi) : new Date(),
    naturezaOperacao: String(ide.natOp || ''),
    fornecedor,
    itens,
    totais: {
      valorProdutos: parseFloat(total.vProd)   || 0,
      valorFrete:    parseFloat(total.vFrete)  || 0,
      valorDesconto: parseFloat(total.vDesc)   || 0,
      valorIpi:      parseFloat(total.vIPI)    || 0,
      valorIcms:     parseFloat(total.vICMS)   || 0,
      valorPis:      parseFloat(total.vPIS)    || 0,
      valorCofins:   parseFloat(total.vCOFINS) || 0,
      valorTotal:    parseFloat(total.vNF)     || 0,
    },
  };
}

module.exports = { parseNfe };
