import { useState, useRef, useEffect } from 'react';
import api from '../services/api';

const BOAS_VINDAS = { role: 'assistant', content: 'Olá! Sou seu assistente ERP com IA. Posso ajudar com compras, estoque, financeiro e mais. Como posso ajudar?' };

export default function AiChat() {
  const [open, setOpen]       = useState(false);
  const [msgs, setMsgs]       = useState([BOAS_VINDAS]);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const [online, setOnline]   = useState(null);
  const bottomRef             = useRef(null);
  const textareaRef           = useRef(null);

  // Verifica status da IA ao abrir
  useEffect(() => {
    if (!open || online !== null) return;
    api.get('/api/ai/status').then((r) => setOnline(r.data.online)).catch(() => setOnline(false));
  }, [open, online]);

  // Scroll para última mensagem
  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, open]);

  // Foca no textarea ao abrir
  useEffect(() => {
    if (open) setTimeout(() => textareaRef.current?.focus(), 100);
  }, [open]);

  const token = localStorage.getItem('token');
  if (!token) return null;

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', content: text };
    setMsgs((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/api/ai/chat', { messages: [...msgs, userMsg] });
      setMsgs((prev) => [...prev, { role: 'assistant', content: data.content }]);
    } catch (err) {
      const detail = err.response?.data?.detail || '';
      setMsgs((prev) => [...prev, {
        role: 'assistant',
        content: `Erro ao conectar com a IA. Verifique se o Ollama está rodando.\n${detail}`,
      }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }

  function clearChat() { setMsgs([BOAS_VINDAS]); }

  return (
    <>
      {/* Botão flutuante */}
      <button
        onClick={() => setOpen((v) => !v)}
        style={{ ...s.fab, background: open ? '#374151' : '#1a1a2e' }}
        title="Assistente IA"
      >
        {open ? '✕' : '🤖'}
      </button>

      {/* Painel de chat */}
      {open && (
        <div style={s.panel}>
          {/* Header */}
          <div style={s.header}>
            <div style={s.headerLeft}>
              <span style={s.headerIcon}>🤖</span>
              <div>
                <span style={s.headerTitle}>Assistente IA</span>
                <span style={{ ...s.statusDot, background: online === true ? '#10b981' : online === false ? '#ef4444' : '#f59e0b' }} />
              </div>
            </div>
            <div style={s.headerRight}>
              <span style={s.modelBadge}>qwen2.5-coder:7b</span>
              <button onClick={clearChat} style={s.btnClear} title="Limpar conversa">↺</button>
            </div>
          </div>

          {/* Mensagens */}
          <div style={s.messages}>
            {msgs.map((m, i) => (
              <div key={i} style={m.role === 'user' ? s.userBubble : s.botBubble}>
                {m.content.split('\n').map((line, j) => (
                  <span key={j}>{line}{j < m.content.split('\n').length - 1 && <br />}</span>
                ))}
              </div>
            ))}
            {loading && (
              <div style={s.botBubble}>
                <span style={s.dots}>
                  <span>.</span><span>.</span><span>.</span>
                </span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={s.inputArea}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Pergunte algo... (Enter para enviar, Shift+Enter para nova linha)"
              style={s.textarea}
              rows={2}
              disabled={loading}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              style={{ ...s.sendBtn, opacity: loading || !input.trim() ? 0.5 : 1 }}
            >
              Enviar
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes blink {
          0%, 80%, 100% { opacity: 0; }
          40% { opacity: 1; }
        }
        [data-dots] span { animation: blink 1.4s infinite; }
        [data-dots] span:nth-child(2) { animation-delay: 0.2s; }
        [data-dots] span:nth-child(3) { animation-delay: 0.4s; }
      `}</style>
    </>
  );
}

const s = {
  fab: {
    position: 'fixed', bottom: 28, right: 28, zIndex: 1000,
    width: 56, height: 56, borderRadius: '50%',
    border: 'none', fontSize: '1.5rem', cursor: 'pointer',
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', transition: 'background 0.2s',
  },
  panel: {
    position: 'fixed', bottom: 96, right: 28, zIndex: 999,
    width: 380, height: 520, borderRadius: 16,
    background: '#fff', boxShadow: '0 8px 40px rgba(0,0,0,0.18)',
    display: 'flex', flexDirection: 'column', overflow: 'hidden',
    border: '1px solid #e5e7eb',
  },
  header: {
    background: '#1a1a2e', color: '#fff',
    padding: '0.85rem 1rem',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    flexShrink: 0,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '0.6rem' },
  headerIcon: { fontSize: '1.4rem' },
  headerTitle:{ fontSize: '0.95rem', fontWeight: 700 },
  statusDot:  { display: 'inline-block', width: 8, height: 8, borderRadius: '50%', marginLeft: 6, verticalAlign: 'middle' },
  headerRight:{ display: 'flex', alignItems: 'center', gap: '0.5rem' },
  modelBadge: { fontSize: '0.68rem', background: '#0f3460', color: '#93c5fd', padding: '0.15rem 0.5rem', borderRadius: 8, fontWeight: 600 },
  btnClear:   { background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', fontSize: '1rem', cursor: 'pointer', borderRadius: 6, width: 28, height: 28 },
  messages:   {
    flex: 1, overflowY: 'auto', padding: '1rem',
    display: 'flex', flexDirection: 'column', gap: '0.6rem',
    background: '#f9fafb',
  },
  userBubble: {
    alignSelf: 'flex-end', background: '#1a1a2e', color: '#fff',
    padding: '0.6rem 0.9rem', borderRadius: '14px 14px 4px 14px',
    fontSize: '0.86rem', maxWidth: '80%', lineHeight: 1.5, wordBreak: 'break-word',
  },
  botBubble: {
    alignSelf: 'flex-start', background: '#fff', color: '#374151',
    padding: '0.6rem 0.9rem', borderRadius: '14px 14px 14px 4px',
    fontSize: '0.86rem', maxWidth: '85%', lineHeight: 1.5, wordBreak: 'break-word',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb',
  },
  dots: { display: 'inline-flex', gap: 2, fontSize: '1.4rem', lineHeight: 1 },
  inputArea: {
    padding: '0.75rem', borderTop: '1px solid #e5e7eb',
    display: 'flex', gap: '0.5rem', flexShrink: 0, background: '#fff',
  },
  textarea: {
    flex: 1, resize: 'none', border: '1.5px solid #e5e7eb', borderRadius: 10,
    padding: '0.55rem 0.75rem', fontSize: '0.85rem', fontFamily: 'inherit',
    outline: 'none', lineHeight: 1.5,
  },
  sendBtn: {
    background: '#1a1a2e', color: '#fff', border: 'none',
    borderRadius: 10, padding: '0 1rem', fontSize: '0.85rem',
    fontWeight: 600, cursor: 'pointer', transition: 'opacity 0.2s',
  },
};
