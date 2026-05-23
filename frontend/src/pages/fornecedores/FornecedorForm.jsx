import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SupplierService from '../../services/supplier.service';

function somenteDigitos(v) { return (v || '').replace(/\D/g, ''); }

function formatarCNPJ(v) {
  const d = somenteDigitos(v).slice(0, 14);
  if (d.length <= 2)  return d;
  if (d.length <= 5)  return `${d.slice(0,2)}.${d.slice(2)}`;
  if (d.length <= 8)  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5)}`;
  if (d.length <= 12) return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8)}`;
  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8,12)}-${d.slice(12)}`;
}

function montarEndereco(d) {
  const partes = [
    d.logradouro && d.numero ? `${d.logradouro}, ${d.numero}` : d.logradouro,
    d.complemento,
    d.bairro,
    d.municipio && d.uf ? `${d.municipio} - ${d.uf}` : d.municipio || d.uf,
    d.cep ? `CEP ${d.cep}` : '',
  ].filter(Boolean);
  return partes.join(', ');
}

const FORM_VAZIO = { nome: '', cnpj: '', email: '', telefone: '', endereco: '', ativo: true };

export default function FornecedorForm() {
  const navigate = useNavigate();
  const { id }   = useParams();
  const isEdit   = Boolean(id);

  const [form, setForm]           = useState(FORM_VAZIO);
  const [loading, setLoading]     = useState(false);
  const [erro, setErro]           = useState('');
  const [cnpjStatus, setCnpjStatus] = useState(''); // 'buscando' | 'ok' | 'erro' | ''

  useEffect(() => {
    if (!isEdit) return;
    SupplierService.buscarPorId(id)
      .then((d) => setForm({
        nome:     d.nome     || '',
        cnpj:     d.cnpj     || '',
        email:    d.email    || '',
        telefone: d.telefone || '',
        endereco: d.endereco || '',
        ativo:    d.ativo !== false,
      }))
      .catch(() => setErro('Erro ao carregar fornecedor.'));
  }, [id, isEdit]);

  function set(field, value) { setForm((prev) => ({ ...prev, [field]: value })); }

  function handleCnpjChange(e) {
    const formatado = formatarCNPJ(e.target.value);
    set('cnpj', formatado);
    setCnpjStatus('');
    if (somenteDigitos(formatado).length === 14) {
      buscarCnpj(somenteDigitos(formatado));
    }
  }

  async function buscarCnpj(digits) {
    setCnpjStatus('buscando');
    try {
      const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
      if (!res.ok) throw new Error('CNPJ não encontrado');
      const d = await res.json();
      setForm((prev) => ({
        ...prev,
        nome:     prev.nome || d.razao_social || d.nome_fantasia || '',
        email:    prev.email || d.email || '',
        telefone: prev.telefone || d.ddd_telefone_1 || '',
        endereco: prev.endereco || montarEndereco(d),
      }));
      setCnpjStatus('ok');
    } catch {
      setCnpjStatus('erro');
    }
  }

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    if (!form.nome.trim()) { setErro('Nome é obrigatório.'); return; }

    setLoading(true);
    try {
      const payload = {
        nome:     form.nome.trim(),
        cnpj:     form.cnpj.trim() || null,
        email:    form.email.trim() || null,
        telefone: form.telefone.trim() || null,
        endereco: form.endereco.trim() || null,
        ...(isEdit ? { ativo: form.ativo } : {}),
      };
      if (isEdit) {
        await SupplierService.atualizar(id, payload);
        navigate(`/fornecedores/${id}`);
      } else {
        const res = await SupplierService.criar(payload);
        navigate(`/fornecedores/${res.data.id}`);
      }
    } catch (err) {
      setErro(err.response?.data?.error || err.response?.data?.message || 'Erro ao salvar fornecedor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={s.container}>
      <div style={s.topBar}>
        <button style={s.btnVoltar} onClick={() => navigate('/fornecedores')}>← Fornecedores</button>
        <h2 style={s.title}>{isEdit ? 'Editar Fornecedor' : 'Novo Fornecedor'}</h2>
      </div>

      <form onSubmit={salvar}>
        <section style={s.card}>
          <h3 style={s.secao}>Identificação</h3>

          <div style={s.campo}>
            <label style={s.label}>Nome / Razão Social *</label>
            <input
              style={s.input}
              value={form.nome}
              onChange={(e) => set('nome', e.target.value)}
              placeholder="Nome do fornecedor"
              maxLength={150}
              required
            />
          </div>

          <div style={s.row2}>
            <div style={s.campo}>
              <label style={s.label}>CNPJ</label>
              <input
                style={{ ...s.input, fontFamily: 'monospace',
                  borderColor: cnpjStatus === 'ok' ? '#16a34a' : cnpjStatus === 'erro' ? '#dc2626' : undefined }}
                value={form.cnpj}
                onChange={handleCnpjChange}
                placeholder="00.000.000/0001-00"
                maxLength={18}
              />
              {cnpjStatus === 'buscando' && <small style={s.cnpjInfo}>Consultando dados da empresa...</small>}
              {cnpjStatus === 'ok'       && <small style={{ ...s.cnpjInfo, color: '#16a34a' }}>Dados preenchidos automaticamente.</small>}
              {cnpjStatus === 'erro'     && <small style={{ ...s.cnpjInfo, color: '#dc2626' }}>CNPJ não encontrado na Receita Federal.</small>}
            </div>
            <div style={s.campo}>
              <label style={s.label}>E-mail</label>
              <input
                style={s.input}
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="contato@fornecedor.com"
              />
            </div>
          </div>

          <div style={s.row2}>
            <div style={s.campo}>
              <label style={s.label}>Telefone</label>
              <input
                style={s.input}
                value={form.telefone}
                onChange={(e) => set('telefone', e.target.value)}
                placeholder="(11) 3333-4444"
              />
            </div>
            {isEdit && (
              <div style={s.campo}>
                <label style={s.label}>Status</label>
                <label style={s.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={form.ativo}
                    onChange={(e) => set('ativo', e.target.checked)}
                  />
                  Fornecedor ativo
                </label>
              </div>
            )}
          </div>
        </section>

        <section style={s.card}>
          <h3 style={s.secao}>Endereço</h3>
          <textarea
            style={{ ...s.input, width: '100%', minHeight: 80, resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
            value={form.endereco}
            onChange={(e) => set('endereco', e.target.value)}
            placeholder="Rua, número, bairro, cidade, UF..."
          />
        </section>

        {erro && <p style={s.erro}>{erro}</p>}

        <div style={s.acoes}>
          <button type="button" style={s.btnCancelar} onClick={() => navigate('/fornecedores')}>
            Cancelar
          </button>
          <button type="submit" style={s.btnSalvar} disabled={loading}>
            {loading ? 'Salvando...' : 'Salvar Fornecedor'}
          </button>
        </div>
      </form>
    </div>
  );
}

const s = {
  container:   { maxWidth: 760, margin: '0 auto', padding: '2rem 1rem' },
  topBar:      { marginBottom: '1.5rem' },
  title:       { fontSize: '1.4rem', fontWeight: 700, color: '#1a1a2e', marginTop: '0.4rem' },
  btnVoltar:   { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0 },
  card:        { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', padding: '1.5rem', marginBottom: '1rem' },
  secao:       { fontSize: '0.8rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 1.25rem' },
  row2:        { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' },
  campo:       { display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '1rem' },
  label:       { fontSize: '0.82rem', fontWeight: 600, color: '#374151' },
  input:       { padding: '0.55rem 0.8rem', borderRadius: 7, border: '1px solid #d1d5db', fontSize: '0.875rem', outline: 'none' },
  checkboxRow: { display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#374151', padding: '0.55rem 0' },
  erro:        { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', padding: '0.7rem 1rem', borderRadius: 6, marginBottom: '1rem' },
  acoes:       { display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem', marginBottom: '2rem' },
  btnCancelar: { padding: '0.6rem 1.2rem', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: '0.9rem' },
  btnSalvar:   { padding: '0.6rem 1.5rem', borderRadius: 8, background: '#1a1a2e', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 },
  cnpjInfo:    { fontSize: '0.78rem', color: '#6b7280', marginTop: '0.2rem' },
};
