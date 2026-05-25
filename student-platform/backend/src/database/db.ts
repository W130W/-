import { createClient, Client } from '@libsql/client';
import path from 'path';
import fs from 'fs';

const dbDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const dbPath = path.join(dbDir, 'student_platform.db');

const db: Client = createClient({
  url: `file:${dbPath}`,
});

export default db;
