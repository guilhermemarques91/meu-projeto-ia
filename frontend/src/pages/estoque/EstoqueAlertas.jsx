import { useState, useEffect } from 'react';
import EstoqueService from '../../services/estoque.service';
import EstoqueNav from './EstoqueNav';

function fmtQtd(val) {
  return parseFloat(val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

export default function EstoqueAlertas() {
  const [alertas, setAlertas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => { carregar(); }, []);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      const res = await EstoqueService.getAlertas();
      setAlertas(res.data?.data || res.data || []);
    } catch {
      setErro('Erro ao carregar alertas de estoque.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={s.container}>
      <EstoqueNav />

      <p style={s.sub}>
        {alertas.length} produto(s) no ou abaixo do estoque mínimo
      </p>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : alertas.length === 0 ? (
        <div style={s.vazio}>
          <p>Nenhum produto abaixo do estoque mínimo.</p>
        </div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 1 }}>Código</span>
            <span style={{ flex: 3 }}>Produto</span>
            <span style={{ flex: 0.8, textAlign: 'center' }}>Unid.</span>
            <span style={{ flex: 1.2, textAlign: 'right' }}>Saldo atual</span>
            <span style={{ flex: 1.2, textAlign: 'right' }}>Estoque mín.</span>
            <span style={{ flex: 1.2, textAlign: 'right' }}>Repor</span>
          </div>
          {alertas.map((p) => {
            const repor = Math.max(0, Number(p.estoque_minimo) - Number(p.estoque_atual));
            return (
              <div key={p.id} style={s.row}>
                <span style={{ flex: 1, fontFamily: 'monospace', color: '#6b7280' }}>{p.code || '—'}</span>
                <span style={{ flex: 3, fontWeight: 600 }}>{p.name}</span>
                <span style={{ flex: 0.8, textAlign: 'center', color: '#6b7280' }}>{p.unit}</span>
                <span style={{ flex: 1.2, textAlign: 'right', fontWeight: 700, color: '#dc2626' }}>
                  {fmtQtd(p.estoque_atual)}
                </span>
                <span style={{ flex: 1.2, textAlign: 'right', color: '#6b7280' }}>{fmtQtd(p.estoque_minimo)}</span>
                <span style={{ flex: 1.2, textAlign: 'right', fontWeight: 600, color: '#f59e0b' }}>{fmtQtd(repor)}</span>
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
  sub:        { color: '#6b7280', fontSize: '0.875rem', marginBottom: '1rem' },
  erro:       { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  loading:    { textAlign: 'center', color: '#6b7280', padding: '2rem' },
  vazio:      { textAlign: 'center', padding: '3rem', color: '#15803d' },
  tabela:     { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'hidden' },
  thead:      { display: 'flex', padding: '0.75rem 1.25rem', background: '#fef2f2', borderBottom: '1px solid #fecaca', fontSize: '0.78rem', fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' },
  row:        { display: 'flex', padding: '0.9rem 1.25rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem' },
};
