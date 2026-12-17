const http = require('http');
const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`
    <html dir="rtl">
      <body style="background:#111;color:#fff;font-family:sans-serif;padding:20px;">
        <h2>لوحة اختبار إرسال الهدايا - Mr. Ghazawi</h2>
        <button onclick="sendGift()" style="padding:12px 20px;font-size:16px;cursor:pointer;">
          🌹 إرسال هدية تجريبية الآن
        </button>
        <p id="st">جاري الاتصال...</p>
        <script>
          const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
          const ws = new WebSocket(proto + '//' + location.host);
          ws.onopen = () => document.getElementById('st').textContent = 'متصل بالخادم ✅';
          function sendGift() {
            ws.send(JSON.stringify({
              type: 'tiktok_gift',
              username: 'متابع تجريبي',
              avatarUrl: '',
              giftName: '🌹 وردة',
              repeatCount: 1
            }));
          }
        </script>
      </body>
    </html>
  `);
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (socket) => {
  socket.on('message', (raw) => {
    const msg = raw.toString();
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    });
  });
});

server.listen(PORT, () => {
  console.log('Server running on port ' + PORT);
});
