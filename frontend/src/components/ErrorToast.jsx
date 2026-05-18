import { useEffect } from 'react';

export default function ErrorToast({ mensagem, detalhes, onClose, autoClose = 8000 }) {
  useEffect(() => {
    if (!mensagem) return;
    const t = setTimeout(onClose, autoClose);
    return () => clearTimeout(t);
  }, [mensagem]);

  if (!mensagem) return null;

  return (
    <>
      {/* Overlay escurecido */}
      <div style={s.overlay} onClick={onClose} />

      {/* Caixa flutuante central */}
      <div style={s.box} role="alert">
        <div style={s.header}>
          <span style={s.icon}>⚠️</span>
          <strong style={s.titulo}>Erro ao salvar</strong>
          <button style={s.fechar} onClick={onClose}>✕</button>
        </div>

        <p style={s.msg}>{mensagem}</p>

        {detalhes && detalhes.length > 0 && (
          <ul style={s.lista}>
            {detalhes.map((d, i) => <li key={i} style={s.item}>{d}</li>)}
          </ul>
        )}

        <div style={s.rodape}>
          <span style={s.hint}>Verifique o console do backend para mais detalhes.</span>
          <button style={s.btnOk} onClick={onClose}>OK</button>
        </div>
      </div>
    </>
  );
}

const s = {
  overlay: {
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,0.45)',
    zIndex: 9998,
  },
  box: {
    position: 'fixed',
    top: '50%', left: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: 9999,
    background: '#fff',
    borderRadius: 14,
    boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
    padding: '1.75rem 2rem',
    minWidth: 340,
    maxWidth: 520,
    width: '90vw',
  },
  header: { display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.9rem' },
  icon:   { fontSize: '1.4rem' },
  titulo: { flex: 1, fontSize: '1rem', color: '#991b1b' },
  fechar: { background: 'none', border: 'none', fontSize: '1rem', color: '#9ca3af', cursor: 'pointer', padding: '0.1rem 0.3rem', lineHeight: 1 },
  msg:    { color: '#374151', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '0.5rem' },
  lista:  { margin: '0.5rem 0 0 1rem', padding: 0, listStyle: 'disc' },
  item:   { color: '#dc2626', fontSize: '0.83rem', marginBottom: '0.25rem' },
  rodape: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', borderTop: '1px solid #f3f4f6', paddingTop: '1rem' },
  hint:   { fontSize: '0.75rem', color: '#9ca3af' },
  btnOk:  { background: '#1a1a2e', color: '#fff', border: 'none', padding: '0.5rem 1.25rem', borderRadius: 8, cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 },
};
