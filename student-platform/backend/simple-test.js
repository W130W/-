const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3005;

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.get('/api/test', (req, res) => {
  console.log('[TEST] API called');
  res.json({ message: 'Hello World!' });
});

app.get('/api/health', (req, res) => {
  console.log('[HEALTH] Check');
  res.json({ status: 'ok' });
});

const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

setInterval(() => {
  console.log(`[KEEPALIVE] Server running at ${new Date().toLocaleTimeString()}`);
}, 2000);

process.on('exit', (code) => {
  console.log(`[EXIT] Process exited with code ${code}`);
});

process.on('uncaughtException', (err) => {
  console.error('[EXCEPTION]', err);
});
