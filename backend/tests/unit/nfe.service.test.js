const { parseNfe } = require('../../services/nfe.service');

// XML mínimo válido de NFe com nfeProc envelope
const xmlValido = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe35200114200166000187550010000000071123456789" versao="4.00">
      <ide>
        <nNF>71</nNF>
        <serie>1</serie>
        <natOp>Venda</natOp>
        <dhEmi>2026-05-20T10:00:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>14200166000187</CNPJ>
        <xNome>Fornecedor Exemplo LTDA</xNome>
        <xFant>Exemplo</xFant>
        <email>contato@exemplo.com</email>
        <fone>1133334444</fone>
        <enderEmit>
          <xLgr>Rua A</xLgr><nro>100</nro><xBairro>Centro</xBairro>
          <xMun>Sao Paulo</xMun><UF>SP</UF><CEP>01000000</CEP>
        </enderEmit>
      </emit>
      <det>
        <prod>
          <cProd>P001</cProd><cEAN>7891234567890</cEAN><NCM>21069090</NCM>
          <xProd>Produto A</xProd><uCom>UN</uCom><qCom>10</qCom>
          <vUnCom>5.50</vUnCom><vProd>55.00</vProd><CFOP>5102</CFOP>
        </prod>
      </det>
      <det>
        <prod>
          <cProd>P002</cProd><cEAN>SEM GTIN</cEAN><NCM>21069090</NCM>
          <xProd>Produto B</xProd><uCom>CX</uCom><qCom>2</qCom>
          <vUnCom>20.00</vUnCom><vProd>40.00</vProd><CFOP>5102</CFOP>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>95.00</vProd><vNF>95.00</vNF><vFrete>0</vFrete>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
</nfeProc>`;

// XML com um único <det> (objeto, não array) para validar normalização
const xmlUmItem = `<NFe>
  <infNFe Id="NFe35200114200166000187550010000000071123456789">
    <ide><nNF>72</nNF></ide>
    <emit><CNPJ>14200166000187</CNPJ><xNome>Fornecedor X</xNome></emit>
    <det><prod><cProd>P010</cProd><xProd>Item Unico</xProd><qCom>1</qCom><vUnCom>9</vUnCom><vProd>9</vProd></prod></det>
  </infNFe>
</NFe>`;

describe('nfe.service - parseNfe', () => {
  test('XML válido retorna estrutura com numero, fornecedor e itens', () => {
    const result = parseNfe(xmlValido);

    expect(result.numeroNf).toBe('71');
    expect(result.serie).toBe('1');
    expect(result.naturezaOperacao).toBe('Venda');
    expect(result.chaveAcesso).toBe('35200114200166000187550010000000071123456789');
    expect(result.fornecedor.nome).toBe('Fornecedor Exemplo LTDA');
    expect(result.fornecedor.cnpj).toBe('14200166000187');
    expect(result.fornecedor.endereco).toContain('Rua A');
    expect(result.itens).toHaveLength(2);
    expect(result.itens[0]).toMatchObject({
      codeSupplier: 'P001',
      ean: '7891234567890',
      description: 'Produto A',
      quantity: 10,
      unitPrice: 5.5,
    });
    expect(result.totais.valorTotal).toBe(95);
  });

  test('EAN "SEM GTIN" é normalizado para null', () => {
    const result = parseNfe(xmlValido);
    expect(result.itens[1].ean).toBeNull();
  });

  test('XML malformado/sem NFe lança erro 400', () => {
    // fast-xml-parser não lança em texto solto: o parse resulta em doc sem NFe,
    // então parseNfe rejeita com status 400.
    expect(() => parseNfe('<<<isto não é xml válido>>>'))
      .toThrow(expect.objectContaining({ status: 400 }));
  });

  test('XML sem estrutura NFe lança erro 400', () => {
    expect(() => parseNfe('<root><foo>bar</foo></root>'))
      .toThrow(expect.objectContaining({ status: 400, message: 'XML não contém estrutura NFe válida' }));
  });

  test('XML sem elemento infNFe lança erro 400', () => {
    expect(() => parseNfe('<NFe><outro>x</outro></NFe>'))
      .toThrow(expect.objectContaining({ status: 400, message: 'Elemento infNFe não encontrado' }));
  });

  test('det como objeto único ainda retorna array de itens', () => {
    const result = parseNfe(xmlUmItem);
    expect(Array.isArray(result.itens)).toBe(true);
    expect(result.itens).toHaveLength(1);
    expect(result.itens[0].codeSupplier).toBe('P010');
  });
});
