const { createClient } = require('redis');

const client = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    // Stop retrying after 5 attempts so commands in the queue get rejected
    reconnectStrategy: (retries) => (retries > 5 ? false : Math.min(retries * 200, 2000)),
    connectTimeout: 3000,
  },
  password: process.env.REDIS_PASSWORD || undefined,
  disableOfflineQueue: true, // fail fast — never queue commands when disconnected
});

client.on('error', (err) => console.error('Redis erro:', err.message));
client.on('connect', () => console.log('✓ Redis conectado'));

module.exports = client;
