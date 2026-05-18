import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PurchaseOrderService from '../../services/purchaseOrder.service';

const METHOD_LABELS = {
  email:            'E-mail',
  whatsapp:         'WhatsApp',
  phone:            'Telefone',
  seller_visit:     'Visita representante',
  supplier_website: 'Site do fornecedor',
  marketplace:      'Marketplace',
  other:            'Outro',
};

const STATUS_LABELS = {
  draft:     { label: 'Rascunho',   cor: '#6b7280' },
  sent:      { label: 'Enviado',    cor: '#3b82f6' },
  confirmed: { label: 'Confirmado', cor: '#8b5cf6' },
  partial:   { label: 'Parcial',    cor: '#f59e0b' },
  received:  { label: 'Recebido',   cor: '#10b981' },
  cancelled: { label: 'Cancelado',  cor: '#ef4444' },
};

const ACOES = {
  draft:     [{ label: 'Enviar',    fn: 'enviar',    cor: '#3b82f6' }, { label: 'Cancelar', fn: 'cancelar', cor: '#ef4444' }],
  sent:      [{ label: 'Confirmar', fn: 'confirmar', cor: '#8b5cf6' }, { label: 'Cancelar', fn: 'cancelar', cor: '#ef4444' }],
  confirmed: [{ label: 'Receber',   fn: 'receber',   cor: '#10b981' }, { label: 'Cancelar', fn: 'cancelar', cor: '#ef4444' }],
  partial:   [{ label: 'Receber',   fn: 'receber',   cor: '#10b981' }, { label: 'Cancelar', fn: 'cancelar', cor: '#ef4444' }],
  received:  [],
  cancelled: [],
};

export default function ComprasDetalhes() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [po, setPO]         = useState(null);
  const [loading, setLoading] = useState(true);
  const [acao, setAcao]     = useState('');
  const [erro, setErro]     = useState('');
  const [novoItem, setNovoItem] = useState({ description: '', quantity: '', unitPrice: '' });
  const [adicionando, setAdicionando] = useState(false);

  useEffect(() => { carregarPO(); }, [id]);

  async function carregarPO() {
    setLoading(true);
    try {
      const data = await PurchaseOrderService.buscarPorId(id);
      setPO(data);
    } catch { setErro('Pedido não encontrado.'); }
    finally { setLoading(false); }
  }

  async function executarAcao(fn) {
    setAcao(fn);
    setErro('');
    try {
      await PurchaseOrderService[fn](id);
      await carregarPO();
    } catch (err) {
      setErro(err.response?.data?.error || `Erro ao executar: ${fn}`);
    } finally { setAcao(''); }
  }

  async function handleAdicionarItem(e) {
    e.preventDefault();
    setAdicionando(true);
    setErro('');
    try {
      await PurchaseOrderService.adicionarItem(id, {
        description: novoItem.description,
        quantity:    parseFloat(novoItem.quantity),
        unitPrice:   parseFloat(novoItem.unitPrice),
      });
      setNovoItem({ description: '', quantity: '', unitPrice: '' });
      await carregarPO();
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao adicionar item.');
    } finally { setAdicionando(false); }
  }

  async function handleRemoverItem(itemId) {
    if (!confirm('Remover este item?')) return;
    try {
      await PurchaseOrderService.removerItem(id, itemId);
      await carregarPO();
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao remover item.');
    }
  }

  if (loading) return <p style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>Carregando...</p>;
  if (!po)     return <p style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>{erro}</p>;

  const st      = STATUS_LABELS[po.status] || { label: po.status, cor: '#6b7280' };
  const acoes   = ACOES[po.status] || [];
  const isDraft = po.status === 'draft';

  return (
    <div style={s.container}>
      {/* Header */}
      <div style={s.topbar}>
        <button style={s.btnVoltar} onClick={() => navigate('/dashboard')}>← Dashboard</button>
        <button style={s.btnVoltar} onClick={() => navigate('/compras')}>← Pedidos</button>
        <div style={s.topInfo}>
          <h2 style={s.title}>{po.po_number}</h2>
          <span style={{ ...s.badge, background: st.cor }}>{st.label}</span>
        </div>
        <div style={s.acoes}>
          {acoes.map((a) => (
            <button key={a.fn} disabled={!!acao}
              style={{ ...s.btnAcao, background: a.cor, opacity: acao === a.fn ? 0.7 : 1 }}
              onClick={() => executarAcao(a.fn)}>
              {acao === a.fn ? '...' : a.label}
            </button>
          ))}
        </div>
      </div>

      {erro && <p style={s.erro}>{erro}</p>}

      {/* Info geral */}
      <div style={s.grid2}>
        <div style={s.card}>
          <h3 style={s.cardTitle}>Fornecedor</h3>
          <p style={s.infoVal}>{po.supplier_nome || po.supplier_id}</p>
          {po.supplier_cnpj  && <p style={s.infoSub}>CNPJ: {po.supplier_cnpj}</p>}
          {po.payment_terms  && <p style={s.infoSub}>Pagamento: {po.payment_terms}</p>}
          {po.order_method   && (
            <p style={s.infoSub}>
              Forma de pedido: <strong>{METHOD_LABELS[po.order_method] || po.order_method}</strong>
            </p>
          )}
        </div>
        <div style={s.card}>
          <h3 style={s.cardTitle}>Financeiro</h3>
          <div style={s.financRow}><span>Subtotal</span>     <span>R$ {parseFloat(po.subtotal || 0).toFixed(2)}</span></div>
          <div style={s.financRow}><span>Impostos</span>     <span>R$ {parseFloat(po.tax || 0).toFixed(2)}</span></div>
          <div style={s.financRow}><span>Frete</span>        <span>R$ {parseFloat(po.shipping_cost || 0).toFixed(2)}</span></div>
          <div style={{ ...s.financRow, fontWeight: 700, borderTop: '1px solid #e5e7eb', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
            <span>Total</span><span>R$ {parseFloat(po.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Itens */}
      <div style={s.card}>
        <h3 style={s.cardTitle}>Itens do Pedido</h3>
        {(po.items || []).length === 0 ? (
          <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>Nenhum item adicionado.</p>
        ) : (
          <>
            <div style={s.itemHead}>
              <span style={{ flex: 4 }}>Descrição</span>
              <span style={{ flex: 1, textAlign: 'center' }}>Qtd</span>
              <span style={{ flex: 1.5, textAlign: 'right' }}>Preço Unit.</span>
              <span style={{ flex: 1.5, textAlign: 'right' }}>Subtotal</span>
              {isDraft && <span style={{ flex: 0.5 }}></span>}
            </div>
            {(po.items || []).map((item) => (
              <div key={item.id} style={s.itemRow}>
                <span style={{ flex: 4 }}>{item.description}</span>
                <span style={{ flex: 1, textAlign: 'center' }}>{item.quantity}</span>
                <span style={{ flex: 1.5, textAlign: 'right' }}>R$ {parseFloat(item.unit_price || 0).toFixed(2)}</span>
                <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600 }}>R$ {parseFloat(item.subtotal || 0).toFixed(2)}</span>
                {isDraft && (
                  <button style={s.btnRemItem} onClick={() => handleRemoverItem(item.id)}>✕</button>
                )}
              </div>
            ))}
          </>
        )}

        {/* Formulário de novo item (apenas em draft) */}
        {isDraft && (
          <form onSubmit={handleAdicionarItem} style={s.formItem}>
            <input style={{ ...s.input, flex: 4 }} placeholder="Descrição do novo item" required
              value={novoItem.description} onChange={(e) => setNovoItem((p) => ({ ...p, description: e.target.value }))} />
            <input style={{ ...s.input, flex: 1, textAlign: 'center' }} placeholder="Qtd" type="number"
              min="0.01" step="0.01" required
              value={novoItem.quantity} onChange={(e) => setNovoItem((p) => ({ ...p, quantity: e.target.value }))} />
            <input style={{ ...s.input, flex: 1.5, textAlign: 'right' }} placeholder="Preço" type="number"
              min="0" step="0.01" required
              value={novoItem.unitPrice} onChange={(e) => setNovoItem((p) => ({ ...p, unitPrice: e.target.value }))} />
            <button type="submit" disabled={adicionando} style={s.btnAddItem}>
              {adicionando ? '...' : '+ Adicionar'}
            </button>
          </form>
        )}
      </div>

      {/* Observações */}
      {po.notes && (
        <div style={s.card}>
          <h3 style={s.cardTitle}>Observações</h3>
          <p style={{ color: '#374151', fontSize: '0.9rem' }}>{po.notes}</p>
        </div>
      )}
    </div>
  );
}

