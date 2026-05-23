jest.mock('../../services/ai.service');

const aiService = require('../../services/ai.service');
const aiCtrl = require('../../controllers/ai.controller');

aiService.MODEL = 'test-model';

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  res.setHeader = jest.fn();
  res.write = jest.fn();
  res.end = jest.fn(() => res);
  return res;
}

beforeEach(() => jest.clearAllMocks());

describe('ai.controller - chat', () => {
  test('responde 400 quando nem messages nem message são enviados', async () => {
    const res = mockRes();
    await aiCtrl.chat({ body: {}, headers: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('aceita "message" string e responde JSON com content e model', async () => {
    aiService.chat.mockResolvedValue('resposta');
    const res = mockRes();
    await aiCtrl.chat({ body: { message: 'oi' }, headers: {} }, res);
    expect(aiService.chat).toHaveBeenCalledWith([{ role: 'user', content: 'oi' }]);
    expect(res.json).toHaveBeenCalledWith({ content: 'resposta', model: 'test-model' });
  });

  test('aceita "messages" array', async () => {
    aiService.chat.mockResolvedValue('ok');
    const res = mockRes();
    const msgs = [{ role: 'user', content: 'a' }];
    await aiCtrl.chat({ body: { messages: msgs }, headers: {} }, res);
    expect(aiService.chat).toHaveBeenCalledWith(msgs);
  });

  test('responde 503 quando o serviço de IA falha', async () => {
    aiService.chat.mockRejectedValue(new Error('offline'));
    const res = mockRes();
    await aiCtrl.chat({ body: { message: 'oi' }, headers: {} }, res);
    expect(res.status).toHaveBeenCalledWith(503);
  });

  test('modo streaming envia chunks SSE e finaliza com [DONE]', async () => {
    aiService.chatStream.mockImplementation(async (msgs, onChunk) => {
      onChunk('parte1');
      onChunk('parte2');
    });
    const res = mockRes();
    await aiCtrl.chat({ body: { message: 'oi' }, headers: { accept: 'text/event-stream' } }, res);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.write).toHaveBeenCalledWith('data: [DONE]\n\n');
    expect(res.end).toHaveBeenCalled();
  });

  test('streaming escreve erro no SSE quando o serviço falha', async () => {
    aiService.chatStream.mockRejectedValue(new Error('stream falhou'));
    const res = mockRes();
    await aiCtrl.chat({ body: { message: 'oi' }, headers: { accept: 'text/event-stream' } }, res);
    expect(res.write).toHaveBeenCalledWith(expect.stringContaining('stream falhou'));
    expect(res.end).toHaveBeenCalled();
  });
});

describe('ai.controller - status', () => {
  test('retorna online:true com modelos disponíveis', async () => {
    global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ models: [{ name: 'm1' }] }) });
    const res = mockRes();
    await aiCtrl.status({}, res);
    expect(res.json).toHaveBeenCalledWith({ online: true, model: 'test-model', available: ['m1'] });
  });

  test('retorna online:false quando Ollama está inacessível', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    const res = mockRes();
    await aiCtrl.status({}, res);
    expect(res.json).toHaveBeenCalledWith({ online: false, model: 'test-model' });
  });
});
