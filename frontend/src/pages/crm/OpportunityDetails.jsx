import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import OpportunityService from '../../services/opportunity.service';
import ActivityService from '../../services/activity.service';
import CrmNav from '../../components/CrmNav';

const STATUS_META = {
  prospeccao:      { label: 'Prospecção',     cor: '#6b7280' },
  negociacao:      { label: 'Negociação',     cor: '#3b82f6' },
  proposta:        { label: 'Proposta',       cor: '#f59e0b' },
  fechado_ganho:   { label: 'Fechado/Ganho',  cor: '#10b981' },
  fechado_perdido: { label: 'Fechado/Perdido',cor: '#ef4444' },
  cancelado:       { label: 'Cancelado',      cor: '#9ca3af' },
};

const NEXT = {
  prospeccao:  ['negociacao', 'cancelado'],
  negociacao:  ['proposta', 'fechado_perdido', 'cancelado'],
  proposta:    ['fechado_ganho', 'fechado_perdido', 'cancelado'],
};

const ACT_TIPO = { call: 'Ligação', email: 'E-mail', meeting: 'Reunião', note: 'Nota' };

export default function OpportunityDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [opp, setOpp] = useState(null);
  const [atividades, setAtividades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => { carregar(); }, [id]);

  async function carregar() {
    setLoading(true);
    try {
      const [o, a] = await Promise.all([
        OpportunityService.buscarPorId(id),
        ActivityService.listar({ opportunity_id: id }),
      ]);
      setOpp(o);
      setAtividades(a.data || []);
    } catch {
      setErro('Erro ao carregar oportunidade.');
    } finally {
      setLoading(false);
    }
  }

  async function moverStatus(novoStatus) {
    try {
      const res = await OpportunityService.moverStatus(id, novoStatus);
      setOpp(res.data);
    } catch (err) {
      setErro(err.response?.data?.error || 'Transição inválida.');
    }
  }

  if (loading) return <><CrmNav /><p style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>Carregando...</p></>;
  if (erro && !opp) return <><CrmNav /><p style={{ textAlign: 'center', padding: '3rem', color: '#dc2626' }}>{erro}</p></>;
  if (!opp) return null;

  const st = STATUS_META[opp.status] || { label: opp.status, cor: '#6b7280' };
  const proximos = NEXT[opp.status] || [];

  return (
    <>
    <CrmNav />
    <div style={s.container}>
      <div style={s.header}>
        <button style={s.btnVoltar} onClick={() => navigate('/crm/oportunidades')}>← Pipeline</button>
        <div style={s.headerRow}>
          <div>
            <h2 style={s.title}>{opp.titulo}</h2>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.4rem' }}>
              <span style={{ ...s.badge, background: st.cor }}>{st.label}</span>
              <span style={s.numero}>{opp.numero}</span>
            </div>
          </div>
          <button style={s.btnEditar} onClick={() => navigate(`/crm/oportunidades/${id}/editar`)}>Editar</button>
        </div>
      </div>

      {erro && <p style={s.erro}>{erro}</p>}

      <div style={s.grid}>
        <div style={s.card}>
          <h3 style={s.cardTitle}>Detalhes</h3>
          <div style={s.detalheRow}><span>Cliente</span><strong style={{ cursor: 'pointer', color: '#3730a3' }} onClick={() => navigate(`/crm/clientes/${opp.customer_id}`)}>{opp.customer_nome}</strong></div>
          <div style={s.detalheRow}><span>Valor</span><strong>R$ {parseFloat(opp.valor || 0).toFixed(2)}</strong></div>
          <div style={s.detalheRow}><span>Probabilidade</span><strong>{opp.probabilidade}%</strong></div>
          {opp.data_prevista && <div style={s.detalheRow}><span>Previsão</span><strong>{new Date(opp.data_prevista).toLocaleDateString('pt-BR')}</strong></div>}
          {opp.responsavel_nome && <div style={s.detalheRow}><span>Responsável</span><strong>{opp.responsavel_nome}</strong></div>}
          {opp.descricao && <p style={s.descricao}>{opp.descricao}</p>}
        </div>

        {proximos.length > 0 && (
          <div style={s.card}>
            <h3 style={s.cardTitle}>Avançar status</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {proximos.map(p => {
                const meta = STATUS_META[p] || { label: p, cor: '#6b7280' };
                return (
                  <button key={p} style={{ ...s.btnStatus, borderColor: meta.cor, color: meta.cor }} onClick={() => moverStatus(p)}>
                    → {meta.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div style={{ ...s.card, marginTop: '1rem' }}>
        <div style={s.cardHeader}>
          <h3 style={s.cardTitle}>Atividades</h3>
          <button style={s.btnAdd} onClick={() => navigate(`/crm/atividades/nova?oportunidade=${id}`)}>+ Nova Atividade</button>
        </div>
        {atividades.length === 0 ? (
          <p style={s.vazio}>Nenhuma atividade registrada.</p>
        ) : (
          atividades.map(a => (
            <div key={a.id} style={s.actRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ ...s.badge, background: '#e0e7ff', color: '#3730a3' }}>{ACT_TIPO[a.tipo]}</span>
                <strong style={{ fontSize: '0.9rem' }}>{a.titulo}</strong>
                {a.status === 'concluido' && <span style={{ ...s.badge, background: '#10b981' }}>✓</span>}
              </div>
              {a.data_agendada && <span style={s.dataAct}>{new Date(a.data_agendada).toLocaleString('pt-BR')}</span>}
            </div>
          ))
        )}
      </div>
    </div>
    </>
  );
}

const s = {
  container:  { maxWidth: 900, margin: '0 auto', padding: '2rem 1rem' },
  header:     { marginBottom: '1.5rem' },
  btnVoltar:  { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0, marginBottom: '0.5rem' },
  headerRow:  { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  title:      { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e', margin: 0 },
  badge:      { color: '#fff', padding: '0.2rem 0.6rem', borderRadius: 10, fontSize: '0.75rem', fontWeight: 700 },
  numero:     { fontSize: '0.8rem', color: '#9ca3af' },
  btnEditar:  { background: '#1a1a2e', color: '#fff', padding: '0.5rem 1rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 },
  erro:       { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  grid:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  card:       { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', padding: '1.5rem' },
  cardTitle:  { fontSize: '0.95rem', fontWeight: 700, color: '#1a1a2e', margin: '0 0 1rem' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
  detalheRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid #f3f4f6', fontSize: '0.875rem', color: '#6b7280' },
  descricao:  { marginTop: '1rem', color: '#374151', fontSize: '0.875rem', lineHeight: 1.6 },
  btnStatus:  { padding: '0.6rem 1rem', borderRadius: 8, background: '#fff', border: '1.5px solid', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem', textAlign: 'left' },
  btnAdd:     { background: '#e0e7ff', color: '#3730a3', padding: '0.4rem 0.9rem', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 },
  vazio:      { color: '#9ca3af', textAlign: 'center', padding: '1.5rem 0' },
  actRow:     { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0', borderBottom: '1px solid #f3f4f6' },
  dataAct:    { fontSize: '0.8rem', color: '#9ca3af' },
};
