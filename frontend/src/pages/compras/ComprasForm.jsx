import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PurchaseOrderService from '../../services/purchaseOrder.service';
import SupplierService from '../../services/supplier.service';
import ProductService from '../../services/product.service';

const ITEM_VAZIO = { productId: '', description: '', quantity: '', unitPrice: '' };

// Os services do projeto não são consistentes: SupplierService.listar()
// devolve o body `{ count, data }`; ProductService.listar() devolve a response
// Axios cru (`.data` é o body). Esta função aceita os dois formatos.
function extrairLista(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
}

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
  const [produtos, setProdutos]   = useState([]);
  const [loadingProdutos, setLoadingProdutos] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro]       = useState('');

  useEffect(() => {
    SupplierService.listar()
      .then((res) => setSuppliers(extrairLista(res)))
      .catch(() => setErro('Erro ao carregar fornecedores.'));
  }, []);

  // Carrega produtos do fornecedor selecionado. Ao trocar de fornecedor,
  // limpa o vínculo product_id dos itens (mantém o que o usuário já digitou
  // como texto livre — apenas reseta a seleção).
  useEffect(() => {
    if (!form.supplierId) {
      setProdutos([]);
      return;
    }
    setLoadingProdutos(true);
    ProductService.listar({ supplierId: form.supplierId })
      .then((res) => setProdutos(extrairLista(res)))
      .catch(() => setProdutos([]))
      .finally(() => setLoadingProdutos(false));
    setItens((prev) => prev.map((it) => ({ ...it, productId: '' })));
  }, [form.supplierId]);

  function handleForm(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleItem(idx, e) {
    setItens((prev) => prev.map((it, i) => i === idx ? { ...it, [e.target.name]: e.target.value } : it));
  }

  function handleSelectProduto(idx, productId) {
    const prod = produtos.find((p) => p.id === productId);
    setItens((prev) => prev.map((it, i) => {
      if (i !== idx) return it;
      if (!prod) return { ...it, productId: '' };
      return {
        ...it,
        productId: prod.id,
        description: prod.name,
        unitPrice: prod.unit_price != null ? String(prod.unit_price) : it.unitPrice,
      };
    }));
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
          ...(it.productId ? { productId: it.productId } : {}),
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
              {suppliers.length === 0 ? (
                <small style={s.helper}>
                  Nenhum fornecedor cadastrado.{' '}
                  <a href="/fornecedores/novo" target="_blank" rel="noreferrer" style={s.link}>
                    Cadastrar agora
                  </a>
                </small>
              ) : (
                <small style={s.helper}>
                  <a href="/fornecedores" target="_blank" rel="noreferrer" style={s.link}>
                    Gerenciar fornecedores
                  </a>
                </small>
              )}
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

          {!form.supplierId && (
            <div style={s.dicaBox}>Selecione um fornecedor para listar os produtos cadastrados.</div>
          )}
          {form.supplierId && !loadingProdutos && produtos.length === 0 && (
            <div style={s.dicaBox}>
              Nenhum produto cadastrado para este fornecedor. Você pode preencher a descrição manualmente.
            </div>
          )}

          {itens.map((item, idx) => (
            <div key={idx} style={s.itemBlock}>
              <div style={s.itemRow}>
                <div style={{ flex: 3, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <select
                    style={s.input}
                    value={item.productId || ''}
                    onChange={(e) => handleSelectProduto(idx, e.target.value)}
                    disabled={!form.supplierId || loadingProdutos || produtos.length === 0}
                  >
                    <option value="">
                      {!form.supplierId
                        ? 'Selecione um fornecedor primeiro'
                        : loadingProdutos
                          ? 'Carregando produtos...'
                          : produtos.length === 0
                            ? 'Sem produtos — descreva manualmente'
                            : 'Selecione um produto do catálogo'}
                    </option>
                    {produtos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.code ? ` (${p.code})` : ''}
                      </option>
                    ))}
                  </select>
                  <input
                    style={s.input}
                    name="description"
                    value={item.description}
                    onChange={(e) => handleItem(idx, e)}
                    placeholder="Descrição (editável)"
                    required
                  />
                </div>
                <input style={{ ...s.input, flex: 1, textAlign: 'center' }} name="quantity" type="number"
                  min="0.01" step="0.01" value={item.quantity} onChange={(e) => handleItem(idx, e)} placeholder="0" />
                <input style={{ ...s.input, flex: 1.5, textAlign: 'right' }} name="unitPrice" type="number"
                  min="0" step="0.01" value={item.unitPrice} onChange={(e) => handleItem(idx, e)} placeholder="0,00" />
                <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600, alignSelf: 'center' }}>
                  R$ {calcSubtotal(item)}
                </span>
                <button type="button" style={s.btnRemItem} onClick={() => removeItem(idx)}>✕</button>
              </div>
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
  itemBlock:  { marginBottom: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px dashed #e5e7eb' },
  itemRow:    { display: 'flex', gap: '0.75rem', alignItems: 'flex-start' },
  btnAdd:     { background: '#e0e7ff', color: '#3730a3', padding: '0.4rem 0.9rem', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600 },
  btnRemItem: { background: '#fee2e2', color: '#dc2626', padding: '0.3rem 0.6rem', borderRadius: 5, fontSize: '0.8rem', flex: '0 0 auto' },
  totalRow:   { display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', fontSize: '0.9rem', color: '#374151' },
  erro:       { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, padding: '0.7rem 1rem', marginBottom: '1rem' },
  btnCancelar:{ background: '#f3f4f6', color: '#374151', padding: '0.65rem 1.4rem', borderRadius: 8 },
  btnSalvar:  { background: '#1a1a2e', color: '#fff', padding: '0.65rem 1.8rem', borderRadius: 8 },
  helper:     { fontSize: '0.78rem', color: '#6b7280', marginTop: '0.25rem' },
  link:       { color: '#3730a3', fontWeight: 600, textDecoration: 'none' },
};
