import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CustomerService from '../../services/customer.service';
import OpportunityService from '../../services/opportunity.service';
import ActivityService from '../../services/activity.service';
import CrmNav from '../../components/CrmNav';

const OPP_STATUS = {
  prospeccao:      { label: 'Prospecção',     cor: '#6b7280' },
  negociacao:      { label: 'Negociação',     cor: '#3b82f6' },
  proposta:        { label: 'Proposta',       cor: '#f59e0b' },
  fechado_ganho:   { label: 'Fechado/Ganho',  cor: '#10b981' },
  fechado_perdido: { label: 'Fechado/Perdido',cor: '#ef4444' },
  cancelado:       { label: 'Cancelado',      cor: '#9ca3af' },
};

const PAPEL_META = { cliente: { label: 'Cliente', cor: '#3b82f6' }, fornecedor: { label: 'Fornecedor', cor: '#10b981' }, ambos: { label: 'Cli/Forn.', cor: '#8b5cf6' } };
const ACT_TIPO   = { call: 'Ligação', email: 'E-mail', meeting: 'Reunião', note: 'Nota' };
const REGIMES    = { 1: 'Simples Nacional', 2: 'Simples Nacional – Excesso', 3: 'Regime Normal' };

function Campo({ label, value }) {
  if (!value) return null;
  return (
    <div style={dc.detalhe}>
      <span style={dc.detalheLabel}>{label}</span>
      <span style={dc.detalheValor}>{value}</span>
    </div>
  );
}

const CONTATO_VAZIO = { nome: '', cargo: '', email: '', telefone: '', principal: false };

