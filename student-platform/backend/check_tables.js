const { createClient } = require('@libsql/client');
const db = createClient({ url: 'file:./data/student_platform.db' });

async function check() {
  try {
    const r = await db.execute("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('Tables:', JSON.stringify(r.rows, null, 2));
  } catch (e) {
    console.error('Error:', e.message);
  }
  process.exit();
}

check();