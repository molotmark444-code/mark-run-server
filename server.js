const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const players = new Map();
const events = [];

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  if (req.method === 'POST' && req.url === '/sync') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const now = Date.now();
        if (data.state && data.state.id) {
          players.set(data.state.id, { ...data.state, updatedAt: now });
        }
        if (Array.isArray(data.events)) {
          data.events.forEach(ev => events.push({ ...ev, ts: now }));
          while (events.length > 120) events.shift();
        }
        for (const [id, p] of players.entries()) {
          if (now - p.updatedAt > 6000) players.delete(id);
        }
        const since = Number(data.since || 0);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          now,
          players: Array.from(players.values()),
          events: events.filter(e => e.ts > since)
        }));
      } catch (e) {
        res.writeHead(400); res.end('{}');
      }
    });
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Mark Run Online Server is running!');
});

const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  ws.on('message', raw => {
    try {
      const text = raw.toString();
      wss.clients.forEach(c => { if (c !== ws && c.readyState === 1) c.send(text); });
    } catch (e) {}
  });
});

server.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
