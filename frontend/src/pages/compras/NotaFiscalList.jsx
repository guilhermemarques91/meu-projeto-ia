import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import InvoiceService from '../../services/invoice.service';
import ComprasNav from './ComprasNav';

const STATUS_MAP = {
  pending:   { label: 'Pendente',   cor: '#f59e0b' },
  confirmed: { label: 'Confirmada', cor: '#10b981' },
  cancelled: { label: 'Cancelada',  cor: '#ef4444' },
};

function fmt(val) { return parseFloat(val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); }
function fmtDate(val) {
  if (!val) return '—';
  return new Date(val).toLocaleDateString('pt-BR');
}

export default function NotaFiscalList() {
  const navigate = useNavigate();
  const [notas, setNotas]         = useState([]);
  const [filtroStatus, setFiltro] = useState('');
  const [loading, setLoading]     = useState(true);
  const [erro, setErro]           = useState('');

  useEffect(() => { carregar(); }, [filtroStatus]);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      const res = await InvoiceService.listar(filtroStatus ? { status: filtroStatus } : {});
      setNotas(res.data?.data || res.data || []);
    } catch { setErro('Erro ao carregar notas fiscais.'); }
    finally  { setLoading(false); }
  }

  return (
    <div style={s.container}>
      <ComprasNav acoes={
        <button style={s.btnPrimario} onClick={() => navigate('/compras/notas/entrada')}>
          + Entrada NF-e (XML)
        </button>
      } />

      {/* Filtro */}
      <div style={s.filtros}>
        {['', 'pending', 'confirmed', 'cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setFiltro(st)}
            style={{ ...s.filtroBtn, background: filtroStatus === st ? '#1a1a2e' : '#f3f4f6', color: filtroStatus === st ? '#fff' : '#374151' }}
          >
            {st ? STATUS_MAP[st]?.label : 'Todas'}
          </button>
        ))}
      </div>

      <p style={s.sub}>{notas.length} nota(s) encontrada(s)</p>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : notas.length === 0 ? (
        <div style={s.vazio}>
          <p>Nenhuma nota fiscal encontrada.</p>
          <button style={s.btnPrimario} onClick={() => navigate('/compras/notas/entrada')}>
            Importar primeira NF-e
          </button>
        </div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 1.2 }}>NF / Série</span>
            <span style={{ flex: 3 }}>Fornecedor</span>
            <span style={{ flex: 1.5 }}>Emissão</span>
            <span style={{ flex: 1.2 }}>Status</span>
            <span style={{ flex: 1.5, textAlign: 'right' }}>Total</span>
            <span style={{ flex: 0.8, textAlign: 'center' }}>Ações</span>
          </div>
          {notas.map((n) => {
            const st = STATUS_MAP[n.status] || { label: n.status, cor: '#6b7280' };
            return (
              <div key={n.id} style={s.row} onClick={() => navigate(`/compras/notas/${n.id}`)}>
                <span style={{ flex: 1.2, fontWeight: 600 }}>
                  {n.numero_nf}{n.serie ? `/${n.serie}` : ''}
                </span>
                <span style={{ flex: 3, color: '#374151' }}>{n.supplier_nome || '—'}</span>
                <span style={{ flex: 1.5, color: '#6b7280' }}>{fmtDate(n.data_emissao)}</span>
                <span style={{ flex: 1.2 }}>
                  <span style={{ ...s.badge, background: st.cor }}>{st.label}</span>
                </span>
                <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600 }}>
                  R$ {fmt(n.valor_total)}
                </span>
                <span style={{ flex: 0.8, textAlign: 'center' }}>
                  <button style={s.btnVer} onClick={(e) => { e.stopPropagation(); navigate(`/compras/notas/${n.id}`); }}>
                    Ver
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const s = {
  container:   { maxWidth: 1100, margin: '0 auto', padding: '2rem 1rem' },
  sub:         { color: '#6b7280', fontSize: '0.875rem', marginBottom: '1rem' },
  btnPrimario: { background: '#1a1a2e', color: '#fff', padding: '0.55rem 1.1rem', borderRadius: 8, fontSize: '0.875rem', fontWeight: 600 },
  filtros:     { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' },
  filtroBtn:   { padding: '0.4rem 1rem', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
  erro:        { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  loading:     { textAlign: 'center', color: '#6b7280', padding: '2rem' },
  vazio:       { textAlign: 'center', padding: '3rem', color: '#6b7280', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' },
  tabela:      { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'hidden' },
  thead:       { display: 'flex', padding: '0.75rem 1.25rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontSize: '0.8rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' },
  row:         { display: 'flex', padding: '1rem 1.25rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem', cursor: 'pointer' },
  badge:       { color: '#fff', padding: '0.2rem 0.6rem', borderRadius: 12, fontSize: '0.75rem', fontWeight: 600 },
  btnVer:      { background: '#e0e7ff', color: '#3730a3', padding: '0.3rem 0.8rem', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600 },
};
