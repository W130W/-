const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.get('/health', (req, res) => {
  console.log('[DEBUG] Health check received');
  res.json({ status: 'ok' });
});

app.get('/api/test', (req, res) => {
  res.json({ code: 200, message: 'Test successful' });
});

const server = app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`🚀 后端启动成功: http://localhost:${PORT}`);
});

setInterval(() => {
  console.log('[KEEPALIVE] Server is still running at', new Date().toLocaleTimeString());
}, 5000);

console.log('[DEBUG] Event loop active');
