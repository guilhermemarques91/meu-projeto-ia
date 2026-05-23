import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SupplierService from '../../services/supplier.service';
import ProductService from '../../services/product.service';

function extrairLista(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
}

function Campo({ label, value }) {
  if (!value) return null;
  return (
    <div style={dc.detalhe}>
      <span style={dc.detalheLabel}>{label}</span>
      <span style={dc.detalheValor}>{value}</span>
    </div>
  );
}

export default function FornecedorDetalhes() {
  const navigate = useNavigate();
  const { id }   = useParams();

  const [fornecedor, setFornecedor] = useState(null);
  const [produtos, setProdutos]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [erro, setErro]             = useState('');

  useEffect(() => { carregar(); }, [id]);

  async function carregar() {
    setLoading(true);
    setErro('');
    try {
      const [forn, prod] = await Promise.all([
        SupplierService.buscarPorId(id),
        ProductService.listar({ supplierId: id }).catch(() => ({ data: [] })),
      ]);
      setFornecedor(forn);
      setProdutos(extrairLista(prod));
    } catch {
      setErro('Erro ao carregar fornecedor.');
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <p style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>Carregando...</p>;
  if (erro)    return <p style={{ textAlign: 'center', padding: '3rem', color: '#dc2626' }}>{erro}</p>;
  if (!fornecedor) return null;

  return (
    <div style={s.container}>
      <div style={s.topBar}>
        <button style={s.btnVoltar} onClick={() => navigate('/fornecedores')}>← Fornecedores</button>
        <div style={s.headerRow}>
          <div>
            <h2 style={s.title}>{fornecedor.nome}</h2>
            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
              <span style={{ ...s.badge, background: fornecedor.ativo ? '#10b981' : '#9ca3af' }}>
                {fornecedor.ativo ? 'Ativo' : 'Inativo'}
              </span>
              {fornecedor.cnpj && <span style={s.cnpjTag}>{fornecedor.cnpj}</span>}
            </div>
          </div>
          <button style={s.btnEditar} onClick={() => navigate(`/fornecedores/${id}/editar`)}>
            Editar
          </button>
        </div>
      </div>

      <div style={s.card}>
        <h3 style={s.cardTitle}>Dados do Fornecedor</h3>
        <div style={dc.grid2}>
          <div>
            <p style={dc.secao}>Identificação</p>
            <Campo label="Nome / Razão Social" value={fornecedor.nome} />
            <Campo label="CNPJ"                value={fornecedor.cnpj} />
          </div>
          <div>
            <p style={dc.secao}>Contato</p>
            <Campo label="E-mail"   value={fornecedor.email} />
            <Campo label="Telefone" value={fornecedor.telefone} />
          </div>
        </div>
        {fornecedor.endereco && (
          <div style={{ marginTop: '1rem', borderTop: '1px solid #f3f4f6', paddingTop: '1rem' }}>
            <p style={dc.secao}>Endereço</p>
            <p style={{ color: '#374151', fontSize: '0.875rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {fornecedor.endereco}
            </p>
          </div>
        )}
      </div>

      <div style={s.card}>
        <div style={s.cardHeader}>
          <h3 style={s.cardTitle}>Produtos cadastrados</h3>
          <span style={s.contador}>{produtos.length} produto(s)</span>
        </div>

        {produtos.length === 0 ? (
          <p style={s.vazio}>Nenhum produto cadastrado para este fornecedor.</p>
        ) : (
          <div style={s.tabela}>
            <div style={s.thead}>
              <span style={{ flex: 3 }}>Nome</span>
              <span style={{ flex: 1.5 }}>Código</span>
              <span style={{ flex: 1.5, textAlign: 'right' }}>Preço Unitário</span>
            </div>
            {produtos.map((p) => (
              <div key={p.id} style={s.row}>
                <span style={{ flex: 3, fontWeight: 500 }}>{p.name || p.nome}</span>
                <span style={{ flex: 1.5, color: '#6b7280', fontFamily: 'monospace', fontSize: '0.83rem' }}>
                  {p.code || p.codigo || '—'}
                </span>
                <span style={{ flex: 1.5, textAlign: 'right', fontWeight: 600 }}>
                  {p.unit_price != null
                    ? `R$ ${parseFloat(p.unit_price).toFixed(2)}`
                    : p.preco_unitario != null
                      ? `R$ ${parseFloat(p.preco_unitario).toFixed(2)}`
                      : '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  container:  { maxWidth: 1000, margin: '0 auto', padding: '2rem 1rem' },
  topBar:     { marginBottom: '1.25rem' },
  btnVoltar:  { background: 'none', border: 'none', color: '#3730a3', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0, marginBottom: '0.5rem' },
  headerRow:  { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  title:      { fontSize: '1.5rem', fontWeight: 700, color: '#1a1a2e', margin: 0 },
  badge:      { color: '#fff', padding: '0.2rem 0.5rem', borderRadius: 10, fontSize: '0.7rem', fontWeight: 700 },
  cnpjTag:    { fontFamily: 'monospace', fontSize: '0.78rem', background: '#f3f4f6', color: '#374151', padding: '0.2rem 0.5rem', borderRadius: 6 },
  btnEditar:  { background: '#1a1a2e', color: '#fff', padding: '0.5rem 1rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 },
  card:       { background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', padding: '1.5rem', marginBottom: '1rem' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
  cardTitle:  { fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', margin: '0 0 1rem' },
  contador:   { fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 },
  vazio:      { color: '#9ca3af', textAlign: 'center', padding: '1.5rem 0', fontSize: '0.9rem' },
  tabela:     { borderRadius: 8, overflow: 'hidden', border: '1px solid #f3f4f6' },
  thead:      { display: 'flex', padding: '0.6rem 1rem', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' },
  row:        { display: 'flex', padding: '0.75rem 1rem', borderBottom: '1px solid #f3f4f6', alignItems: 'center', fontSize: '0.875rem' },
};

const dc = {
  grid2:        { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' },
  secao:        { fontSize: '0.75rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' },
  detalhe:      { display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid #f9fafb', gap: '0.5rem' },
  detalheLabel: { fontSize: '0.8rem', color: '#9ca3af', flexShrink: 0 },
  detalheValor: { fontSize: '0.85rem', color: '#1a1a2e', fontWeight: 500, textAlign: 'right', wordBreak: 'break-word' },
};
