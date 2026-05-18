import { useNavigate, useLocation } from 'react-router-dom';

const ABAS = [
  { key: 'pedidos', label: 'Pedidos de Compra', rota: '/compras' },
  { key: 'notas',   label: 'Notas Fiscais',     rota: '/compras/notas' },
];

export default function ComprasNav({ acoes }) {
  const navigate  = useNavigate();
  const location  = useLocation();

  const abaAtiva = location.pathname.startsWith('/compras/notas') ? 'notas' : 'pedidos';

  return (
    <div style={s.wrapper}>
      {/* Linha superior: voltar + título + botões de ação */}
      <div style={s.top}>
        <button style={s.btnDash} onClick={() => navigate('/dashboard')}>
          ← Dashboard
        </button>
        <h2 style={s.titulo}>Compras</h2>
        <div style={s.acoes}>
          {acoes}
        </div>
      </div>

      {/* Abas */}
      <div style={s.abas}>
        {ABAS.map((a) => (
          <button
            key={a.key}
            onClick={() => navigate(a.rota)}
            style={{ ...s.aba, ...(abaAtiva === a.key ? s.abaAtiva : {}) }}
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const s = {
  wrapper:  { marginBottom: '1.5rem' },
  top:      { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem', flexWrap: 'wrap' },
  btnDash:  { background: 'none', color: '#6b7280', fontSize: '0.85rem', padding: '0.35rem 0.8rem', border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer', whiteSpace: 'nowrap' },
  titulo:   { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e', flex: 1 },
  acoes:    { display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
  abas:     { display: 'flex', borderBottom: '2px solid #e5e7eb' },
  aba:      { padding: '0.65rem 1.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#6b7280', background: 'none', border: 'none', borderBottom: '2px solid transparent', marginBottom: '-2px', cursor: 'pointer' },
  abaAtiva: { color: '#1a1a2e', borderBottomColor: '#1a1a2e' },
};
