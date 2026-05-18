import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import CustomerService from '../../services/customer.service';
import CrmNav from '../../components/CrmNav';

const PAPEL_META = {
  cliente:     { label: 'Cliente',     cor: '#3b82f6' },
  fornecedor:  { label: 'Fornecedor',  cor: '#10b981' },
  ambos:       { label: 'Cli/Forn.',   cor: '#8b5cf6' },
};

export default function CustomersList() {
  const navigate = useNavigate();
  const [cadastros, setCadastros] = useState([]);
  const [search, setSearch] = useState('');
  const [filtroPapel, setFiltroPapel] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => { carregar(); }, [filtroPapel]);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      const filtros = { ativo: true };
      if (filtroPapel) filtros.papel = filtroPapel;
      const res = await CustomerService.listar(filtros);
      setCadastros(res.data || []);
    } catch {
      setErro('Erro ao carregar cadastros.');
    } finally {
      setLoading(false);
    }
  }

  const filtrados = cadastros.filter(c =>
    c.nome.toLowerCase().includes(search.toLowerCase()) ||
    (c.nome_fantasia || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.cpf_cnpj || '').includes(search)
  );

  return (
    <>
    <CrmNav />
    <div style={s.container}>
      <div style={s.header}>
        <div>
          <h2 style={s.title}>👥 Clientes / Fornecedores</h2>
          <p style={s.sub}>{filtrados.length} cadastro(s)</p>
        </div>
        <button style={s.btnNovo} onClick={() => navigate('/crm/clientes/novo')}>
          + Novo Cadastro
        </button>
      </div>

      <div style={s.toolbar}>
        <input
          style={s.search}
          placeholder="Buscar por nome, fantasia ou CNPJ/CPF..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div style={s.filtros}>
          {[['', 'Todos'], ['cliente', 'Clientes'], ['fornecedor', 'Fornecedores'], ['ambos', 'Cli/Forn.']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFiltroPapel(val)}
              style={{ ...s.filtroBtn, background: filtroPapel === val ? '#1a1a2e' : '#f3f4f6', color: filtroPapel === val ? '#fff' : '#374151' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : filtrados.length === 0 ? (
        <div style={s.vazio}>
          <p>Nenhum cadastro encontrado.</p>
          <button style={s.btnNovo} onClick={() => navigate('/crm/clientes/novo')}>
            Adicionar primeiro cadastro
          </button>
        </div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 3 }}>Razão Social / Nome</span>
            <span style={{ flex: 2 }}>Nome Fantasia</span>
            <span style={{ flex: 2 }}>CNPJ / CPF</span>
            <span style={{ flex: 1.5 }}>Cidade / UF</span>
            <span style={{ flex: 0.8, textAlign: 'center' }}>Tipo</span>
            <span style={{ flex: 0.9, textAlign: 'center' }}>Papel</span>
            <span style={{ flex: 0.7, textAlign: 'center' }}>Ações</span>
          </div>
          {filtrados.map(c => {
            const papel = PAPEL_META[c.papel] || { label: c.papel, cor: '#6b7280' };
            return (
              <div key={c.id} style={s.row}>
                <span style={{ flex: 3, fontWeight: 600 }}>{c.nome}</span>
                <span style={{ flex: 2, color: '#6b7280' }}>{c.nome_fantasia || '—'}</span>
                <span style={{ flex: 2, color: '#6b7280', fontFamily: 'monospace', fontSize: '0.83rem' }}>{c.cpf_cnpj || '—'}</span>
                <span style={{ flex: 1.5, color: '#6b7280', fontSize: '0.85rem' }}>
                  {c.cidade ? `${c.cidade}/${c.estado}` : '—'}
                </span>
                <span style={{ flex: 0.8, textAlign: 'center' }}>
                  <span style={{ ...s.badge, background: c.tipo === 'pj' ? '#3b82f6' : '#8b5cf6' }}>
                    {c.tipo.toUpperCase()}
                  </span>
                </span>
                <span style={{ flex: 0.9, textAlign: 'center' }}>
                  <span style={{ ...s.badge, background: papel.cor }}>{papel.label}</span>
                </span>
                <span style={{ flex: 0.7, textAlign: 'center' }}>
                  <button style={s.btnVer} onClick={() => navigate(`/crm/clientes/${c.id}`)}>Ver</button>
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
  container: { maxWidth: 1200, margin: '0 auto', padding: '2rem 1rem' },
  header:    { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' },
  title:     { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e' },
  sub:       { color: '#6b7280', marginTop: '0.25rem', fontSize: '0.875rem' },
  btnNovo:   { background: '#1a1a2e', color: '#fff', padding: '0.6rem 1.2rem', borderRadius: 8, fontSize: '0.9rem', cursor: 'pointer', border: 'none' },
  toolbar:   { display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' },
  search:    { flex: 1, minWidth: 240, padding: '0.6rem 1rem', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: '0.9rem', outline: 'none' },
  filtros:   { display: 'flex', gap: '0.4rem' },
  filtroBtn: { padding: '0.4rem 0.9rem', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none', whiteSpace: 'nowrap' },
  erro:      { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  loading:   { textAlign: 'center', color: '#6b7280', padding: '2rem' },
  vazio:     { textAlign: 'center', padding: '3rem', color: '#6b7280', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' },
  tabela:    { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'hidden' },
  thead:     { display: 'flex', padding: '0.75rem 1.25rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' },
  row:       { display: 'flex', padding: '0.9rem 1.25rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem' },
  badge:     { color: '#fff', padding: '0.2rem 0.5rem', borderRadius: 10, fontSize: '0.7rem', fontWeight: 700 },
  btnVer:    { background: '#e0e7ff', color: '#3730a3', padding: '0.3rem 0.75rem', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
};
