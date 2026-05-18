import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import InvoiceService from '../../services/invoice.service';

const STATUS_MAP = {
  pending:   { label: 'Pendente',   cor: '#f59e0b' },
  confirmed: { label: 'Confirmada', cor: '#10b981' },
  cancelled: { label: 'Cancelada',  cor: '#ef4444' },
};

function fmt(val) { return parseFloat(val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); }
function fmtDate(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export default function NotaFiscalDetalhes() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [nota, setNota]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [acao, setAcao]     = useState('');
  const [erro, setErro]     = useState('');

  useEffect(() => { carregar(); }, [id]);

  async function carregar() {
    setLoading(true);
    try {
      const res = await InvoiceService.buscarPorId(id);
      setNota(res.data?.data);
    } catch { setErro('Nota Fiscal não encontrada.'); }
    finally  { setLoading(false); }
  }

  async function handleAcao(fn) {
    if (!confirm(`Confirmar ação: ${fn}?`)) return;
    setAcao(fn);
    setErro('');
    try {
      await InvoiceService[fn](id);
      await carregar();
    } catch (err) {
      setErro(err.response?.data?.error || `Erro ao executar: ${fn}`);
    } finally { setAcao(''); }
  }

  if (loading) return <p style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>Carregando...</p>;
  if (!nota)   return <p style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>{erro || 'Nota não encontrada.'}</p>;

  const st = STATUS_MAP[nota.status] || { label: nota.status, cor: '#6b7280' };

  return (
    <div style={s.container}>
      <div style={s.topbar}>
        <button style={s.btnVoltar} onClick={() => navigate('/dashboard')}>← Dashboard</button>
        <button style={s.btnVoltar} onClick={() => navigate('/compras/notas')}>← Notas Fiscais</button>
        <div style={s.topInfo}>
          <h2 style={s.title}>NF {nota.numero_nf}{nota.serie ? `/${nota.serie}` : ''}</h2>
          <span style={{ ...s.badge, background: st.cor }}>{st.label}</span>
        </div>
        <div style={s.acoes}>
          {nota.status === 'pending' && (
            <>
              <button disabled={!!acao} style={{ ...s.btnAcao, background: '#10b981' }}
                onClick={() => handleAcao('confirmar')}>
                {acao === 'confirmar' ? '...' : 'Confirmar Entrada'}
              </button>
              <button disabled={!!acao} style={{ ...s.btnAcao, background: '#ef4444' }}
                onClick={() => handleAcao('cancelar')}>
                {acao === 'cancelar' ? '...' : 'Cancelar'}
              </button>
            </>
          )}
        </div>
      </div>

      {erro && <p style={s.erro}>{erro}</p>}

      {/* Fornecedor + Identificação */}
      <div style={s.grid2}>
        <div style={s.card}>
          <h3 style={s.cardTitle}>Fornecedor</h3>
          <p style={s.infoVal}>{nota.supplier_nome}</p>
          {nota.supplier_cnpj && <p style={s.infoSub}>CNPJ: {nota.supplier_cnpj}</p>}
          {nota.supplier_email && <p style={s.infoSub}>{nota.supplier_email}</p>}
        </div>
        <div style={s.card}>
          <h3 style={s.cardTitle}>Identificação</h3>
          <Row label="Data de Emissão" val={fmtDate(nota.data_emissao)} />
          <Row label="Data de Entrada" val={fmtDate(nota.data_entrada)} />
          <Row label="Natureza Operação" val={nota.natureza_operacao || '—'} />
          {nota.purchase_order_id && (
            <p style={{ marginTop: '0.5rem' }}>
              <button style={s.btnLink}
                onClick={() => navigate(`/compras/${nota.purchase_order_id}`)}>
                Ver pedido vinculado →
              </button>
            </p>
          )}
        </div>
      </div>

      {/* Chave de acesso */}
      {nota.chave_acesso && (
        <div style={s.card}>
          <h3 style={s.cardTitle}>Chave de Acesso</h3>
          <p style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#374151', wordBreak: 'break-all' }}>
            {nota.chave_acesso}
          </p>
        </div>
      )}

      {/* Itens */}
      <div style={s.card}>
        <h3 style={s.cardTitle}>Produtos ({(nota.items || []).length})</h3>
        <div style={{ overflowX: 'auto' }}>
          <div style={s.thead}>
            <span style={{ flex: 0.8 }}>Cód.</span>
            <span style={{ flex: 3 }}>Descrição</span>
            <span style={{ flex: 0.7, textAlign: 'center' }}>UN</span>
            <span style={{ flex: 1, textAlign: 'center' }}>Qtd</span>
            <span style={{ flex: 1.5, textAlign: 'right' }}>Preço Unit.</span>
            <span style={{ flex: 1.5, textAlign: 'right' }}>Total</span>
            <span style={{ flex: 2 }}>Produto cadastrado</span>
          </div>
          {(nota.items || []).map((it) => (
            <div key={it.id} style={s.trow}>
              <span style={{ flex: 0.8, color: '#6b7280', fontSize: '0.8rem' }}>{it.code_supplier || '—'}</span>
              <span style={{ flex: 3 }}>{it.description}</span>
              <span style={{ flex: 0.7, textAlign: 'center', color: '#6b7280' }}>{it.unit}</span>
              <span style={{ flex: 1, textAlign: 'center' }}>{fmt(it.quantity)}</span>
              <span style={{ flex: 1.5, textAlign: 'right' }}>R$ {fmt(it.unit_price)}</span>
              <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600 }}>R$ {fmt(it.total)}</span>
              <span style={{ flex: 2, color: '#10b981', fontSize: '0.8rem' }}>
                {it.product_name || it.product_id ? `✓ ${it.product_name || it.product_id}` : ''}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Totais fiscais */}
      <div style={s.card}>
        <h3 style={s.cardTitle}>Resumo Financeiro</h3>
        <div style={s.totaisGrid}>
          <TRow label="Valor Produtos"  val={nota.valor_produtos} />
          <TRow label="Frete"           val={nota.valor_frete} />
          <TRow label="Desconto"        val={nota.valor_desconto} negativo />
          <TRow label="IPI"             val={nota.valor_ipi} />
          <TRow label="ICMS"            val={nota.valor_icms} />
          <TRow label="PIS"             val={nota.valor_pis} />
          <TRow label="COFINS"          val={nota.valor_cofins} />
          <div style={{ borderTop: '2px solid #1a1a2e', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
            <TRow label="TOTAL DA NOTA" val={nota.valor_total} grande />
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, val }) {
  return (
    <div style={{ marginBottom: '0.4rem', fontSize: '0.875rem', display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ color: '#6b7280' }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{val}</span>
    </div>
  );
}

function TRow({ label, val, negativo, grande }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', fontSize: grande ? '1rem' : '0.875rem', fontWeight: grande ? 700 : 400 }}>
      <span style={{ color: '#374151' }}>{label}</span>
      <span style={{ color: negativo ? '#ef4444' : undefined }}>
        {negativo ? '- ' : ''}R$ {fmt(val)}
      </span>
    </div>
  );
}

const s = {
  container: { maxWidth: 960, margin: '0 auto', padding: '2rem 1rem' },
  topbar:    { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' },
  topInfo:   { display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 },
  title:     { fontSize: '1.3rem', fontWeight: 700, color: '#1a1a2e' },
  badge:     { color: '#fff', padding: '0.25rem 0.8rem', borderRadius: 12, fontSize: '0.8rem', fontWeight: 600 },
  acoes:     { display: 'flex', gap: '0.5rem' },
  btnVoltar: { background: 'none', color: '#6b7280', fontSize: '0.9rem', padding: '0.4rem 0.8rem', border: '1px solid #d1d5db', borderRadius: 6 },
  btnAcao:   { color: '#fff', padding: '0.5rem 1rem', borderRadius: 8, fontSize: '0.85rem', fontWeight: 600 },
  btnLink:   { background: 'none', color: '#3730a3', fontSize: '0.82rem', fontWeight: 600, padding: 0, border: 'none', cursor: 'pointer' },
  erro:      { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, padding: '0.7rem 1rem', marginBottom: '1rem' },
  grid2:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  card:      { background: '#fff', borderRadius: 12, padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '1rem' },
  cardTitle: { fontSize: '0.95rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1rem' },
  infoVal:   { fontSize: '1rem', fontWeight: 600, color: '#1a1a2e', marginBottom: '0.25rem' },
  infoSub:   { fontSize: '0.82rem', color: '#6b7280', marginBottom: '0.2rem' },
  thead:     { display: 'flex', padding: '0.5rem 0', fontSize: '0.73rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', borderBottom: '1px solid #e5e7eb', marginBottom: '0.25rem' },
  trow:      { display: 'flex', padding: '0.5rem 0', fontSize: '0.875rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center' },
  totaisGrid:{ maxWidth: 380, marginLeft: 'auto' },
};
