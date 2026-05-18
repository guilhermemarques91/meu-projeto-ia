import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PurchaseOrderService from '../../services/purchaseOrder.service';
import ComprasNav from './ComprasNav';

const STATUS_LABELS = {
  draft:     { label: 'Rascunho',   cor: '#6b7280' },
  sent:      { label: 'Enviado',    cor: '#3b82f6' },
  confirmed: { label: 'Confirmado', cor: '#8b5cf6' },
  partial:   { label: 'Parcial',    cor: '#f59e0b' },
  received:  { label: 'Recebido',   cor: '#10b981' },
  cancelled: { label: 'Cancelado',  cor: '#ef4444' },
};

const METHOD_LABELS = {
  email:            'E-mail',
  whatsapp:         'WhatsApp',
  phone:            'Telefone',
  seller_visit:     'Visita representante',
  supplier_website: 'Site do fornecedor',
  marketplace:      'Marketplace',
  other:            'Outro',
};

export default function ComprasList() {
  const navigate = useNavigate();
  const [pos, setPos]             = useState([]);
  const [filtroStatus, setFiltro] = useState('');
  const [loading, setLoading]     = useState(true);
  const [erro, setErro]           = useState('');

  useEffect(() => { carregarPOs(); }, [filtroStatus]);

  async function carregarPOs() {
    setLoading(true);
    setErro('');
    try {
      const res = await PurchaseOrderService.listar(filtroStatus ? { status: filtroStatus } : {});
      setPos(res.data || res || []);
    } catch { setErro('Erro ao carregar pedidos de compra.'); }
    finally  { setLoading(false); }
  }

  return (
    <div style={s.container}>
      <ComprasNav acoes={
        <>
          <button style={s.btnSecundario} onClick={() => navigate('/compras/notas/entrada')}>
            + Entrada NF-e
          </button>
          <button style={s.btnPrimario} onClick={() => navigate('/compras/nova')}>
            + Novo Pedido
          </button>
        </>
      } />

      {/* Filtro de status */}
      <div style={s.filtros}>
        {['', ...Object.keys(STATUS_LABELS)].map((st) => (
          <button
            key={st}
            onClick={() => setFiltro(st)}
            style={{
              ...s.filtroBtn,
              background: filtroStatus === st ? '#1a1a2e' : '#f3f4f6',
              color:       filtroStatus === st ? '#fff'     : '#374151',
            }}
          >
            {st ? STATUS_LABELS[st].label : 'Todos'}
          </button>
        ))}
      </div>

      <p style={s.sub}>{pos.length} pedido(s) encontrado(s)</p>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : pos.length === 0 ? (
        <div style={s.vazio}>
          <p>Nenhum pedido encontrado.</p>
          <button style={s.btnPrimario} onClick={() => navigate('/compras/nova')}>
            Criar primeiro pedido
          </button>
        </div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 1.5 }}>Número</span>
            <span style={{ flex: 3 }}>Fornecedor</span>
            <span style={{ flex: 2 }}>Forma de Pedido</span>
            <span style={{ flex: 1.5 }}>Status</span>
            <span style={{ flex: 1.5, textAlign: 'right' }}>Total</span>
            <span style={{ flex: 0.8, textAlign: 'center' }}>Ações</span>
          </div>
          {pos.map((po) => {
            const st = STATUS_LABELS[po.status] || { label: po.status, cor: '#6b7280' };
            return (
              <div key={po.id} style={s.row} onClick={() => navigate(`/compras/${po.id}`)}>
                <span style={{ flex: 1.5, fontWeight: 600 }}>{po.po_number}</span>
                <span style={{ flex: 3, color: '#374151' }}>{po.supplier_nome || '—'}</span>
                <span style={{ flex: 2, color: '#6b7280', fontSize: '0.82rem' }}>
                  {METHOD_LABELS[po.order_method] || '—'}
                </span>
                <span style={{ flex: 1.5 }}>
                  <span style={{ ...s.badge, background: st.cor }}>{st.label}</span>
                </span>
                <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600 }}>
                  R$ {parseFloat(po.total_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
                <span style={{ flex: 0.8, textAlign: 'center' }}>
                  <button style={s.btnVer} onClick={(e) => { e.stopPropagation(); navigate(`/compras/${po.id}`); }}>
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
  btnSecundario:{ background: '#e0e7ff', color: '#3730a3', padding: '0.55rem 1.1rem', borderRadius: 8, fontSize: '0.875rem', fontWeight: 600 },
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
