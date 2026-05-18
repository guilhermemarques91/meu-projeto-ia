import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CustomerService from '../../services/customer.service';
import CrmNav from '../../components/CrmNav';
import ErrorToast from '../../components/ErrorToast';

const REGIMES = [
  { value: 1, label: 'Simples Nacional' },
  { value: 2, label: 'Simples Nacional – Excesso de Sublimite' },
  { value: 3, label: 'Regime Normal (Lucro Presumido / Real)' },
];

const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

function somenteDigitos(v) { return v.replace(/\D/g, ''); }

function formatarCNPJ(v) {
  const d = somenteDigitos(v).slice(0, 14);
  if (d.length <= 2)  return d;
  if (d.length <= 5)  return `${d.slice(0,2)}.${d.slice(2)}`;
  if (d.length <= 8)  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5)}`;
  if (d.length <= 12) return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8)}`;
  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8,12)}-${d.slice(12)}`;
}

function formatarCPF(v) {
  const d = somenteDigitos(v).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0,3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0,3)}.${d.slice(3,6)}.${d.slice(6)}`;
  return `${d.slice(0,3)}.${d.slice(3,6)}.${d.slice(6,9)}-${d.slice(9)}`;
}

function formatarCEP(v) {
  const d = somenteDigitos(v).slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0,5)}-${d.slice(5)}`;
}

const FORM_VAZIO = {
  tipo: 'pj', papel: 'cliente',
  nome: '', nome_fantasia: '', cpf_cnpj: '',
  ie: '', ie_st: '', im: '', suframa: '',
  regime_tributario: 3,
  cnae: '', cnae_descricao: '', natureza_juridica: '',
  email: '', telefone: '', celular: '', website: '',
  cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', codigo_ibge: '',
  observacoes: '',
};

export default function CustomerForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(FORM_VAZIO);
  const [loading, setLoading] = useState(false);
  const [buscandoCNPJ, setBuscandoCNPJ] = useState(false);
  const [buscandoCEP, setBuscandoCEP] = useState(false);
  const [erro, setErro] = useState('');
  const [erroDetalhes, setErroDetalhes] = useState([]);
  const [msgCNPJ, setMsgCNPJ] = useState('');

  useEffect(() => { if (isEdit) carregarCadastro(); }, [id]);

  async function carregarCadastro() {
    try {
      const d = await CustomerService.buscarPorId(id);
      setForm({
        tipo: d.tipo || 'pj', papel: d.papel || 'cliente',
        nome: d.nome || '', nome_fantasia: d.nome_fantasia || '', cpf_cnpj: d.cpf_cnpj || '',
        ie: d.ie || '', ie_st: d.ie_st || '', im: d.im || '', suframa: d.suframa || '',
        regime_tributario: d.regime_tributario ?? 3,
        cnae: d.cnae || '', cnae_descricao: d.cnae_descricao || '', natureza_juridica: d.natureza_juridica || '',
        email: d.email || '', telefone: d.telefone || '', celular: d.celular || '', website: d.website || '',
        cep: d.cep || '', logradouro: d.logradouro || '', numero: d.numero || '',
        complemento: d.complemento || '', bairro: d.bairro || '',
        cidade: d.cidade || '', estado: d.estado || '', codigo_ibge: d.codigo_ibge || '',
        observacoes: d.observacoes || '',
      });
    } catch { setErro('Erro ao carregar cadastro.'); }
  }

  function set(field, value) { setForm(prev => ({ ...prev, [field]: value })); }

  async function buscarCNPJ() {
    const cnpj = somenteDigitos(form.cpf_cnpj);
    if (cnpj.length !== 14) { setMsgCNPJ('Digite um CNPJ completo (14 dígitos).'); return; }
    setBuscandoCNPJ(true);
    setMsgCNPJ('Consultando Receita Federal...');
    try {
      const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`);
      if (!r.ok) throw new Error('CNPJ não encontrado na Receita Federal.');
      const d = await r.json();

      const fone = (d.ddd_telefone_1 || '').replace(/^(\d{2})(\d+)/, '($1) $2');
      const cepLimpo = (d.cep || '').replace(/\D/g, '');
      const cepFmt = cepLimpo.replace(/^(\d{5})(\d{3})/, '$1-$2');

      setForm(prev => ({
        ...prev,
        nome:              d.razao_social || prev.nome,
        nome_fantasia:     d.nome_fantasia || prev.nome_fantasia,
        email:             d.email || prev.email,
        telefone:          fone || prev.telefone,
        cnae:              d.cnae_fiscal ? String(d.cnae_fiscal) : prev.cnae,
        cnae_descricao:    d.cnae_fiscal_descricao || prev.cnae_descricao,
        natureza_juridica: d.descricao_natureza_juridica || prev.natureza_juridica,
        cep:               cepFmt || prev.cep,
        logradouro:        d.logradouro || prev.logradouro,
        numero:            d.numero || prev.numero,
        complemento:       d.complemento || prev.complemento,
        bairro:            d.bairro || prev.bairro,
        cidade:            d.municipio || prev.cidade,
        estado:            d.uf || prev.estado,
        codigo_ibge:       d.codigo_municipio ? String(d.codigo_municipio) : prev.codigo_ibge,
      }));
      setMsgCNPJ('✓ Dados preenchidos pela Receita Federal');
    } catch (err) {
      setMsgCNPJ(err.message || 'Erro ao consultar CNPJ.');
    } finally {
      setBuscandoCNPJ(false);
    }
  }

  async function buscarCEP() {
    const cep = somenteDigitos(form.cep);
    if (cep.length !== 8) return;
    setBuscandoCEP(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const d = await r.json();
      if (d.erro) return;
      setForm(prev => ({
        ...prev,
        logradouro: d.logradouro || prev.logradouro,
        bairro:     d.bairro     || prev.bairro,
        cidade:     d.localidade || prev.cidade,
        estado:     d.uf         || prev.estado,
        codigo_ibge: d.ibge      || prev.codigo_ibge,
      }));
    } catch { /* silent */ } finally {
      setBuscandoCEP(false);
    }
  }

  function handleCNPJChange(e) {
    const fmt = form.tipo === 'pj' ? formatarCNPJ(e.target.value) : formatarCPF(e.target.value);
    set('cpf_cnpj', fmt);
    setMsgCNPJ('');
  }

  function handleCEPChange(e) {
    set('cep', formatarCEP(e.target.value));
  }

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    setErroDetalhes([]);
    if (!form.nome.trim()) { setErro('Razão Social / Nome é obrigatório.'); return; }
    setLoading(true);
    try {
      const payload = { ...form, regime_tributario: Number(form.regime_tributario) };
      if (isEdit) {
        await CustomerService.atualizar(id, payload);
        navigate(`/crm/clientes/${id}`);
      } else {
        const res = await CustomerService.criar(payload);
        navigate(`/crm/clientes/${res.data.id}`);
      }
    } catch (err) {
      const resp = err.response?.data;
      const msg = resp?.error || (err.code === 'ECONNABORTED' ? 'Tempo limite da requisição excedido. Verifique se o servidor está rodando.' : err.message || 'Erro ao salvar cadastro.');
      setErro(msg);
      setErroDetalhes(resp?.details || []);
      console.error('[CustomerForm] Erro ao salvar:', resp || err.message);
    } finally {
      setLoading(false);
    }
  }

  const isPJ = form.tipo === 'pj';

  return (
    <>
    <CrmNav />
    <ErrorToast
      mensagem={erro}
      detalhes={erroDetalhes}
      onClose={() => { setErro(''); setErroDetalhes([]); }}
    />
    <div style={s.container}>
      <div style={s.topBar}>
        <button style={s.btnVoltar} onClick={() => navigate('/crm/clientes')}>← Clientes/Fornecedores</button>
        <h2 style={s.title}>{isEdit ? 'Editar Cadastro' : 'Novo Cadastro'}</h2>
      </div>

      <form onSubmit={salvar}>

        {/* ── Identificação ── */}
        <section style={s.card}>
          <h3 style={s.secao}>Identificação</h3>
          <div style={s.row3}>
            <div style={s.campo}>
              <label style={s.label}>Tipo de Pessoa *</label>
              <select style={s.input} value={form.tipo} onChange={e => { set('tipo', e.target.value); set('cpf_cnpj', ''); }}>
                <option value="pj">Pessoa Jurídica</option>
                <option value="pf">Pessoa Física</option>
              </select>
            </div>
            <div style={s.campo}>
              <label style={s.label}>Papel *</label>
              <select style={s.input} value={form.papel} onChange={e => set('papel', e.target.value)}>
                <option value="cliente">Cliente</option>
                <option value="fornecedor">Fornecedor</option>
                <option value="ambos">Cliente e Fornecedor</option>
              </select>
            </div>
            <div style={s.campo}>
              <label style={s.label}>{isPJ ? 'Regime Tributário' : 'Observação Fiscal'}</label>
              {isPJ ? (
                <select style={s.input} value={form.regime_tributario} onChange={e => set('regime_tributario', e.target.value)}>
                  {REGIMES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              ) : (
                <input style={{ ...s.input, background: '#f9fafb', color: '#9ca3af' }} readOnly value="Pessoa Física" />
              )}
            </div>
          </div>

          <div style={s.row2}>
            <div style={s.campo}>
              <label style={s.label}>{isPJ ? 'Razão Social *' : 'Nome Completo *'}</label>
              <input style={s.input} value={form.nome} onChange={e => set('nome', e.target.value)} placeholder={isPJ ? 'Empresa LTDA' : 'Nome completo'} />
            </div>
            {isPJ && (
              <div style={s.campo}>
                <label style={s.label}>Nome Fantasia</label>
                <input style={s.input} value={form.nome_fantasia} onChange={e => set('nome_fantasia', e.target.value)} placeholder="Nome comercial" />
              </div>
            )}
          </div>

          <div style={s.row3}>
            <div style={s.campo}>
              <label style={s.label}>{isPJ ? 'CNPJ' : 'CPF'}</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  style={{ ...s.input, flex: 1, fontFamily: 'monospace' }}
                  value={form.cpf_cnpj}
                  onChange={handleCNPJChange}
                  placeholder={isPJ ? '00.000.000/0001-00' : '000.000.000-00'}
                />
                {isPJ && (
                  <button type="button" style={s.btnBusca} onClick={buscarCNPJ} disabled={buscandoCNPJ}>
                    {buscandoCNPJ ? '...' : '🔍 Receita'}
                  </button>
                )}
              </div>
              {msgCNPJ && (
                <span style={{ fontSize: '0.78rem', color: msgCNPJ.startsWith('✓') ? '#10b981' : '#dc2626' }}>
                  {msgCNPJ}
                </span>
              )}
            </div>
            <div style={s.campo}>
              <label style={s.label}>Inscrição Estadual (IE)</label>
              <input style={s.input} value={form.ie} onChange={e => set('ie', e.target.value)} placeholder="Isento ou número" />
            </div>
            <div style={s.campo}>
              <label style={s.label}>Inscrição Municipal (IM)</label>
              <input style={s.input} value={form.im} onChange={e => set('im', e.target.value)} placeholder="Número" />
            </div>
          </div>

          {isPJ && (
            <div style={s.row3}>
              <div style={s.campo}>
                <label style={s.label}>IE Subst. Tributária</label>
                <input style={s.input} value={form.ie_st} onChange={e => set('ie_st', e.target.value)} placeholder="Número" />
              </div>
              <div style={s.campo}>
                <label style={s.label}>SUFRAMA</label>
                <input style={s.input} value={form.suframa} onChange={e => set('suframa', e.target.value)} placeholder="Número" />
              </div>
              <div style={s.campo}>
                <label style={s.label}>CNAE Principal</label>
                <input style={{ ...s.input, fontFamily: 'monospace' }} value={form.cnae} onChange={e => set('cnae', e.target.value)} placeholder="0000-0/00" />
              </div>
            </div>
          )}

          {isPJ && form.cnae_descricao && (
            <div style={s.campo}>
              <label style={s.label}>Atividade (CNAE)</label>
              <input style={{ ...s.input, background: '#f9fafb' }} readOnly value={form.cnae_descricao} />
            </div>
          )}

          {isPJ && form.natureza_juridica && (
            <div style={s.campo}>
              <label style={s.label}>Natureza Jurídica</label>
              <input style={{ ...s.input, background: '#f9fafb' }} readOnly value={form.natureza_juridica} />
            </div>
          )}
        </section>

        {/* ── Contato ── */}
        <section style={s.card}>
          <h3 style={s.secao}>Contato</h3>
          <div style={s.row3}>
            <div style={s.campo}>
              <label style={s.label}>E-mail</label>
              <input style={s.input} type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="contato@empresa.com" />
            </div>
            <div style={s.campo}>
              <label style={s.label}>Telefone</label>
              <input style={s.input} value={form.telefone} onChange={e => set('telefone', e.target.value)} placeholder="(11) 3333-4444" />
            </div>
            <div style={s.campo}>
              <label style={s.label}>Celular / WhatsApp</label>
              <input style={s.input} value={form.celular} onChange={e => set('celular', e.target.value)} placeholder="(11) 99999-9999" />
            </div>
          </div>
          <div style={s.campo}>
            <label style={s.label}>Website</label>
            <input style={s.input} value={form.website} onChange={e => set('website', e.target.value)} placeholder="https://empresa.com.br" />
          </div>
        </section>

        {/* ── Endereço ── */}
        <section style={s.card}>
          <h3 style={s.secao}>Endereço</h3>
          <div style={s.row3}>
            <div style={s.campo}>
              <label style={s.label}>CEP</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  style={{ ...s.input, flex: 1, fontFamily: 'monospace' }}
                  value={form.cep}
                  onChange={handleCEPChange}
                  onBlur={buscarCEP}
                  placeholder="00000-000"
                  maxLength={9}
                />
                <button type="button" style={s.btnBusca} onClick={buscarCEP} disabled={buscandoCEP}>
                  {buscandoCEP ? '...' : '🔍 CEP'}
                </button>
              </div>
            </div>
            <div style={s.campo}>
              <label style={s.label}>Logradouro</label>
              <input style={s.input} value={form.logradouro} onChange={e => set('logradouro', e.target.value)} placeholder="Rua, Av., Travessa..." />
            </div>
            <div style={s.campo}>
              <label style={s.label}>Número</label>
              <input style={s.input} value={form.numero} onChange={e => set('numero', e.target.value)} placeholder="123 / S/N" />
            </div>
          </div>
          <div style={s.row3}>
            <div style={s.campo}>
              <label style={s.label}>Complemento</label>
              <input style={s.input} value={form.complemento} onChange={e => set('complemento', e.target.value)} placeholder="Sala, Bloco..." />
            </div>
            <div style={s.campo}>
              <label style={s.label}>Bairro</label>
              <input style={s.input} value={form.bairro} onChange={e => set('bairro', e.target.value)} placeholder="Bairro" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px', gap: '0.75rem' }}>
              <div style={s.campo}>
                <label style={s.label}>Cidade</label>
                <input style={s.input} value={form.cidade} onChange={e => set('cidade', e.target.value)} placeholder="Cidade" />
              </div>
              <div style={s.campo}>
                <label style={s.label}>UF</label>
                <select style={s.input} value={form.estado} onChange={e => set('estado', e.target.value)}>
                  <option value="">—</option>
                  {ESTADOS.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div style={s.campo}>
            <label style={s.label}>Código IBGE do Município</label>
            <input style={{ ...s.input, maxWidth: 160, fontFamily: 'monospace' }} value={form.codigo_ibge} onChange={e => set('codigo_ibge', e.target.value)} placeholder="0000000" />
          </div>
        </section>

        {/* ── Observações ── */}
        <section style={s.card}>
          <h3 style={s.secao}>Observações</h3>
          <textarea
            style={{ ...s.input, width: '100%', minHeight: 80, resize: 'vertical', boxSizing: 'border-box' }}
            value={form.observacoes}
            onChange={e => set('observacoes', e.target.value)}
            placeholder="Informações adicionais..."
          />
        </section>

        <div style={s.acoes}>
          <button type="button" style={s.btnCancelar} onClick={() => navigate('/crm/clientes')}>Cancelar</button>
          <button type="submit" style={s.btnSalvar} disabled={loading}>
            {loading ? 'Salvando...' : 'Salvar Cadastro'}
          </button>
        </div>
      </form>
    </div>
    </>
  );
}

const s = {
  container:   { maxWidth: 960, margin: '0 auto', padding: '2rem 1rem' },
  topBar:      { marginBottom: '1.5rem' },
  title:       { fontSize: '1.4rem', fontWeight: 700, color: '#1a1a2e', marginTop: '0.4rem' },
  btnVoltar:   { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0 },
  erro:        { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  card:        { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', padding: '1.5rem', marginBottom: '1rem' },
  secao:       { fontSize: '0.8rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 1.25rem' },
  row3:        { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  row2:        { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  campo:       { display: 'flex', flexDirection: 'column', gap: '0.35rem' },
  label:       { fontSize: '0.82rem', fontWeight: 600, color: '#374151' },
  input:       { padding: '0.55rem 0.8rem', borderRadius: 7, border: '1px solid #d1d5db', fontSize: '0.875rem', outline: 'none' },
  btnBusca:    { padding: '0.55rem 0.8rem', borderRadius: 7, border: '1px solid #d1d5db', background: '#f9fafb', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap' },
  acoes:       { display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem', marginBottom: '2rem' },
  btnCancelar: { padding: '0.6rem 1.2rem', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: '0.9rem' },
  btnSalvar:   { padding: '0.6rem 1.5rem', borderRadius: 8, background: '#1a1a2e', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 },
  erro:        {}, // mantido para evitar erro se referenciado
};
