const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  console.log('[TEST] Health check received');
  res.json({ status: 'ok' });
});

app.get('/api/test', (req, res) => {
  console.log('[TEST] Test endpoint received');
  res.json({ message: 'Hello World!' });
});

const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`🚀 Test server running at http://localhost:${PORT}`);
});

setInterval(() => {
  console.log('[KEEPALIVE] Server is still running at', new Date().toLocaleTimeString());
}, 5000);

process.on('exit', (code) => {
  console.error(`[PROCESS EXIT] Process exiting with code: ${code}`);
});

process.on('SIGINT', () => {
  console.error('[SIGINT] Received SIGINT signal');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.error('[SIGTERM] Received SIGTERM signal');
  process.exit(0);
});
