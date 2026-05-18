import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PurchaseOrderService from '../../services/purchaseOrder.service';
import SupplierService from '../../services/supplier.service';

const ITEM_VAZIO = { description: '', quantity: '', unitPrice: '' };

const ORDER_METHODS = [
  { value: '',                 label: 'Selecione a forma de pedido...' },
  { value: 'email',           label: 'E-mail para o fornecedor' },
  { value: 'whatsapp',        label: 'WhatsApp / Mensagem' },
  { value: 'phone',           label: 'Ligação telefônica' },
  { value: 'seller_visit',    label: 'Visita do representante' },
  { value: 'supplier_website',label: 'Site do fornecedor' },
  { value: 'marketplace',     label: 'Marketplace / Plataforma B2B' },
  { value: 'other',           label: 'Outro' },
];

export default function ComprasForm() {
  const navigate = useNavigate();
  const [form, setForm]       = useState({ supplierId: '', paymentTerms: '30 dias', notes: '', orderMethod: '' });
  const [itens, setItens]     = useState([{ ...ITEM_VAZIO }]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro]       = useState('');

  useEffect(() => {
    SupplierService.listar()
      .then((res) => setSuppliers(res.data || []))
      .catch(() => setErro('Erro ao carregar fornecedores.'));
  }, []);

  function handleForm(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleItem(idx, e) {
    setItens((prev) => prev.map((it, i) => i === idx ? { ...it, [e.target.name]: e.target.value } : it));
  }

  function addItem() { setItens((prev) => [...prev, { ...ITEM_VAZIO }]); }

  function removeItem(idx) {
    if (itens.length === 1) return;
    setItens((prev) => prev.filter((_, i) => i !== idx));
  }

  function calcSubtotal(item) {
    return ((parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0)).toFixed(2);
  }

  const totalGeral = itens.reduce((sum, it) => sum + parseFloat(calcSubtotal(it)), 0);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    if (!form.supplierId) { setErro('Selecione um fornecedor.'); return; }
    const itensValidos = itens.filter((it) => it.description && it.quantity > 0 && it.unitPrice >= 0);
    if (itensValidos.length === 0) { setErro('Adicione pelo menos 1 item válido.'); return; }

    setLoading(true);
    try {
      const res = await PurchaseOrderService.criar({
        supplierId:   form.supplierId,
        paymentTerms: form.paymentTerms,
        notes:        form.notes,
        orderMethod:  form.orderMethod || null,
        items: itensValidos.map((it) => ({
          description: it.description,
          quantity:    parseFloat(it.quantity),
          unitPrice:   parseFloat(it.unitPrice),
        })),
      });
      navigate(`/compras/${res.data.id}`);
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao criar pedido.');
    } finally { setLoading(false); }
  }

  return (
    <div style={s.container}>
      <div style={s.header}>
        <button style={s.btnVoltar} onClick={() => navigate('/dashboard')}>← Dashboard</button>
        <button style={s.btnVoltar} onClick={() => navigate('/compras')}>← Pedidos</button>
        <h2 style={s.title}>Novo Pedido de Compra</h2>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Dados gerais */}
        <div style={s.card}>
          <h3 style={s.cardTitle}>Dados Gerais</h3>
          <div style={s.grid2}>
            <div style={s.field}>
              <label style={s.label}>Fornecedor *</label>
              <select style={s.input} name="supplierId" value={form.supplierId} onChange={handleForm} required>
                <option value="">Selecione um fornecedor...</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.nome}{sup.cnpj ? ` — ${sup.cnpj}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div style={s.field}>
              <label style={s.label}>Condição de Pagamento</label>
              <input style={s.input} name="paymentTerms" value={form.paymentTerms} onChange={handleForm} />
            </div>
          </div>

          <div style={s.field}>
            <label style={s.label}>Forma de Pedido</label>
            <select style={s.input} name="orderMethod" value={form.orderMethod} onChange={handleForm}>
              {ORDER_METHODS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* Campo contextual por forma de pedido */}
          {form.orderMethod === 'whatsapp' && (
            <div style={s.dicaBox}>
              💬 Lembre-se de enviar a confirmação do pedido via WhatsApp após criá-lo.
            </div>
          )}
          {form.orderMethod === 'seller_visit' && (
            <div style={s.dicaBox}>
              🤝 Agende a visita do representante e anote o número do pedido para referência.
            </div>
          )}
          {form.orderMethod === 'supplier_website' && (
            <div style={s.dicaBox}>
              🌐 Após criar o pedido aqui, acesse o site do fornecedor para concluir o pedido online.
            </div>
          )}

          <div style={{ marginTop: '1rem', ...s.field }}>
            <label style={s.label}>Observações</label>
            <textarea style={s.textarea} name="notes" value={form.notes} onChange={handleForm}
              placeholder="Observações adicionais..." rows={3} />
          </div>
        </div>

        {/* Itens */}
        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={s.cardTitle}>Itens do Pedido</h3>
            <button type="button" style={s.btnAdd} onClick={addItem}>+ Adicionar Item</button>
          </div>

          <div style={s.itemHead}>
            <span style={{ flex: 3 }}>Descrição</span>
            <span style={{ flex: 1, textAlign: 'center' }}>Qtd</span>
            <span style={{ flex: 1.5, textAlign: 'right' }}>Preço Unit.</span>
            <span style={{ flex: 1.5, textAlign: 'right' }}>Subtotal</span>
            <span style={{ flex: 0.5 }}></span>
          </div>

          {itens.map((item, idx) => (
            <div key={idx} style={s.itemRow}>
              <input style={{ ...s.input, flex: 3 }} name="description" value={item.description}
                onChange={(e) => handleItem(idx, e)} placeholder="Descrição do produto" required />
              <input style={{ ...s.input, flex: 1, textAlign: 'center' }} name="quantity" type="number"
                min="0.01" step="0.01" value={item.quantity} onChange={(e) => handleItem(idx, e)} placeholder="0" />
              <input style={{ ...s.input, flex: 1.5, textAlign: 'right' }} name="unitPrice" type="number"
                min="0" step="0.01" value={item.unitPrice} onChange={(e) => handleItem(idx, e)} placeholder="0,00" />
              <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600, alignSelf: 'center' }}>
                R$ {calcSubtotal(item)}
              </span>
              <button type="button" style={s.btnRemItem} onClick={() => removeItem(idx)}>✕</button>
            </div>
          ))}

          <div style={s.totalRow}><span>Subtotal</span><span>R$ {totalGeral.toFixed(2)}</span></div>
          <div style={s.totalRow}><span>Impostos (10%)</span><span>R$ {(totalGeral * 0.1).toFixed(2)}</span></div>
          <div style={{ ...s.totalRow, fontWeight: 700, fontSize: '1rem', borderTop: '2px solid #e5e7eb', paddingTop: '0.75rem' }}>
            <span>Total</span>
            <span>R$ {(totalGeral * 1.1).toFixed(2)}</span>
          </div>
        </div>

        {erro && <p style={s.erro}>{erro}</p>}

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button type="button" style={s.btnCancelar} onClick={() => navigate('/compras')}>Cancelar</button>
          <button type="submit" disabled={loading} style={s.btnSalvar}>
            {loading ? 'Salvando...' : 'Criar Pedido'}
          </button>
        </div>
      </form>
    </div>
  );
}

const s = {
  container:  { maxWidth: 900, margin: '0 auto', padding: '2rem 1rem' },
  header:     { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' },
  title:      { fontSize: '1.4rem', fontWeight: 700, color: '#1a1a2e' },
  btnVoltar:  { background: 'none', color: '#6b7280', fontSize: '0.9rem', padding: '0.4rem 0.8rem', border: '1px solid #d1d5db', borderRadius: 6 },
  card:       { background: '#fff', borderRadius: 12, padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '1.25rem' },
  cardTitle:  { fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1rem' },
  grid2:      { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  field:      { display: 'flex', flexDirection: 'column', gap: '0.4rem' },
  label:      { fontSize: '0.8rem', fontWeight: 600, color: '#374151' },
  input:      { padding: '0.6rem 0.9rem', border: '1.5px solid #d1d5db', borderRadius: 7, fontSize: '0.9rem', outline: 'none', background: '#fff' },
  textarea:   { padding: '0.6rem 0.9rem', border: '1.5px solid #d1d5db', borderRadius: 7, fontSize: '0.9rem', resize: 'vertical', fontFamily: 'inherit' },
  dicaBox:    { marginTop: '0.75rem', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '0.65rem 1rem', fontSize: '0.82rem', color: '#0369a1' },
  itemHead:   { display: 'flex', gap: '0.75rem', padding: '0.4rem 0', fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', marginBottom: '0.5rem' },
  itemRow:    { display: 'flex', gap: '0.75rem', marginBottom: '0.5rem', alignItems: 'center' },
  btnAdd:     { background: '#e0e7ff', color: '#3730a3', padding: '0.4rem 0.9rem', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600 },
  btnRemItem: { background: '#fee2e2', color: '#dc2626', padding: '0.3rem 0.6rem', borderRadius: 5, fontSize: '0.8rem', flex: '0 0 auto' },
  totalRow:   { display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', fontSize: '0.9rem', color: '#374151' },
  erro:       { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, padding: '0.7rem 1rem', marginBottom: '1rem' },
  btnCancelar:{ background: '#f3f4f6', color: '#374151', padding: '0.65rem 1.4rem', borderRadius: 8 },
  btnSalvar:  { background: '#1a1a2e', color: '#fff', padding: '0.65rem 1.8rem', borderRadius: 8 },
};
