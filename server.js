const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Mark Run Online Server is running!');
});

const wss = new WebSocketServer({ server });

wss.on('connection', ws => {
  let pid = null;

  ws.on('message', raw => {
    try {
      const text = raw.toString();
      const msg = JSON.parse(text);
      if (msg.type === 'state' && msg.id) pid = msg.id;
      wss.clients.forEach(client => {
        if (client !== ws && client.readyState === 1) client.send(text);
      });
    } catch (e) {}
  });

  ws.on('close', () => {
    if (pid) {
      const leaveMsg = JSON.stringify({ type: 'leave', id: pid });
      wss.clients.forEach(client => {
        if (client.readyState === 1) client.send(leaveMsg);
      });
    }
  });
});

server.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
