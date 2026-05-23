import { useState, useEffect } from 'react';
import ProductService from '../../services/product.service';
import EstoqueService from '../../services/estoque.service';
import EstoqueNav from './EstoqueNav';

function fmtQtd(val) {
  return parseFloat(val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

// Modal de ajuste manual de estoque para um produto.
function AjusteModal({ produto, onFechar, onConfirmado }) {
  const [quantidade, setQuantidade] = useState('');
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function confirmar(e) {
    e.preventDefault();
    setErro('');
    const qtd = Number(quantidade);
    if (Number.isNaN(qtd) || qtd === 0) {
      setErro('Informe uma quantidade diferente de zero (positiva = entrada, negativa = perda).');
      return;
    }
    setSalvando(true);
    try {
      await EstoqueService.ajustarEstoque({ produto_id: produto.id, quantidade: qtd, observacao });
      onConfirmado();
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao registrar ajuste.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div style={s.overlay} onClick={onFechar}>
      <form style={s.modal} onClick={(e) => e.stopPropagation()} onSubmit={confirmar}>
        <h3 style={s.modalTitulo}>Ajuste manual de estoque</h3>
        <p style={s.modalSub}>{produto.name}</p>
        <p style={s.modalSaldo}>Saldo atual: <strong>{fmtQtd(produto.estoque_atual)}</strong> {produto.unit}</p>

        <label style={s.label}>Quantidade (+ entrada / − perda)</label>
        <input
          style={s.input}
          type="number"
          step="0.001"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          placeholder="Ex: 10 ou -3"
          autoFocus
        />

        <label style={s.label}>Observação</label>
        <input
          style={s.input}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          placeholder="Motivo do ajuste"
        />

        {erro && <p style={s.erro}>{erro}</p>}

        <div style={s.modalAcoes}>
          <button type="button" style={s.btnCancelar} onClick={onFechar}>Cancelar</button>
          <button type="submit" style={s.btnPrimario} disabled={salvando}>
            {salvando ? 'Salvando...' : 'Confirmar ajuste'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function EstoqueList() {
  const [produtos, setProdutos] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [ajustando, setAjustando] = useState(null);

  useEffect(() => { carregar(); }, []);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      const res = await ProductService.listar({ ativo: true });
      setProdutos(res.data?.data || res.data || []);
    } catch {
      setErro('Erro ao carregar produtos.');
    } finally {
      setLoading(false);
    }
  }

  const filtrados = produtos.filter((p) =>
    (p.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.code || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={s.container}>
      <EstoqueNav />

      <input
        style={s.search}
        placeholder="Buscar por nome ou código..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <p style={s.sub}>{filtrados.length} produto(s)</p>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : filtrados.length === 0 ? (
        <div style={s.vazio}><p>Nenhum produto encontrado.</p></div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 1 }}>Código</span>
            <span style={{ flex: 3 }}>Produto</span>
            <span style={{ flex: 0.8, textAlign: 'center' }}>Unid.</span>
            <span style={{ flex: 1.2, textAlign: 'right' }}>Saldo atual</span>
            <span style={{ flex: 1.2, textAlign: 'right' }}>Estoque mín.</span>
            <span style={{ flex: 0.9, textAlign: 'center' }}>Ações</span>
          </div>
          {filtrados.map((p) => {
            const abaixo = p.estoque_minimo != null && Number(p.estoque_atual) <= Number(p.estoque_minimo);
            return (
              <div key={p.id} style={s.row}>
                <span style={{ flex: 1, fontFamily: 'monospace', color: '#6b7280' }}>{p.code || '—'}</span>
                <span style={{ flex: 3, fontWeight: 600 }}>{p.name}</span>
                <span style={{ flex: 0.8, textAlign: 'center', color: '#6b7280' }}>{p.unit}</span>
                <span style={{ flex: 1.2, textAlign: 'right', fontWeight: 700, color: abaixo ? '#dc2626' : '#1a1a2e' }}>
                  {fmtQtd(p.estoque_atual)}
                </span>
                <span style={{ flex: 1.2, textAlign: 'right', color: '#6b7280' }}>
                  {p.estoque_minimo != null ? fmtQtd(p.estoque_minimo) : '—'}
                </span>
                <span style={{ flex: 0.9, textAlign: 'center' }}>
                  <button style={s.btnAjuste} onClick={() => setAjustando(p)}>Ajustar</button>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {ajustando && (
        <AjusteModal
          produto={ajustando}
          onFechar={() => setAjustando(null)}
          onConfirmado={() => { setAjustando(null); carregar(); }}
        />
      )}
    </div>
  );
}

const s = {
  container:  { maxWidth: 1100, margin: '0 auto', padding: '2rem 1rem' },
  search:     { width: '100%', padding: '0.6rem 1rem', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: '0.9rem', outline: 'none', marginBottom: '1rem', boxSizing: 'border-box' },
  sub:        { color: '#6b7280', fontSize: '0.875rem', marginBottom: '1rem' },
  erro:       { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  loading:    { textAlign: 'center', color: '#6b7280', padding: '2rem' },
  vazio:      { textAlign: 'center', padding: '3rem', color: '#6b7280' },
  tabela:     { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'hidden' },
  thead:      { display: 'flex', padding: '0.75rem 1.25rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' },
  row:        { display: 'flex', padding: '0.9rem 1.25rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem' },
  btnAjuste:  { background: '#dcfce7', color: '#15803d', padding: '0.3rem 0.8rem', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
  overlay:    { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal:      { background: '#fff', borderRadius: 12, padding: '1.5rem', width: 'min(420px, 92vw)', display: 'flex', flexDirection: 'column' },
  modalTitulo:{ fontSize: '1.1rem', fontWeight: 700, color: '#1a1a2e' },
  modalSub:   { color: '#374151', marginTop: '0.25rem', fontWeight: 600 },
  modalSaldo: { color: '#6b7280', fontSize: '0.85rem', margin: '0.5rem 0 1rem' },
  label:      { fontSize: '0.8rem', fontWeight: 600, color: '#374151', marginBottom: '0.3rem', marginTop: '0.5rem' },
  input:      { padding: '0.55rem 0.8rem', borderRadius: 7, border: '1px solid #e5e7eb', fontSize: '0.9rem', outline: 'none' },
  modalAcoes: { display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' },
  btnCancelar:{ background: '#f3f4f6', color: '#374151', padding: '0.5rem 1rem', borderRadius: 7, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
  btnPrimario:{ background: '#1a1a2e', color: '#fff', padding: '0.5rem 1.1rem', borderRadius: 7, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
};
