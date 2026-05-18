import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import InvoiceService from '../../services/invoice.service';
import ComprasNav from './ComprasNav';

const STATUS_COR = {
  pending:   '#f59e0b',
  confirmed: '#10b981',
  cancelled: '#ef4444',
};

function fmt(val) { return parseFloat(val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); }

export default function NotaFiscalEntrada() {
  const navigate   = useNavigate();
  const inputRef   = useRef();
  const [etapa, setEtapa]       = useState('upload');   // upload | preview | sucesso
  const [preview, setPreview]   = useState(null);
  const [xmlContent, setXmlContent] = useState('');
  const [poId, setPoId]         = useState('');
  const [loading, setLoading]   = useState(false);
  const [erro, setErro]         = useState('');
  const [notaId, setNotaId]     = useState(null);

  function handleArquivo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.xml')) { setErro('Selecione um arquivo XML válido.'); return; }
    setErro('');
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const xml = ev.target.result;
      setXmlContent(xml);
      setLoading(true);
      try {
        const res = await InvoiceService.preview(xml);
        setPreview(res.data?.data);
        setEtapa('preview');
      } catch (err) {
        setErro(err.response?.data?.error || 'Erro ao processar XML.');
      } finally { setLoading(false); }
    };
    reader.readAsText(file, 'utf-8');
  }

  async function handleImportar() {
    setErro('');
    setLoading(true);
    try {
      const res = await InvoiceService.importar({
        xmlContent,
        purchaseOrderId: poId || undefined,
      });
      setNotaId(res.data?.data?.id);
      setEtapa('sucesso');
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao importar nota fiscal.');
    } finally { setLoading(false); }
  }

  return (
    <div style={s.container}>
      <ComprasNav acoes={null} />
      <div style={s.subHeader}>
        <button style={s.btnVoltar} onClick={() => navigate('/compras/notas')}>← Notas Fiscais</button>
        <h3 style={s.subTitle}>Entrada de Nota Fiscal (NF-e)</h3>
      </div>

      {/* ── ETAPA UPLOAD ── */}
      {etapa === 'upload' && (
        <div style={s.card}>
          <div style={s.uploadArea} onClick={() => inputRef.current?.click()}>
            <div style={s.uploadIcon}>📄</div>
            <p style={s.uploadTitulo}>Clique para selecionar o XML da NF-e</p>
            <p style={s.uploadSub}>ou arraste o arquivo aqui</p>
            <input ref={inputRef} type="file" accept=".xml" style={{ display: 'none' }} onChange={handleArquivo} />
          </div>
          {loading && <p style={s.loadingMsg}>Processando XML...</p>}
          {erro && <p style={s.erro}>{erro}</p>}
          <p style={s.dica}>
            Formatos aceitos: XML de NF-e padrão SEFAZ (nfeProc ou NFe direto).
            O sistema reconhece automaticamente o fornecedor pelo CNPJ e cadastra os produtos.
          </p>
        </div>
      )}

      {/* ── ETAPA PREVIEW ── */}
      {etapa === 'preview' && preview && (
        <>
          {/* Fornecedor */}
          <div style={s.card}>
            <h3 style={s.cardTitle}>Fornecedor</h3>
            <div style={s.grid2}>
              <Info label="Razão Social" val={preview.fornecedor?.nome} />
              <Info label="CNPJ" val={formatCnpj(preview.fornecedor?.cnpj)} />
              <Info label="Telefone" val={preview.fornecedor?.telefone || '—'} />
              <Info label="E-mail"   val={preview.fornecedor?.email   || '—'} />
            </div>
            {preview.fornecedor?.endereco && (
              <Info label="Endereço" val={preview.fornecedor.endereco} />
            )}
          </div>

          {/* Identificação */}
          <div style={s.card}>
            <h3 style={s.cardTitle}>Identificação da Nota</h3>
            <div style={s.grid3}>
              <Info label="Número NF"          val={preview.numeroNf} />
              <Info label="Série"              val={preview.serie || '—'} />
              <Info label="Data de Emissão"    val={fmtDate(preview.dataEmissao)} />
              <Info label="Natureza Operação"  val={preview.naturezaOperacao || '—'} />
              {preview.chaveAcesso && <Info label="Chave de Acesso" val={`${preview.chaveAcesso?.slice(0,20)}...`} />}
            </div>
          </div>

          {/* Itens */}
          <div style={s.card}>
            <h3 style={s.cardTitle}>Itens da Nota ({preview.itens?.length || 0})</h3>
            <div style={s.tabelaWrap}>
              <div style={s.thead}>
                <span style={{ flex: 0.8 }}>Cód.</span>
                <span style={{ flex: 3 }}>Descrição</span>
                <span style={{ flex: 0.7, textAlign: 'center' }}>UN</span>
                <span style={{ flex: 1, textAlign: 'center' }}>Qtd</span>
                <span style={{ flex: 1.5, textAlign: 'right' }}>Preço Unit.</span>
                <span style={{ flex: 1.5, textAlign: 'right' }}>Total</span>
              </div>
              {(preview.itens || []).map((it, i) => (
                <div key={i} style={s.trow}>
                  <span style={{ flex: 0.8, color: '#6b7280', fontSize: '0.8rem' }}>{it.codeSupplier || '—'}</span>
                  <span style={{ flex: 3 }}>{it.description}</span>
                  <span style={{ flex: 0.7, textAlign: 'center', color: '#6b7280' }}>{it.unit}</span>
                  <span style={{ flex: 1, textAlign: 'center' }}>{fmt(it.quantity)}</span>
                  <span style={{ flex: 1.5, textAlign: 'right' }}>R$ {fmt(it.unitPrice)}</span>
                  <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600 }}>R$ {fmt(it.total)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Totais */}
          <div style={s.card}>
            <h3 style={s.cardTitle}>Totais</h3>
            <div style={s.totaisGrid}>
              <TotalRow label="Produtos"  val={preview.totais?.valorProdutos} />
              <TotalRow label="Frete"     val={preview.totais?.valorFrete} />
              <TotalRow label="Desconto"  val={preview.totais?.valorDesconto} negativo />
              <TotalRow label="IPI"       val={preview.totais?.valorIpi} />
              <TotalRow label="ICMS"      val={preview.totais?.valorIcms} destaque />
              <TotalRow label="PIS"       val={preview.totais?.valorPis} />
              <TotalRow label="COFINS"    val={preview.totais?.valorCofins} />
              <div style={{ borderTop: '2px solid #1a1a2e', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                <TotalRow label="TOTAL DA NOTA" val={preview.totais?.valorTotal} grande />
              </div>
            </div>
          </div>

          {/* Vinculação com PO (opcional) */}
          <div style={s.card}>
            <h3 style={s.cardTitle}>Vinculação (opcional)</h3>
            <div style={s.field}>
              <label style={s.label}>ID do Pedido de Compra vinculado</label>
              <input
                style={s.input}
                value={poId}
                onChange={(e) => setPoId(e.target.value)}
                placeholder="UUID do pedido (deixe em branco se não houver)"
              />
            </div>
          </div>

          {erro && <p style={s.erro}>{erro}</p>}

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <button style={s.btnCancelar} onClick={() => { setEtapa('upload'); setPreview(null); setXmlContent(''); }}>
              Carregar outro XML
            </button>
            <button style={s.btnSalvar} disabled={loading} onClick={handleImportar}>
              {loading ? 'Importando...' : 'Confirmar Entrada'}
            </button>
          </div>
        </>
      )}

      {/* ── ETAPA SUCESSO ── */}
      {etapa === 'sucesso' && (
        <div style={{ ...s.card, textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#10b981', marginBottom: '0.5rem' }}>
            Nota Fiscal importada com sucesso!
          </h3>
          <p style={{ color: '#6b7280', marginBottom: '2rem' }}>
            Fornecedor e produtos foram reconhecidos/cadastrados automaticamente.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button style={s.btnCancelar} onClick={() => navigate('/compras/notas')}>
              Ver todas as notas
            </button>
            {notaId && (
              <button style={s.btnSalvar} onClick={() => navigate(`/compras/notas/${notaId}`)}>
                Abrir esta nota
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, val }) {
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <p style={{ fontSize: '0.73rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', marginBottom: '0.15rem' }}>{label}</p>
      <p style={{ fontSize: '0.9rem', color: '#1a1a2e' }}>{val || '—'}</p>
    </div>
  );
}

function TotalRow({ label, val, negativo, destaque, grande }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', fontSize: grande ? '1rem' : '0.875rem', fontWeight: grande || destaque ? 700 : 400, color: destaque ? '#1a1a2e' : '#374151' }}>
      <span>{label}</span>
      <span style={{ color: negativo ? '#ef4444' : undefined }}>
        {negativo ? '- ' : ''}R$ {parseFloat(val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
      </span>
    </div>
  );
}

function formatCnpj(digits) {
  const d = String(digits || '').replace(/\D/g, '').padStart(14, '0');
  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8,12)}-${d.slice(12,14)}`;
}

function fmtDate(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

const s = {
  container:   { maxWidth: 960, margin: '0 auto', padding: '2rem 1rem' },
  subHeader:   { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' },
  subTitle:    { fontSize: '1.1rem', fontWeight: 700, color: '#1a1a2e' },
  btnVoltar:   { background: 'none', color: '#6b7280', fontSize: '0.85rem', padding: '0.35rem 0.8rem', border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer', whiteSpace: 'nowrap' },
  card:        { background: '#fff', borderRadius: 12, padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '1.25rem' },
  cardTitle:   { fontSize: '0.95rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1rem' },
  uploadArea:  { border: '2px dashed #d1d5db', borderRadius: 12, padding: '3rem 2rem', textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.2s', background: '#fafafa' },
  uploadIcon:  { fontSize: '3rem', marginBottom: '1rem' },
  uploadTitulo:{ fontSize: '1rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' },
  uploadSub:   { fontSize: '0.85rem', color: '#9ca3af' },
  loadingMsg:  { textAlign: 'center', color: '#6b7280', marginTop: '1rem' },
  dica:        { marginTop: '1.5rem', fontSize: '0.8rem', color: '#9ca3af', lineHeight: 1.5, textAlign: 'center' },
  grid2:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem' },
  grid3:       { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem 1.5rem' },
  tabelaWrap:  { overflowX: 'auto' },
  thead:       { display: 'flex', padding: '0.5rem 0', fontSize: '0.73rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', borderBottom: '1px solid #e5e7eb', marginBottom: '0.25rem' },
  trow:        { display: 'flex', padding: '0.5rem 0', fontSize: '0.875rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center' },
  totaisGrid:  { maxWidth: 360, marginLeft: 'auto' },
  field:       { display: 'flex', flexDirection: 'column', gap: '0.4rem' },
  label:       { fontSize: '0.8rem', fontWeight: 600, color: '#374151' },
  input:       { padding: '0.6rem 0.9rem', border: '1.5px solid #d1d5db', borderRadius: 7, fontSize: '0.9rem', outline: 'none' },
  erro:        { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, padding: '0.7rem 1rem', marginBottom: '1rem' },
  btnCancelar: { background: '#f3f4f6', color: '#374151', padding: '0.65rem 1.4rem', borderRadius: 8 },
  btnSalvar:   { background: '#1a1a2e', color: '#fff', padding: '0.65rem 1.8rem', borderRadius: 8 },
};
