const express = require('express');
const cors = require('cors');
const { createClient } = require('@libsql/client');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3006;

// 创建数据库目录
const dbDir = path.join(__dirname, 'data');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

// 创建数据库连接
const dbPath = path.join(dbDir, 'test.db');
console.log(`[DB] Database path: ${dbPath}`);

const db = createClient({
  url: `file:${dbPath}`,
});

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.get('/api/test', async (req, res) => {
  console.log('[TEST] API called');
  try {
    const result = await db.execute('SELECT 1 as test');
    console.log('[DB] Query result:', result);
    res.json({ message: 'Hello World!', dbResult: result.rows });
  } catch (err) {
    console.error('[DB ERROR]', err);
    res.status(500).json({ error: err.message });
  }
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
