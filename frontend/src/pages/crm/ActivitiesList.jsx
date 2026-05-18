import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ActivityService from '../../services/activity.service';
import CrmNav from '../../components/CrmNav';

const TIPOS = { call: { label: 'Ligação', cor: '#3b82f6' }, email: { label: 'E-mail', cor: '#8b5cf6' }, meeting: { label: 'Reunião', cor: '#f59e0b' }, note: { label: 'Nota', cor: '#10b981' } };
const STATUS_COR = { pendente: '#f59e0b', concluido: '#10b981', cancelado: '#9ca3af' };

export default function ActivitiesList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [atividades, setAtividades] = useState([]);
  const [filtroStatus, setFiltroStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const clienteId     = searchParams.get('cliente') || '';
  const oportunidadeId = searchParams.get('oportunidade') || '';

  useEffect(() => { carregar(); }, [filtroStatus]);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      const filtros = {};
      if (filtroStatus)   filtros.status = filtroStatus;
      if (clienteId)      filtros.customer_id = clienteId;
      if (oportunidadeId) filtros.opportunity_id = oportunidadeId;
      const res = await ActivityService.listar(filtros);
      setAtividades(res.data || []);
    } catch {
      setErro('Erro ao carregar atividades.');
    } finally {
      setLoading(false);
    }
  }

  async function concluir(id) {
    try {
      await ActivityService.concluir(id);
      carregar();
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao concluir.');
    }
  }

  const novaUrl = clienteId ? `/crm/atividades/nova?cliente=${clienteId}` : oportunidadeId ? `/crm/atividades/nova?oportunidade=${oportunidadeId}` : '/crm/atividades/nova';

  return (
    <>
    <CrmNav />
    <div style={s.container}>
      <div style={s.header}>
        <div>
          <h2 style={s.title}>📋 Atividades</h2>
          <p style={s.sub}>{atividades.length} atividade(s)</p>
        </div>
        <button style={s.btnNovo} onClick={() => navigate(novaUrl)}>+ Nova Atividade</button>
      </div>

      <div style={s.filtros}>
        {['', 'pendente', 'concluido', 'cancelado'].map(st => (
          <button key={st} onClick={() => setFiltroStatus(st)} style={{ ...s.filtroBtn, background: filtroStatus === st ? '#1a1a2e' : '#f3f4f6', color: filtroStatus === st ? '#fff' : '#374151' }}>
            {st ? st.charAt(0).toUpperCase() + st.slice(1) : 'Todos'}
          </button>
        ))}
      </div>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : atividades.length === 0 ? (
        <div style={s.vazio}>
          <p>Nenhuma atividade encontrada.</p>
          <button style={s.btnNovo} onClick={() => navigate(novaUrl)}>Registrar primeira atividade</button>
        </div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 0.7 }}>Tipo</span>
            <span style={{ flex: 3 }}>Título</span>
            <span style={{ flex: 2 }}>Cliente</span>
            <span style={{ flex: 1.5 }}>Agendado</span>
            <span style={{ flex: 0.8 }}>Status</span>
            <span style={{ flex: 1, textAlign: 'center' }}>Ações</span>
          </div>
          {atividades.map(a => {
            const tipo = TIPOS[a.tipo] || { label: a.tipo, cor: '#6b7280' };
            return (
              <div key={a.id} style={s.row}>
                <span style={{ flex: 0.7 }}>
                  <span style={{ ...s.badge, background: tipo.cor }}>{tipo.label}</span>
                </span>
                <span style={{ flex: 3, fontWeight: 600 }}>{a.titulo}</span>
                <span style={{ flex: 2, color: '#6b7280', fontSize: '0.85rem' }}>{a.customer_nome || '—'}</span>
                <span style={{ flex: 1.5, color: '#6b7280', fontSize: '0.85rem' }}>
                  {a.data_agendada ? new Date(a.data_agendada).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                </span>
                <span style={{ flex: 0.8 }}>
                  <span style={{ ...s.badge, background: STATUS_COR[a.status] || '#9ca3af' }}>{a.status}</span>
                </span>
                <span style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '0.4rem' }}>
                  {a.status === 'pendente' && (
                    <button style={s.btnConcluir} onClick={() => concluir(a.id)}>✓</button>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
    </>
  );
}

const s = {
  container:  { maxWidth: 1100, margin: '0 auto', padding: '2rem 1rem' },
  header:     { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' },
  title:      { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e' },
  sub:        { color: '#6b7280', marginTop: '0.25rem', fontSize: '0.875rem' },
  btnNovo:    { background: '#1a1a2e', color: '#fff', padding: '0.6rem 1.2rem', borderRadius: 8, fontSize: '0.9rem', border: 'none', cursor: 'pointer' },
  filtros:    { display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' },
  filtroBtn:  { padding: '0.4rem 1rem', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
  erro:       { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  loading:    { textAlign: 'center', color: '#6b7280', padding: '2rem' },
  vazio:      { textAlign: 'center', padding: '3rem', color: '#6b7280', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' },
  tabela:     { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'hidden' },
  thead:      { display: 'flex', padding: '0.75rem 1.25rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontSize: '0.8rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' },
  row:        { display: 'flex', padding: '0.9rem 1.25rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem' },
  badge:      { color: '#fff', padding: '0.2rem 0.5rem', borderRadius: 10, fontSize: '0.72rem', fontWeight: 700 },
  btnConcluir:{ background: '#dcfce7', color: '#16a34a', padding: '0.3rem 0.7rem', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem' },
};
