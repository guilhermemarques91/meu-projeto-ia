import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SupplierService from '../../services/supplier.service';

export default function FornecedoresList() {
  const navigate = useNavigate();
  const [fornecedores, setFornecedores] = useState([]);
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro]       = useState('');

  useEffect(() => { carregar(); }, []);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      const res = await SupplierService.listar();
      setFornecedores(res?.data || []);
    } catch {
      setErro('Erro ao carregar fornecedores.');
    } finally {
      setLoading(false);
    }
  }

  const filtrados = fornecedores.filter((f) => {
    const q = search.toLowerCase();
    return (
      f.nome?.toLowerCase().includes(q) ||
      (f.cnpj || '').includes(search) ||
      (f.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={s.container}>
      <div style={s.header}>
        <div>
          <button style={s.btnVoltar} onClick={() => navigate('/dashboard')}>← Dashboard</button>
          <h2 style={s.title}>🚚 Fornecedores</h2>
          <p style={s.sub}>{filtrados.length} fornecedor(es)</p>
        </div>
        <button style={s.btnNovo} onClick={() => navigate('/fornecedores/novo')}>
          + Novo Fornecedor
        </button>
      </div>

      <div style={s.toolbar}>
        <input
          style={s.search}
          placeholder="Buscar por nome, CNPJ ou e-mail..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {erro && <p style={s.erro}>{erro}</p>}

      {loading ? (
        <p style={s.loading}>Carregando...</p>
      ) : filtrados.length === 0 ? (
        <div style={s.vazio}>
          <p>Nenhum fornecedor cadastrado.</p>
          <button style={s.btnNovo} onClick={() => navigate('/fornecedores/novo')}>
            Cadastrar primeiro fornecedor
          </button>
        </div>
      ) : (
        <div style={s.tabela}>
          <div style={s.thead}>
            <span style={{ flex: 3 }}>Nome</span>
            <span style={{ flex: 2 }}>CNPJ</span>
            <span style={{ flex: 2 }}>E-mail</span>
            <span style={{ flex: 1.5 }}>Telefone</span>
            <span style={{ flex: 0.9, textAlign: 'center' }}>Status</span>
            <span style={{ flex: 1, textAlign: 'center' }}>Ações</span>
          </div>
          {filtrados.map((f) => (
            <div key={f.id} style={s.row}>
              <span
                style={{ flex: 3, fontWeight: 600, color: '#1a1a2e', cursor: 'pointer' }}
                onClick={() => navigate(`/fornecedores/${f.id}`)}
              >
                {f.nome}
              </span>
              <span style={{ flex: 2, color: '#6b7280', fontFamily: 'monospace', fontSize: '0.83rem' }}>
                {f.cnpj || '—'}
              </span>
              <span style={{ flex: 2, color: '#6b7280', fontSize: '0.85rem' }}>
                {f.email || '—'}
              </span>
              <span style={{ flex: 1.5, color: '#6b7280', fontSize: '0.85rem' }}>
                {f.telefone || '—'}
              </span>
              <span style={{ flex: 0.9, textAlign: 'center' }}>
                <span style={{ ...s.badge, background: f.ativo ? '#10b981' : '#9ca3af' }}>
                  {f.ativo ? 'Ativo' : 'Inativo'}
                </span>
              </span>
              <span style={{ flex: 1, textAlign: 'center', display: 'flex', gap: '0.4rem', justifyContent: 'center' }}>
                <button style={s.btnVer} onClick={() => navigate(`/fornecedores/${f.id}`)}>Ver</button>
                <button style={s.btnEditar} onClick={() => navigate(`/fornecedores/${f.id}/editar`)}>Editar</button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const s = {
  container: { maxWidth: 1200, margin: '0 auto', padding: '2rem 1rem' },
  header:    { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' },
  btnVoltar: { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0, marginBottom: '0.5rem' },
  title:     { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e', margin: 0 },
  sub:       { color: '#6b7280', marginTop: '0.25rem', fontSize: '0.875rem' },
  btnNovo:   { background: '#1a1a2e', color: '#fff', padding: '0.6rem 1.2rem', borderRadius: 8, fontSize: '0.9rem', cursor: 'pointer', border: 'none', fontWeight: 600 },
  toolbar:   { display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' },
  search:    { flex: 1, minWidth: 240, padding: '0.6rem 1rem', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: '0.9rem', outline: 'none' },
  erro:      { background: '#fef2f2', color: '#dc2626', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem' },
  loading:   { textAlign: 'center', color: '#6b7280', padding: '2rem' },
  vazio:     { textAlign: 'center', padding: '3rem', color: '#6b7280', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' },
  tabela:    { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'hidden' },
  thead:     { display: 'flex', padding: '0.75rem 1.25rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' },
  row:       { display: 'flex', padding: '0.9rem 1.25rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem' },
  badge:     { color: '#fff', padding: '0.2rem 0.5rem', borderRadius: 10, fontSize: '0.7rem', fontWeight: 700 },
  btnVer:    { background: '#e0e7ff', color: '#3730a3', padding: '0.3rem 0.75rem', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
  btnEditar: { background: '#f3f4f6', color: '#374151', padding: '0.3rem 0.75rem', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none' },
};
