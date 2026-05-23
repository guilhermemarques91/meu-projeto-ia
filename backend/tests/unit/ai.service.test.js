const svc = require('../../services/ai.service');

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ai.service - chat', () => {
  test('retorna conteúdo da mensagem em resposta bem-sucedida', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content: 'Olá!' } }),
    });
    const result = await svc.chat([{ role: 'user', content: 'oi' }]);
    expect(result).toBe('Olá!');
  });

  test('retorna string vazia quando resposta não traz content', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    await expect(svc.chat([])).resolves.toBe('');
  });

  test('lança erro quando Ollama responde com status não-ok', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });
    await expect(svc.chat([])).rejects.toThrow('Ollama respondeu com status 500');
  });
});

describe('ai.service - chatStream', () => {
  test('invoca onChunk para cada linha JSON com content', async () => {
    const lines = [
      JSON.stringify({ message: { content: 'parte1' } }),
      JSON.stringify({ message: { content: 'parte2' } }),
      '',
    ].join('\n');

    let first = true;
    const reader = {
      read: jest.fn().mockImplementation(async () => {
        if (first) { first = false; return { done: false, value: Buffer.from(lines) }; }
        return { done: true };
      }),
    };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, body: { getReader: () => reader } });

    const chunks = [];
    await svc.chatStream([], (c) => chunks.push(c));
    expect(chunks).toEqual(['parte1', 'parte2']);
  });

  test('lança erro quando stream responde com status não-ok', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });
    await expect(svc.chatStream([], () => {})).rejects.toThrow('Ollama respondeu com status 503');
  });
});
