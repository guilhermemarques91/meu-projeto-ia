const BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const MODEL    = process.env.OLLAMA_MODEL    || 'qwen2:7b';

async function chat(messages) {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ model: MODEL, messages, stream: false }),
  });

  if (!res.ok) throw new Error(`Ollama respondeu com status ${res.status}`);

  const data = await res.json();
  return data.message?.content ?? '';
}

async function chatStream(messages, onChunk) {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ model: MODEL, messages, stream: true }),
  });

  if (!res.ok) throw new Error(`Ollama respondeu com status ${res.status}`);

  const reader  = res.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    for (const line of decoder.decode(value).split('\n')) {
      if (!line.trim()) continue;
      try {
        const chunk = JSON.parse(line);
        if (chunk.message?.content) onChunk(chunk.message.content);
      } catch {}
    }
  }
}

module.exports = { chat, chatStream, MODEL };
