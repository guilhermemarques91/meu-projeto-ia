import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import OpportunityService from '../../services/opportunity.service';
import CustomerService from '../../services/customer.service';
import CrmNav from '../../components/CrmNav';

const STATUS_OPTIONS = [
  { value: 'prospeccao',  label: 'Prospecção' },
  { value: 'negociacao',  label: 'Negociação' },
  { value: 'proposta',    label: 'Proposta' },
];

export default function OpportunityForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    customer_id: searchParams.get('cliente') || '',
    titulo: '',
    descricao: '',
    valor: '',
    probabilidade: 50,
    status: 'prospeccao',
    data_prevista: '',
    responsavel_id: '',
  });
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    CustomerService.listar({ ativo: true }).then(res => setClientes(res.data || []));
    if (isEdit) carregarOportunidade();
  }, [id]);

  async function carregarOportunidade() {
    try {
      const data = await OpportunityService.buscarPorId(id);
      setForm({
        customer_id: data.customer_id || '',
        titulo: data.titulo || '',
        descricao: data.descricao || '',
        valor: data.valor || '',
        probabilidade: data.probabilidade ?? 50,
        status: data.status || 'prospeccao',
        data_prevista: data.data_prevista ? data.data_prevista.slice(0, 10) : '',
        responsavel_id: data.responsavel_id || '',
      });
    } catch {
      setErro('Erro ao carregar oportunidade.');
    }
  }

  function set(field, value) { setForm(prev => ({ ...prev, [field]: value })); }

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    if (!form.titulo.trim())   { setErro('Título é obrigatório.'); return; }
    if (!form.customer_id)     { setErro('Selecione um cliente.'); return; }
    setLoading(true);
    try {
      const payload = {
        ...form,
        valor: parseFloat(form.valor) || 0,
        probabilidade: parseInt(form.probabilidade) || 50,
        responsavel_id: form.responsavel_id ? parseInt(form.responsavel_id) : null,
        data_prevista: form.data_prevista || null,
      };
      if (isEdit) {
        await OpportunityService.atualizar(id, payload);
        navigate(`/crm/oportunidades/${id}`);
      } else {
        const res = await OpportunityService.criar(payload);
        navigate(`/crm/oportunidades/${res.data.id}`);
      }
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao salvar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
    <CrmNav />
    <div style={s.container}>
      <div style={s.header}>
        <button style={s.btnVoltar} onClick={() => navigate('/crm/oportunidades')}>← Pipeline</button>
        <h2 style={s.title}>{isEdit ? 'Editar Oportunidade' : 'Nova Oportunidade'}</h2>
      </div>

      <form onSubmit={salvar} style={s.form}>
        {erro && <p style={s.erro}>{erro}</p>}

        <div style={s.campo}>
          <label style={s.label}>Cliente *</label>
          <select style={s.input} value={form.customer_id} onChange={e => set('customer_id', e.target.value)}>
            <option value="">Selecionar cliente...</option>
            {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>

        <div style={s.campo}>
          <label style={s.label}>Título *</label>
          <input style={s.input} value={form.titulo} onChange={e => set('titulo', e.target.value)} placeholder="Descreva a oportunidade" />
        </div>

        <div style={s.campo}>
          <label style={s.label}>Descrição</label>
          <textarea style={{ ...s.input, minHeight: 80, resize: 'vertical' }} value={form.descricao} onChange={e => set('descricao', e.target.value)} placeholder="Detalhes, contexto..." />
        </div>

        <div style={s.row3}>
          <div style={s.campo}>
            <label style={s.label}>Valor (R$)</label>
            <input style={s.input} type="number" step="0.01" min="0" value={form.valor} onChange={e => set('valor', e.target.value)} placeholder="0,00" />
          </div>
          <div style={s.campo}>
            <label style={s.label}>Probabilidade ({form.probabilidade}%)</label>
            <input style={{ ...s.input, padding: '0.4rem 0' }} type="range" min="0" max="100" value={form.probabilidade} onChange={e => set('probabilidade', e.target.value)} />
          </div>
          <div style={s.campo}>
            <label style={s.label}>Status</label>
            <select style={s.input} value={form.status} onChange={e => set('status', e.target.value)}>
              {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div style={s.row2}>
          <div style={s.campo}>
            <label style={s.label}>Data prevista de fechamento</label>
            <input style={s.input} type="date" value={form.data_prevista} onChange={e => set('data_prevista', e.target.value)} />
          </div>
        </div>

        <div style={s.acoes}>
          <button type="button" style={s.btnCancelar} onClick={() => navigate('/crm/oportunidades')}>Cancelar</button>
          <button type="submit" style={s.btnSalvar} disabled={loading}>
            {loading ? 'Salvando...' : 'Salvar Oportunidade'}
          </button>
        </div>
      </form>
    </div>
    </>
  );
}

const s = {
  container:   { maxWidth: 800, margin: '0 auto', padding: '2rem 1rem' },
  header:      { marginBottom: '1.5rem' },
  title:       { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e', marginTop: '0.5rem' },
  btnVoltar:   { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0 },
  form:        { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', padding: '2rem' },
  erro:        { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  row3:        { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  row2:        { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  campo:       { display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1rem' },
  label:       { fontSize: '0.85rem', fontWeight: 600, color: '#374151' },
  input:       { padding: '0.6rem 0.8rem', borderRadius: 8, border: '1px solid #d1d5db', fontSize: '0.9rem', outline: 'none', width: '100%', boxSizing: 'border-box' },
  acoes:       { display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' },
  btnCancelar: { padding: '0.6rem 1.2rem', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: '0.9rem' },
  btnSalvar:   { padding: '0.6rem 1.4rem', borderRadius: 8, background: '#1a1a2e', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 },
};
