import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthService from '../services/auth.service';
import api from '../services/api';

const MODULOS = [
  { icon: '🛒', label: 'Compras',       sub: 'Pedidos e fornecedores', rota: '/compras',           cor: '#3b82f6', bg: '#eff6ff' },
  { icon: '🚚', label: 'Fornecedores',   sub: 'Cadastro e produtos',    rota: '/fornecedores',      cor: '#14b8a6', bg: '#f0fdfa' },
  { icon: '👥', label: 'Clientes/Forn.', sub: 'Cadastro fiscal e CRM',  rota: '/crm/clientes',      cor: '#0ea5e9', bg: '#f0f9ff' },
  { icon: '📦', label: 'Estoque',        sub: 'Produtos e entradas',    rota: '/estoque',           cor: '#10b981', bg: '#f0fdf4' },
  { icon: '🍽️', label: 'Cardápio',      sub: 'Itens e categorias',     rota: '/cardapio',          cor: '#f59e0b', bg: '#fffbeb' },
  { icon: '💳', label: 'PDV / Vendas',   sub: 'Caixa e pedidos',        rota: '/pdv',               cor: '#ef4444', bg: '#fef2f2' },
  { icon: '💰', label: 'Financeiro',     sub: 'Receitas e despesas',    rota: '/financeiro',        cor: '#8b5cf6', bg: '#f5f3ff' },
  { icon: '📊', label: 'Relatórios',     sub: 'Análises e gráficos',    rota: '/relatorios',        cor: '#06b6d4', bg: '#ecfeff' },
  { icon: '⚙️', label: 'Configurações', sub: 'Sistema e preferências', rota: '/configuracoes',     cor: '#6b7280', bg: '#f9fafb' },
];

const ATIVIDADES_MOCK = [
  { icon: '🛒', texto: 'PO-001 enviado para fornecedor',  tempo: '2 min atrás',  cor: '#3b82f6' },
  { icon: '👤', texto: 'Login: admin@erp.local',          tempo: '15 min atrás', cor: '#10b981' },
  { icon: '📦', texto: 'Estoque atualizado — Produto A',  tempo: '1h atrás',     cor: '#f59e0b' },
  { icon: '💳', texto: 'Venda #042 finalizada — R$148,00',tempo: '2h atrás',     cor: '#ef4444' },
  { icon: '👥', texto: 'Novo usuário criado: operador',   tempo: '3h atrás',     cor: '#8b5cf6' },
];

function useRelogio() {
  const [agora, setAgora] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return agora;
}

function StatCard({ icon, label, valor, sub, cor }) {
  return (
    <div style={{ ...s.statCard, borderTop: `4px solid ${cor}` }}>
      <div style={s.statIcon}>{icon}</div>
      <div>
        <p style={s.statLabel}>{label}</p>
        <p style={{ ...s.statValor, color: cor }}>{valor}</p>
        {sub && <p style={s.statSub}>{sub}</p>}
      </div>
    </div>
  );
}

function ModuloCard({ modulo }) {
  const navigate = useNavigate();
  const [hover, setHover] = useState(false);

  return (
    <button
      onClick={() => navigate(modulo.rota)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...s.moduloCard,
        background:   hover ? modulo.bg  : '#fff',
        borderColor:  hover ? modulo.cor : '#e5e7eb',
        transform:    hover ? 'translateY(-4px)' : 'none',
        boxShadow:    hover ? `0 8px 24px ${modulo.cor}30` : '0 2px 8px rgba(0,0,0,0.06)',
      }}
    >
      <span style={{ ...s.moduloIcon, background: modulo.bg, color: modulo.cor }}>
        {modulo.icon}
      </span>
      <span style={s.moduloLabel}>{modulo.label}</span>
      <span style={s.moduloSub}>{modulo.sub}</span>
    </button>
  );
}

