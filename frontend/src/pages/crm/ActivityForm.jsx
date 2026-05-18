import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ActivityService from '../../services/activity.service';
import CustomerService from '../../services/customer.service';
import OpportunityService from '../../services/opportunity.service';
import CrmNav from '../../components/CrmNav';

const TIPOS = [
  { value: 'call',    label: 'Ligação' },
  { value: 'email',   label: 'E-mail' },
  { value: 'meeting', label: 'Reunião' },
  { value: 'note',    label: 'Nota' },
];

export default function ActivityForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    customer_id:    searchParams.get('cliente') || '',
    opportunity_id: searchParams.get('oportunidade') || '',
    tipo:    'call',
    titulo:  '',
    descricao: '',
    data_agendada: '',
    status:  'pendente',
  });
  const [clientes, setClientes] = useState([]);
  const [opps, setOpps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    CustomerService.listar({ ativo: true }).then(res => setClientes(res.data || []));
    OpportunityService.listar().then(res => setOpps(res.data || []));
  }, []);

  function set(field, value) { setForm(prev => ({ ...prev, [field]: value })); }

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    if (!form.titulo.trim()) { setErro('Título é obrigatório.'); return; }
    if (!form.tipo)          { setErro('Tipo é obrigatório.'); return; }
    setLoading(true);
    try {
      const payload = {
        ...form,
        customer_id:    form.customer_id || null,
        opportunity_id: form.opportunity_id || null,
        data_agendada:  form.data_agendada || null,
      };
      const res = await ActivityService.criar(payload);
      const dest = form.customer_id ? `/crm/clientes/${form.customer_id}` : form.opportunity_id ? `/crm/oportunidades/${form.opportunity_id}` : '/crm/atividades';
      navigate(dest);
    } catch (err) {
      setErro(err.response?.data?.error || 'Erro ao salvar atividade.');
    } finally {
      setLoading(false);
    }
  }

  const voltar = form.customer_id ? `/crm/clientes/${form.customer_id}` : form.opportunity_id ? `/crm/oportunidades/${form.opportunity_id}` : '/crm/atividades';

  return (
    <>
    <CrmNav />
    <div style={s.container}>
      <div style={s.header}>
        <button style={s.btnVoltar} onClick={() => navigate(voltar)}>← Voltar</button>
        <h2 style={s.title}>Nova Atividade</h2>
      </div>

      <form onSubmit={salvar} style={s.form}>
        {erro && <p style={s.erro}>{erro}</p>}

        <div style={s.row2}>
          <div style={s.campo}>
            <label style={s.label}>Tipo *</label>
            <select style={s.input} value={form.tipo} onChange={e => set('tipo', e.target.value)}>
              {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div style={s.campo}>
            <label style={s.label}>Data agendada</label>
            <input style={s.input} type="datetime-local" value={form.data_agendada} onChange={e => set('data_agendada', e.target.value)} />
          </div>
        </div>

        <div style={s.campo}>
          <label style={s.label}>Título *</label>
          <input style={s.input} value={form.titulo} onChange={e => set('titulo', e.target.value)} placeholder="Ex: Ligação de apresentação" />
        </div>

        <div style={s.campo}>
          <label style={s.label}>Descrição</label>
          <textarea style={{ ...s.input, minHeight: 80, resize: 'vertical' }} value={form.descricao} onChange={e => set('descricao', e.target.value)} placeholder="Notas, próximos passos..." />
        </div>

        <div style={s.row2}>
          <div style={s.campo}>
            <label style={s.label}>Cliente</label>
            <select style={s.input} value={form.customer_id} onChange={e => set('customer_id', e.target.value)}>
              <option value="">Nenhum</option>
              {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <div style={s.campo}>
            <label style={s.label}>Oportunidade</label>
            <select style={s.input} value={form.opportunity_id} onChange={e => set('opportunity_id', e.target.value)}>
              <option value="">Nenhuma</option>
              {opps.map(o => <option key={o.id} value={o.id}>{o.titulo}</option>)}
            </select>
          </div>
        </div>

        <div style={s.acoes}>
          <button type="button" style={s.btnCancelar} onClick={() => navigate(voltar)}>Cancelar</button>
          <button type="submit" style={s.btnSalvar} disabled={loading}>
            {loading ? 'Salvando...' : 'Registrar Atividade'}
          </button>
        </div>
      </form>
    </div>
    </>
  );
}

const s = {
  container:   { maxWidth: 700, margin: '0 auto', padding: '2rem 1rem' },
  header:      { marginBottom: '1.5rem' },
  title:       { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e', marginTop: '0.5rem' },
  btnVoltar:   { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0 },
  form:        { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', padding: '2rem' },
  erro:        { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  row2:        { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  campo:       { display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1rem' },
  label:       { fontSize: '0.85rem', fontWeight: 600, color: '#374151' },
  input:       { padding: '0.6rem 0.8rem', borderRadius: 8, border: '1px solid #d1d5db', fontSize: '0.9rem', outline: 'none', width: '100%', boxSizing: 'border-box' },
  acoes:       { display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' },
  btnCancelar: { padding: '0.6rem 1.2rem', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: '0.9rem' },
  btnSalvar:   { padding: '0.6rem 1.4rem', borderRadius: 8, background: '#1a1a2e', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 },
};
