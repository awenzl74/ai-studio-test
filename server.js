
const WebSocket = require('ws');

// Port für den WebSocket-Server
const PORT = 8080;
const wss = new WebSocket.Server({ port: PORT });

console.log(`RPG WebSocket Server läuft auf ws://localhost:${PORT}`);

wss.on('connection', (ws) => {
  console.log('Ein neuer Abenteurer hat die Welt betreten.');

  ws.on('message', (data) => {
    // Nachricht parsen, um sicherzugehen, dass es valid ist (optional)
    // Wir leiten die Nachricht an alle anderen Clients weiter
    wss.clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  });

  ws.on('close', () => {
    console.log('Ein Abenteurer hat die Welt verlassen.');
  });

  ws.on('error', (error) => {
    console.error('WebSocket Fehler:', error);
  });
});
