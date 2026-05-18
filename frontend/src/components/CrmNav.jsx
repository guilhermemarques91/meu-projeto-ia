import { useNavigate, useLocation } from 'react-router-dom';

const LINKS = [
  { label: 'Clientes/Forn.',  rota: '/crm/clientes',      icon: '👤' },
  { label: 'Pipeline',        rota: '/crm/oportunidades', icon: '📊' },
  { label: 'Atividades',      rota: '/crm/atividades',    icon: '📋' },
];

export default function CrmNav() {
  const navigate  = useNavigate();
  const location  = useLocation();

  function ativo(rota) {
    return location.pathname.startsWith(rota);
  }

  return (
    <nav style={s.nav}>
      <div style={s.inner}>
        <button style={s.btnDash} onClick={() => navigate('/dashboard')}>
          ← Dashboard
        </button>
        <span style={s.divider} />
        <span style={s.titulo}>CRM</span>
        <div style={s.links}>
          {LINKS.map(l => (
            <button
              key={l.rota}
              onClick={() => navigate(l.rota)}
              style={{ ...s.link, ...(ativo(l.rota) ? s.linkAtivo : {}) }}
            >
              {l.icon} {l.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

const s = {
  nav:      { background: '#fff', borderBottom: '1px solid #e5e7eb', marginBottom: '0', position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  inner:    { maxWidth: 1400, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', height: 50 },
  btnDash:  { background: 'none', border: 'none', color: '#6b7280', fontSize: '0.83rem', fontWeight: 600, cursor: 'pointer', padding: '0.3rem 0.6rem', borderRadius: 6, whiteSpace: 'nowrap' },
  divider:  { width: 1, height: 20, background: '#e5e7eb', flexShrink: 0 },
  titulo:   { fontWeight: 800, color: '#1a1a2e', fontSize: '0.9rem', marginRight: '0.25rem' },
  links:    { display: 'flex', gap: '0.25rem' },
  link:     { background: 'none', border: 'none', color: '#6b7280', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', padding: '0.35rem 0.85rem', borderRadius: 6, transition: 'all 0.15s' },
  linkAtivo:{ background: '#f0f9ff', color: '#0ea5e9' },
};
