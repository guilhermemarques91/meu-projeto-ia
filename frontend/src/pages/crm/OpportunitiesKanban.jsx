import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import OpportunityService from '../../services/opportunity.service';
import CrmNav from '../../components/CrmNav';

const COLUNAS = [
  { key: 'prospeccao',      label: 'Prospecção',     cor: '#6b7280' },
  { key: 'negociacao',      label: 'Negociação',      cor: '#3b82f6' },
  { key: 'proposta',        label: 'Proposta',        cor: '#f59e0b' },
  { key: 'fechado_ganho',   label: 'Fechado / Ganho', cor: '#10b981' },
  { key: 'fechado_perdido', label: 'Fechado / Perdido', cor: '#ef4444' },
];

export default function OpportunitiesKanban() {
  const navigate = useNavigate();
  const [opps, setOpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [movendo, setMovendo] = useState(null);

  useEffect(() => { carregar(); }, []);

  async function carregar() {
    setLoading(true);
    try {
      const res = await OpportunityService.listar();
      setOpps(res.data || []);
    } catch {
      setErro('Erro ao carregar oportunidades.');
    } finally {
      setLoading(false);
    }
  }

  function onDragStart(e, opp) {
    e.dataTransfer.setData('oppId', opp.id);
    e.dataTransfer.setData('fromStatus', opp.status);
  }

  function onDragOver(e) { e.preventDefault(); }

  async function onDrop(e, toStatus) {
    const oppId = e.dataTransfer.getData('oppId');
    const fromStatus = e.dataTransfer.getData('fromStatus');
    if (fromStatus === toStatus) return;
    setMovendo(oppId);
    try {
      await OpportunityService.moverStatus(oppId, toStatus);
      setOpps(prev => prev.map(o => o.id === oppId ? { ...o, status: toStatus } : o));
    } catch (err) {
      setErro(err.response?.data?.error || 'Transição inválida.');
      setTimeout(() => setErro(''), 3000);
    } finally {
      setMovendo(null);
    }
  }

  const totalPorColuna = (key) => opps
    .filter(o => o.status === key)
    .reduce((acc, o) => acc + parseFloat(o.valor || 0), 0);

  if (loading) return <><CrmNav /><p style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>Carregando...</p></>;

  return (
    <>
    <CrmNav />
    <div style={s.container}>
      <div style={s.header}>
        <div>
          <h2 style={s.title}>📊 Pipeline de Oportunidades</h2>
          <p style={s.sub}>{opps.length} oportunidade(s) · Arraste para mover entre etapas</p>
        </div>
        <button style={s.btnNovo} onClick={() => navigate('/crm/oportunidades/nova')}>
          + Nova Oportunidade
        </button>
      </div>

      {erro && <p style={s.erro}>{erro}</p>}

      <div style={s.board}>
        {COLUNAS.map(col => {
          const cards = opps.filter(o => o.status === col.key);
          return (
            <div
              key={col.key}
              style={s.coluna}
              onDragOver={onDragOver}
              onDrop={e => onDrop(e, col.key)}
            >
              <div style={s.colunaHeader}>
                <span style={{ ...s.dot, background: col.cor }} />
                <strong style={s.colunaLabel}>{col.label}</strong>
                <span style={s.colunaCount}>{cards.length}</span>
              </div>
              <div style={s.colunaTotal}>R$ {totalPorColuna(col.key).toFixed(2)}</div>

              <div style={s.cards}>
                {cards.map(opp => (
                  <div
                    key={opp.id}
                    draggable
                    onDragStart={e => onDragStart(e, opp)}
                    style={{ ...s.card, opacity: movendo === opp.id ? 0.5 : 1 }}
                  >
                    <div style={s.cardTitulo} onClick={() => navigate(`/crm/oportunidades/${opp.id}`)}>
                      {opp.titulo}
                    </div>
                    <div style={s.cardCliente}>{opp.customer_nome || '—'}</div>
                    <div style={s.cardFooter}>
                      <strong style={s.cardValor}>R$ {parseFloat(opp.valor || 0).toFixed(2)}</strong>
                      <span style={s.cardProb}>{opp.probabilidade}%</span>
                    </div>
                    {opp.data_prevista && (
                      <div style={s.cardData}>📅 {new Date(opp.data_prevista).toLocaleDateString('pt-BR')}</div>
                    )}
                  </div>
                ))}

                {cards.length === 0 && (
                  <div style={s.colunaVazia}>Nenhuma aqui</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );
}

const s = {
  container:    { maxWidth: 1400, margin: '0 auto', padding: '2rem 1rem' },
  header:       { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' },
  title:        { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e' },
  sub:          { color: '#6b7280', marginTop: '0.25rem', fontSize: '0.875rem' },
  btnNovo:      { background: '#1a1a2e', color: '#fff', padding: '0.6rem 1.2rem', borderRadius: 8, fontSize: '0.9rem', border: 'none', cursor: 'pointer' },
  erro:         { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  board:        { display: 'flex', gap: '1rem', overflowX: 'auto', alignItems: 'flex-start', paddingBottom: '1rem' },
  coluna:       { minWidth: 260, background: '#f9fafb', borderRadius: 12, padding: '1rem', flexShrink: 0 },
  colunaHeader: { display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' },
  dot:          { width: 10, height: 10, borderRadius: '50%', flexShrink: 0 },
  colunaLabel:  { fontSize: '0.85rem', fontWeight: 700, color: '#374151', flex: 1 },
  colunaCount:  { background: '#e5e7eb', color: '#6b7280', padding: '0.1rem 0.45rem', borderRadius: 10, fontSize: '0.75rem', fontWeight: 700 },
  colunaTotal:  { fontSize: '0.78rem', color: '#10b981', fontWeight: 600, marginBottom: '0.75rem' },
  cards:        { display: 'flex', flexDirection: 'column', gap: '0.6rem', minHeight: 60 },
  card:         { background: '#fff', borderRadius: 8, padding: '0.85rem', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', cursor: 'grab', userSelect: 'none' },
  cardTitulo:   { fontWeight: 600, fontSize: '0.875rem', color: '#1a1a2e', marginBottom: '0.25rem', cursor: 'pointer' },
  cardCliente:  { fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.5rem' },
  cardFooter:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  cardValor:    { fontSize: '0.875rem', color: '#1a1a2e' },
  cardProb:     { fontSize: '0.78rem', background: '#e0e7ff', color: '#3730a3', padding: '0.15rem 0.45rem', borderRadius: 8, fontWeight: 600 },
  cardData:     { fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.4rem' },
  colunaVazia:  { textAlign: 'center', color: '#d1d5db', fontSize: '0.8rem', padding: '1rem 0' },
};
