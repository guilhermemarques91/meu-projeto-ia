const aiService = require('../services/ai.service');

async function chat(req, res) {
  const { messages, message } = req.body;

  if (!messages && !message) {
    return res.status(400).json({ error: 'Envie "messages" (array) ou "message" (string)' });
  }

  const msgs = messages ?? [{ role: 'user', content: message }];

  // Streaming via Server-Sent Events
  if (req.headers.accept === 'text/event-stream') {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      await aiService.chatStream(msgs, (chunk) => {
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      });
      res.write('data: [DONE]\n\n');
    } catch (err) {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    }
    return res.end();
  }

  // Resposta normal (JSON)
  try {
    const content = await aiService.chat(msgs);
    return res.json({ content, model: aiService.MODEL });
  } catch (err) {
    return res.status(503).json({ error: 'Serviço de IA indisponível', detail: err.message });
  }
}

async function status(req, res) {
  try {
    const r = await fetch(`${process.env.OLLAMA_BASE_URL || 'http://localhost:11434'}/api/tags`);
    const data = await r.json();
    const available = (data.models ?? []).map((m) => m.name);
    return res.json({ online: true, model: aiService.MODEL, available });
  } catch {
    return res.json({ online: false, model: aiService.MODEL });
  }
}

module.exports = { chat, status };
