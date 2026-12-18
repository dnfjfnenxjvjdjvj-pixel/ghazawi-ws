const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 10000;
const TIKTOK_USERNAME = (process.env.TIKTOK_USERNAME || 'one.state.administrator')
  .replace(/^@/, '')
  .trim();

app.get('/', (req, res) => {
  res.json({
    ok: true,
    service: 'ghazawi-ws',
    username: TIKTOK_USERNAME,
    clients: wss.clients.size,
  });
});

function broadcast(payload) {
  const msg = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(msg);
    }
  }
}

wss.on('connection', (socket) => {
  socket.send(JSON.stringify({ type: 'connected', username: TIKTOK_USERNAME }));
});

async function startTikTokListener() {
  try {
    const pkg = await import('tiktok-live-connector');
    const Connector =
      pkg.TikTokLiveConnection ||
      pkg.WebcastPushConnection ||
      pkg.default?.TikTokLiveConnection ||
      pkg.default?.WebcastPushConnection ||
      pkg.default;

    if (typeof Connector !== 'function') {
      console.error('Connector export mismatch. Keys:', Object.keys(pkg));
      return;
    }

    const tiktok = new Connector(TIKTOK_USERNAME);

    tiktok.on('gift', (data) => {
      broadcast({ type: 'gift', data });
    });

    tiktok.on('chat', (data) => {
      broadcast({ type: 'chat', data });
    });

    tiktok.on('error', (err) => {
      console.error('TikTok error:', err?.message || err);
    });

    tiktok.on('disconnected', () => {
      console.warn('TikTok disconnected, retrying in 15s...');
      setTimeout(startTikTokListener, 15000);
    });

    await tiktok.connect();
    console.log(`Connected to TikTok LIVE: @${TIKTOK_USERNAME}`);
  } catch (err) {
    console.error('TikTok connection failed:', err?.message || err);
    setTimeout(startTikTokListener, 15000);
  }
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  startTikTokListener();
});
