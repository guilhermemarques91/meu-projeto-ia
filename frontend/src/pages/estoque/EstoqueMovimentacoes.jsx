import { useState, useEffect } from 'react';
import EstoqueService from '../../services/estoque.service';
import ProductService from '../../services/product.service';
import EstoqueNav from './EstoqueNav';

const TIPO_META = {
  entrada: { label: 'Entrada', cor: '#10b981' },
  saida:   { label: 'Saída',   cor: '#ef4444' },
  ajuste:  { label: 'Ajuste',  cor: '#3b82f6' },
  perda:   { label: 'Perda',   cor: '#f59e0b' },
};

function fmtQtd(val) {
  return parseFloat(val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}
function fmtDataHora(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function EstoqueMovimentacoes() {
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [filtros, setFiltros] = useState({ produto_id: '', tipo: '', inicio: '', fim: '' });
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    ProductService.listar({ ativo: true })
      .then((res) => setProdutos(res.data?.data || res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => { carregar(); }, [filtros]);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      // Remove filtros vazios antes de enviar.
      const params = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v));
      const res = await EstoqueService.getMovimentacoes(params);
      setMovimentacoes(res.data?.data || res.data || []);
    } catch {
      setErro('Erro ao carregar movimentações.');
    } finally {
      setLoading(false);
    }
  }

  function setFiltro(campo, valor) {
    setFiltros((prev) => ({ ...prev, [campo]: valor }));
  }

  return (
    <div style={s.container}>
      <EstoqueNav />

      <div style={s.filtros}>
        <select style={s.input} value={filtros.produto_id} onChange={(e) => setFiltro('produto_id', e.target.value)}>
          <option value="">Todos os produtos</option>
          {produtos.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select style={s.input} value={filtros.tipo} onChange={(e) => setFiltro('tipo', e.target.value)}>
          <option value="">Todos os tipos</option>
          {Object.entries(TIPO_META).map(([val, m]) => <option key={val} value={val}>{m.label}</option>)}
        </select>
        <input style={s.input} type="date" value={filtros.inicio} onChange={(e) => setFiltro('inicio', e.target.value)} />
        <input style={s.input} type="date" value={filtros.fim} onChange={(e) => setFiltro('fim', e.target.value)} />
      </div>

      <p style={s.sub}>{movimentacoes.length} movimentação(ões)</p>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : movimentacoes.length === 0 ? (
        <div style={s.vazio}><p>Nenhuma movimentação encontrada.</p></div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 1.4 }}>Data</span>
            <span style={{ flex: 2.6 }}>Produto</span>
            <span style={{ flex: 1, textAlign: 'center' }}>Tipo</span>
            <span style={{ flex: 1, textAlign: 'right' }}>Qtd.</span>
            <span style={{ flex: 1, textAlign: 'right' }}>Saldo após</span>
            <span style={{ flex: 1, textAlign: 'center' }}>Origem</span>
          </div>
          {movimentacoes.map((m) => {
            const tipo = TIPO_META[m.tipo] || { label: m.tipo, cor: '#6b7280' };
            return (
              <div key={m.id} style={s.row}>
                <span style={{ flex: 1.4, color: '#6b7280' }}>{fmtDataHora(m.criado_em)}</span>
                <span style={{ flex: 2.6, fontWeight: 600 }}>{m.produto_nome || '—'}</span>
                <span style={{ flex: 1, textAlign: 'center' }}>
                  <span style={{ ...s.badge, background: tipo.cor }}>{tipo.label}</span>
                </span>
                <span style={{ flex: 1, textAlign: 'right', fontWeight: 600 }}>{fmtQtd(m.quantidade)}</span>
                <span style={{ flex: 1, textAlign: 'right', color: '#374151' }}>{fmtQtd(m.saldo_depois)}</span>
                <span style={{ flex: 1, textAlign: 'center', color: '#9ca3af', fontSize: '0.8rem' }}>{m.origem || '—'}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const s = {
  container:  { maxWidth: 1100, margin: '0 auto', padding: '2rem 1rem' },
  filtros:    { display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' },
  input:      { padding: '0.5rem 0.7rem', borderRadius: 7, border: '1px solid #e5e7eb', fontSize: '0.85rem', outline: 'none' },
  sub:        { color: '#6b7280', fontSize: '0.875rem', marginBottom: '1rem' },
  erro:       { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  loading:    { textAlign: 'center', color: '#6b7280', padding: '2rem' },
  vazio:      { textAlign: 'center', padding: '3rem', color: '#6b7280' },
  tabela:     { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'hidden' },
  thead:      { display: 'flex', padding: '0.75rem 1.25rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' },
  row:        { display: 'flex', padding: '0.9rem 1.25rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem' },
  badge:      { color: '#fff', padding: '0.2rem 0.55rem', borderRadius: 10, fontSize: '0.72rem', fontWeight: 700 },
};