const s = {
  container: { maxWidth: 960, margin: '0 auto', padding: '2rem 1rem' },
  topbar:    { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' },
  topInfo:   { display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 },
  title:     { fontSize: '1.3rem', fontWeight: 700, color: '#1a1a2e' },
  badge:     { color: '#fff', padding: '0.25rem 0.75rem', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600 },
  acoes:     { display: 'flex', gap: '0.5rem' },
  btnAcao:   { color: '#fff', padding: '0.5rem 1.1rem', borderRadius: 7, fontWeight: 600, fontSize: '0.875rem' },
  btnVoltar: { background: 'none', color: '#6b7280', padding: '0.4rem 0.8rem', border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.875rem' },
  erro:      { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, padding: '0.7rem 1rem', marginBottom: '1rem' },
  grid2:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' },
  card:      { background: '#fff', borderRadius: 12, padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '1.25rem' },
  cardTitle: { fontSize: '0.9rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', marginBottom: '0.75rem', letterSpacing: '0.05em' },
  infoVal:   { fontSize: '1rem', fontWeight: 600, color: '#1a1a2e' },
  infoSub:   { fontSize: '0.85rem', color: '#6b7280', marginTop: '0.25rem' },
  financRow: { display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#374151', padding: '0.2rem 0' },
  itemHead:  { display: 'flex', gap: '1rem', padding: '0.4rem 0', fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', borderBottom: '1px solid #e5e7eb', marginBottom: '0.5rem' },
  itemRow:   { display: 'flex', gap: '1rem', padding: '0.6rem 0', borderBottom: '1px solid #f3f4f6', fontSize: '0.9rem', alignItems: 'center' },
  btnRemItem:{ background: '#fee2e2', color: '#dc2626', padding: '0.2rem 0.5rem', borderRadius: 5, fontSize: '0.75rem', flex: '0 0 auto' },
  formItem:  { display: 'flex', gap: '0.75rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed #d1d5db', alignItems: 'center' },
  input:     { padding: '0.55rem 0.85rem', border: '1.5px solid #d1d5db', borderRadius: 7, fontSize: '0.875rem', outline: 'none' },
  btnAddItem:{ background: '#10b981', color: '#fff', padding: '0.55rem 1rem', borderRadius: 7, fontWeight: 600, fontSize: '0.875rem', whiteSpace: 'nowrap' },
};