export default function Dashboard() {
  const navigate  = useNavigate();
  const user      = AuthService.getUser();
  const agora     = useRelogio();
  const [stats, setStats] = useState({ posAbertas: '—', pedidosHoje: '—', faturamento: '—', mesas: '—' });

  useEffect(() => {
    // Busca estatísticas reais do backend quando disponíveis
    api.get('/api/purchase-orders?status=draft').then((r) => {
      setStats((prev) => ({ ...prev, posAbertas: r.data?.count ?? r.data?.data?.length ?? 0 }));
    }).catch(() => {});
  }, []);

  const dataFmt = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
  const horaFmt = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  function handleLogout() {
    AuthService.logout();
    navigate('/login');
  }

  return (
    <div style={s.page}>
      {/* ── Header ── */}
      <header style={s.header}>
        <div style={s.headerLeft}>
          <span style={s.logoIcon}>🍽️</span>
          <div>
            <span style={s.logoNome}>ERP System</span>
            <span style={s.logoBadge}>Restaurante</span>
          </div>
        </div>

        <div style={s.headerCenter}>
          <p style={s.headerData}>{dataFmt}</p>
          <p style={s.headerHora}>{horaFmt}</p>
        </div>

        <div style={s.headerRight}>
          <div style={s.userInfo}>
            <div style={s.avatar}>{user?.nome?.[0]?.toUpperCase() || 'U'}</div>
            <div>
              <p style={s.userName}>{user?.nome || 'Usuário'}</p>
              <p style={s.userPerfil}>{user?.perfil}</p>
            </div>
          </div>
          <button onClick={handleLogout} style={s.btnSair}>Sair</button>
        </div>
      </header>

      <main style={s.main}>
        {/* ── Boas-vindas ── */}
        <div style={s.bemVindo}>
          <h1 style={s.bemVindoTitulo}>Olá, {user?.nome?.split(' ')[0]}! 👋</h1>
          <p style={s.bemVindoSub}>Aqui está o resumo do seu dia</p>
        </div>

        {/* ── Estatísticas ── */}
        <div style={s.statsGrid}>
          <StatCard icon="🛒" label="POs em Aberto"   valor={stats.posAbertas} sub="Rascunhos + Enviados" cor="#3b82f6" />
          <StatCard icon="💳" label="Pedidos Hoje"    valor={stats.pedidosHoje} sub="Últimas 24h"          cor="#ef4444" />
          <StatCard icon="💰" label="Faturamento"     valor={stats.faturamento} sub="Hoje"                 cor="#10b981" />
          <StatCard icon="🪑" label="Mesas Ocupadas"  valor={stats.mesas}       sub="Neste momento"        cor="#f59e0b" />
        </div>

        {/* ── Módulos + Atividade ── */}
        <div style={s.conteudo}>
          {/* Grid de módulos */}
          <div style={{ flex: 2 }}>
            <h2 style={s.secaoTitulo}>Módulos</h2>
            <div style={s.modulosGrid}>
              {MODULOS.map((m) => <ModuloCard key={m.rota} modulo={m} />)}
            </div>
          </div>

          {/* Atividade recente */}
          <div style={{ flex: 1, minWidth: 260 }}>
            <h2 style={s.secaoTitulo}>Atividade Recente</h2>
            <div style={s.atividadeCard}>
              {ATIVIDADES_MOCK.map((a, i) => (
                <div key={i} style={{ ...s.atividadeItem, borderLeft: `3px solid ${a.cor}` }}>
                  <span style={s.atividadeIcon}>{a.icon}</span>
                  <div>
                    <p style={s.atividadeTexto}>{a.texto}</p>
                    <p style={s.atividadeTempo}>{a.tempo}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

const s = {
  page:       { minHeight: '100vh', background: '#f4f6f9', display: 'flex', flexDirection: 'column' },

  // Header
  header:     { background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)', color: '#fff', padding: '0.9rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 16px rgba(0,0,0,0.25)' },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  logoIcon:   { fontSize: '2rem' },
  logoNome:   { fontSize: '1.15rem', fontWeight: 800, display: 'block' },
  logoBadge:  { fontSize: '0.7rem', background: '#0f3460', color: '#93c5fd', padding: '0.1rem 0.5rem', borderRadius: 10, fontWeight: 600 },
  headerCenter:{ textAlign: 'center' },
  headerData: { fontSize: '0.8rem', color: '#94a3b8', textTransform: 'capitalize' },
  headerHora: { fontSize: '1.1rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.05em' },
  headerRight:{ display: 'flex', alignItems: 'center', gap: '1rem' },
  userInfo:   { display: 'flex', alignItems: 'center', gap: '0.65rem' },
  avatar:     { width: 38, height: 38, borderRadius: '50%', background: '#0f3460', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', fontWeight: 700, border: '2px solid #3b82f6' },
  userName:   { fontSize: '0.875rem', fontWeight: 600 },
  userPerfil: { fontSize: '0.72rem', color: '#94a3b8', textTransform: 'capitalize' },
  btnSair:    { background: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)', padding: '0.4rem 1rem', borderRadius: 7, fontSize: '0.85rem', fontWeight: 600 },

  // Main
  main:       { flex: 1, maxWidth: 1280, width: '100%', margin: '0 auto', padding: '2rem 1.5rem' },
  bemVindo:   { marginBottom: '1.75rem' },
  bemVindoTitulo: { fontSize: '1.6rem', fontWeight: 800, color: '#1a1a2e' },
  bemVindoSub:    { color: '#6b7280', marginTop: '0.25rem' },

  // Estatísticas
  statsGrid:  { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' },
  statCard:   { background: '#fff', borderRadius: 12, padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  statIcon:   { fontSize: '2rem' },
  statLabel:  { fontSize: '0.78rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' },
  statValor:  { fontSize: '1.6rem', fontWeight: 800, lineHeight: 1.2 },
  statSub:    { fontSize: '0.72rem', color: '#9ca3af', marginTop: '0.1rem' },

  // Layout central
  conteudo:   { display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' },
  secaoTitulo:{ fontSize: '0.85rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '1rem' },

  // Módulos
  modulosGrid:{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '1rem' },
  moduloCard: { background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 14, padding: '1.4rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', transition: 'all 0.2s ease', textAlign: 'center' },
  moduloIcon: { fontSize: '1.8rem', width: 52, height: 52, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  moduloLabel:{ fontSize: '0.92rem', fontWeight: 700, color: '#1a1a2e' },
  moduloSub:  { fontSize: '0.73rem', color: '#9ca3af' },

  // Atividade
  atividadeCard: { background: '#fff', borderRadius: 12, padding: '0.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: '0.25rem' },
  atividadeItem: { display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.75rem', borderRadius: 8, marginLeft: '0.25rem' },
  atividadeIcon: { fontSize: '1.1rem', marginTop: '0.1rem' },
  atividadeTexto:{ fontSize: '0.82rem', color: '#374151', fontWeight: 500 },
  atividadeTempo:{ fontSize: '0.72rem', color: '#9ca3af', marginTop: '0.15rem' },
};