export default function CustomerDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [cliente, setCliente] = useState(null);
  const [contatos, setContatos] = useState([]);
  const [opps, setOpps] = useState([]);
  const [atividades, setAtividades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState('fiscal');
  const [erro, setErro] = useState('');
  const [modalContato, setModalContato] = useState(false);
  const [novoContato, setNovoContato] = useState(CONTATO_VAZIO);
  const [salvandoContato, setSalvandoContato] = useState(false);
  const [erroContato, setErroContato] = useState('');

  useEffect(() => { carregar(); }, [id]);

  async function carregar() {
    setLoading(true);
    try {
      const [c, ct, o, a] = await Promise.all([
        CustomerService.buscarPorId(id),
        CustomerService.listarContatos(id),
        OpportunityService.listar({ customer_id: id }),
        ActivityService.listar({ customer_id: id }),
      ]);
      setCliente(c);
      setContatos(ct.data || []);
      setOpps(o.data || []);
      setAtividades(a.data || []);
    } catch {
      setErro('Erro ao carregar cadastro.');
    } finally {
      setLoading(false);
    }
  }

  function abrirModalContato() {
    setNovoContato(CONTATO_VAZIO);
    setErroContato('');
    setModalContato(true);
  }

  async function salvarContato(e) {
    e.preventDefault();
    if (!novoContato.nome.trim()) { setErroContato('Nome é obrigatório.'); return; }
    setSalvandoContato(true);
    setErroContato('');
    try {
      await CustomerService.criarContato(id, novoContato);
      const ct = await CustomerService.listarContatos(id);
      setContatos(ct.data || []);
      setModalContato(false);
    } catch (err) {
      setErroContato(err.response?.data?.error || 'Erro ao salvar contato.');
    } finally {
      setSalvandoContato(false);
    }
  }

  async function excluirContato(contactId) {
    if (!window.confirm('Remover este contato?')) return;
    try {
      await CustomerService.deletarContato(contactId);
      setContatos(prev => prev.filter(c => c.id !== contactId));
    } catch {
      alert('Erro ao remover contato.');
    }
  }

  if (loading) return <><CrmNav /><p style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>Carregando...</p></>;
  if (erro)    return <><CrmNav /><p style={{ textAlign: 'center', padding: '3rem', color: '#dc2626' }}>{erro}</p></>;
  if (!cliente) return null;

  const papel = PAPEL_META[cliente.papel] || { label: cliente.papel, cor: '#6b7280' };
  const endereco = [cliente.logradouro, cliente.numero, cliente.complemento].filter(Boolean).join(', ');
  const endereco2 = [cliente.bairro, cliente.cidade, cliente.estado].filter(Boolean).join(' – ');

  return (
    <>
    <CrmNav />
    <div style={s.container}>
      {/* ── Cabeçalho ── */}
      <div style={s.topBar}>
        <button style={s.btnVoltar} onClick={() => navigate('/crm/clientes')}>← Clientes/Fornecedores</button>
        <div style={s.headerRow}>
          <div>
            <h2 style={s.title}>{cliente.nome}</h2>
            {cliente.nome_fantasia && <p style={s.fantasia}>{cliente.nome_fantasia}</p>}
            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
              <span style={{ ...s.badge, background: cliente.tipo === 'pj' ? '#3b82f6' : '#8b5cf6' }}>
                {cliente.tipo.toUpperCase()}
              </span>
              <span style={{ ...s.badge, background: papel.cor }}>{papel.label}</span>
              {cliente.cpf_cnpj && <span style={s.cnpjTag}>{cliente.cpf_cnpj}</span>}
            </div>
          </div>
          <button style={s.btnEditar} onClick={() => navigate(`/crm/clientes/${id}/editar`)}>Editar</button>
        </div>
      </div>

      {/* ── Cards de resumo ── */}
      <div style={s.stats}>
        <div style={s.stat}><strong>{opps.length}</strong><span>Oportunidades</span></div>
        <div style={s.stat}><strong>R$ {opps.reduce((a, o) => a + parseFloat(o.valor || 0), 0).toFixed(2)}</strong><span>Valor total</span></div>
        <div style={s.stat}><strong>{atividades.length}</strong><span>Atividades</span></div>
        <div style={s.stat}><strong>{atividades.filter(a => a.status === 'pendente').length}</strong><span>Pendentes</span></div>
      </div>

      {/* ── Abas ── */}
      <div style={s.abas}>
        {[['fiscal', 'Dados Fiscais'], ['contatos', 'Contatos'], ['oportunidades', 'Oportunidades'], ['atividades', 'Atividades']].map(([k, l]) => (
          <button key={k} style={{ ...s.aba, ...(abaAtiva === k ? s.abaAtiva : {}) }} onClick={() => setAbaAtiva(k)}>{l}</button>
        ))}
      </div>

      <div style={s.card}>
        {/* ── Dados Fiscais ── */}
        {abaAtiva === 'fiscal' && (
          <>
            <div style={dc.grid2}>
              <div>
                <p style={dc.secao}>Identificação</p>
                <Campo label="Razão Social / Nome" value={cliente.nome} />
                <Campo label="Nome Fantasia"        value={cliente.nome_fantasia} />
                <Campo label={cliente.tipo === 'pj' ? 'CNPJ' : 'CPF'} value={cliente.cpf_cnpj} />
                <Campo label="Inscrição Estadual"   value={cliente.ie} />
                <Campo label="IE Subst. Tributária" value={cliente.ie_st} />
                <Campo label="Inscrição Municipal"  value={cliente.im} />
                <Campo label="SUFRAMA"              value={cliente.suframa} />
                <Campo label="Regime Tributário"    value={REGIMES[cliente.regime_tributario]} />
                <Campo label="CNAE"                 value={cliente.cnae ? `${cliente.cnae} – ${cliente.cnae_descricao || ''}` : null} />
                <Campo label="Natureza Jurídica"    value={cliente.natureza_juridica} />
              </div>
              <div>
                <p style={dc.secao}>Contato</p>
                <Campo label="E-mail"    value={cliente.email} />
                <Campo label="Telefone"  value={cliente.telefone} />
                <Campo label="Celular"   value={cliente.celular} />
                <Campo label="Website"   value={cliente.website} />
                <p style={{ ...dc.secao, marginTop: '1.25rem' }}>Endereço</p>
                {endereco  && <Campo label="Logradouro" value={endereco} />}
                {endereco2 && <Campo label="Cidade/UF"  value={endereco2} />}
                <Campo label="CEP"           value={cliente.cep} />
                <Campo label="Código IBGE"   value={cliente.codigo_ibge} />
              </div>
            </div>
            {cliente.observacoes && (
              <div style={{ marginTop: '1rem', borderTop: '1px solid #f3f4f6', paddingTop: '1rem' }}>
                <p style={dc.secao}>Observações</p>
                <p style={{ color: '#374151', fontSize: '0.875rem', lineHeight: 1.6 }}>{cliente.observacoes}</p>
              </div>
            )}
          </>
        )}

        {/* ── Contatos ── */}
        {abaAtiva === 'contatos' && (
          <>
            <div style={s.cardHeader}>
              <h3 style={s.cardTitle}>Contatos</h3>
              <button style={s.btnAdd} onClick={abrirModalContato}>+ Adicionar</button>
            </div>
            {contatos.length === 0 ? <p style={s.vazio}>Nenhum contato cadastrado.</p> : (
              contatos.map(ct => (
                <div key={ct.id} style={s.itemRow}>
                  <div>
                    <strong>{ct.nome}</strong>
                    {ct.principal && <span style={{ ...s.badge, background: '#10b981', marginLeft: '0.5rem' }}>Principal</span>}
                    {ct.cargo && <span style={s.meta2}>{ct.cargo}</span>}
                  </div>
                  <div style={s.metaRight}>
                    {ct.email    && <span>{ct.email}</span>}
                    {ct.telefone && <span>{ct.telefone}</span>}
                    <button
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.8rem' }}
                      onClick={() => excluirContato(ct.id)}
                    >Remover</button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {/* ── Oportunidades ── */}
        {abaAtiva === 'oportunidades' && (
          <>
            <div style={s.cardHeader}>
              <h3 style={s.cardTitle}>Oportunidades</h3>
              <button style={s.btnAdd} onClick={() => navigate(`/crm/oportunidades/nova?cliente=${id}`)}>+ Nova</button>
            </div>
            {opps.length === 0 ? <p style={s.vazio}>Nenhuma oportunidade.</p> : (
              opps.map(o => {
                const st = OPP_STATUS[o.status] || { label: o.status, cor: '#6b7280' };
                return (
                  <div key={o.id} style={s.itemRow}>
                    <div>
                      <strong style={{ cursor: 'pointer', color: '#3730a3' }} onClick={() => navigate(`/crm/oportunidades/${o.id}`)}>{o.titulo}</strong>
                      <span style={{ ...s.badge, background: st.cor, marginLeft: '0.5rem' }}>{st.label}</span>
                    </div>
                    <strong>R$ {parseFloat(o.valor || 0).toFixed(2)}</strong>
                  </div>
                );
              })
            )}
          </>
        )}

        {/* ── Atividades ── */}
        {abaAtiva === 'atividades' && (
          <>
            <div style={s.cardHeader}>
              <h3 style={s.cardTitle}>Atividades</h3>
              <button style={s.btnAdd} onClick={() => navigate(`/crm/atividades/nova?cliente=${id}`)}>+ Nova</button>
            </div>
            {atividades.length === 0 ? <p style={s.vazio}>Nenhuma atividade.</p> : (
              atividades.map(a => (
                <div key={a.id} style={s.itemRow}>
                  <div>
                    <span style={{ ...s.badge, background: '#e0e7ff', color: '#3730a3', marginRight: '0.5rem' }}>{ACT_TIPO[a.tipo]}</span>
                    <strong>{a.titulo}</strong>
                    {a.status === 'concluido' && <span style={{ ...s.badge, background: '#10b981', marginLeft: '0.5rem' }}>Concluído</span>}
                    {a.status === 'pendente'  && <span style={{ ...s.badge, background: '#f59e0b', marginLeft: '0.5rem' }}>Pendente</span>}
                  </div>
                  {a.data_agendada && <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>{new Date(a.data_agendada).toLocaleString('pt-BR')}</span>}
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>

    {/* ── Modal Novo Contato ── */}
    {modalContato && (
      <>
        <div style={m.overlay} onClick={() => setModalContato(false)} />
        <div style={m.box} role="dialog" aria-modal="true">
          <div style={m.header}>
            <strong style={m.titulo}>Novo Contato</strong>
            <button style={m.fechar} onClick={() => setModalContato(false)}>✕</button>
          </div>
          <form onSubmit={salvarContato}>
            <div style={m.campo}>
              <label style={m.label}>Nome *</label>
              <input style={m.input} value={novoContato.nome} onChange={e => setNovoContato(p => ({ ...p, nome: e.target.value }))} placeholder="Nome do contato" />
            </div>
            <div style={m.campo}>
              <label style={m.label}>Cargo</label>
              <input style={m.input} value={novoContato.cargo} onChange={e => setNovoContato(p => ({ ...p, cargo: e.target.value }))} placeholder="Gerente, Diretor..." />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div style={m.campo}>
                <label style={m.label}>E-mail</label>
                <input style={m.input} type="email" value={novoContato.email} onChange={e => setNovoContato(p => ({ ...p, email: e.target.value }))} placeholder="email@exemplo.com" />
              </div>
              <div style={m.campo}>
                <label style={m.label}>Telefone</label>
                <input style={m.input} value={novoContato.telefone} onChange={e => setNovoContato(p => ({ ...p, telefone: e.target.value }))} placeholder="(00) 00000-0000" />
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#374151', margin: '0.75rem 0' }}>
              <input type="checkbox" checked={novoContato.principal} onChange={e => setNovoContato(p => ({ ...p, principal: e.target.checked }))} />
              Contato principal
            </label>
            {erroContato && <p style={{ color: '#dc2626', fontSize: '0.83rem', margin: '0 0 0.5rem' }}>{erroContato}</p>}
            <div style={m.rodape}>
              <button type="button" style={m.btnCancelar} onClick={() => setModalContato(false)}>Cancelar</button>
              <button type="submit" style={m.btnSalvar} disabled={salvandoContato}>
                {salvandoContato ? 'Salvando...' : 'Salvar Contato'}
              </button>
            </div>
          </form>
        </div>
      </>
    )}
    </>
  );
}

const s = {
  container:  { maxWidth: 1000, margin: '0 auto', padding: '2rem 1rem' },
  topBar:     { marginBottom: '1.25rem' },
  btnVoltar:  { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0, marginBottom: '0.5rem' },
  headerRow:  { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  title:      { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e', margin: 0 },
  fantasia:   { color: '#6b7280', fontSize: '0.95rem', margin: '0.2rem 0 0' },
  badge:      { color: '#fff', padding: '0.2rem 0.5rem', borderRadius: 10, fontSize: '0.7rem', fontWeight: 700 },
  cnpjTag:    { fontFamily: 'monospace', fontSize: '0.78rem', background: '#f3f4f6', color: '#374151', padding: '0.2rem 0.5rem', borderRadius: 6 },
  btnEditar:  { background: '#1a1a2e', color: '#fff', padding: '0.5rem 1rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 },
  stats:      { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.25rem' },
  stat:       { background: '#fff', borderRadius: 10, padding: '1rem', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', display: 'flex', flexDirection: 'column', gap: '0.2rem' },
  abas:       { display: 'flex', gap: '0.5rem', marginBottom: '1rem' },
  aba:        { padding: '0.5rem 1.2rem', borderRadius: 20, border: 'none', background: '#f3f4f6', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem' },
  abaAtiva:   { background: '#1a1a2e', color: '#fff' },
  card:       { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', padding: '1.5rem' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
  cardTitle:  { fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', margin: 0 },
  btnAdd:     { background: '#e0e7ff', color: '#3730a3', padding: '0.4rem 0.9rem', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 },
  vazio:      { color: '#9ca3af', textAlign: 'center', padding: '1.5rem 0' },
  itemRow:    { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 0', borderBottom: '1px solid #f3f4f6' },
  meta2:      { marginLeft: '0.5rem', color: '#6b7280', fontSize: '0.83rem' },
  metaRight:  { display: 'flex', gap: '1rem', color: '#6b7280', fontSize: '0.85rem' },
};

const dc = {
  grid2:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' },
  secao:       { fontSize: '0.75rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' },
  detalhe:     { display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid #f9fafb', gap: '0.5rem' },
  detalheLabel:{ fontSize: '0.8rem', color: '#9ca3af', flexShrink: 0 },
  detalheValor:{ fontSize: '0.85rem', color: '#1a1a2e', fontWeight: 500, textAlign: 'right' },
};

const m = {
  overlay:    { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 9998 },
  box:        { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 9999, background: '#fff', borderRadius: 14, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', padding: '1.75rem 2rem', width: 480, maxWidth: '92vw' },
  header:     { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' },
  titulo:     { fontSize: '1rem', color: '#1a1a2e' },
  fechar:     { background: 'none', border: 'none', fontSize: '1rem', color: '#9ca3af', cursor: 'pointer' },
  campo:      { display: 'flex', flexDirection: 'column', gap: '0.3rem', marginBottom: '0.75rem' },
  label:      { fontSize: '0.82rem', fontWeight: 600, color: '#374151' },
  input:      { padding: '0.55rem 0.8rem', borderRadius: 7, border: '1px solid #d1d5db', fontSize: '0.875rem', outline: 'none' },
  rodape:     { display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f3f4f6' },
  btnCancelar:{ padding: '0.5rem 1rem', borderRadius: 7, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: '0.875rem' },
  btnSalvar:  { padding: '0.5rem 1.25rem', borderRadius: 7, background: '#1a1a2e', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 },
};
