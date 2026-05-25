const { createClient } = require('@libsql/client');
const db = createClient({ url: 'file:./data/student_platform.db' });

async function check() {
  try {
    const r = await db.execute("SELECT id, username, role, department_id FROM users WHERE username = 'depthead'");
    console.log('depthead user:', JSON.stringify(r.rows, null, 2));

    const r2 = await db.execute("SELECT * FROM users WHERE role = 'student' LIMIT 3");
    console.log('sample students:', JSON.stringify(r2.rows, null, 2));

    const r3 = await db.execute("PRAGMA table_info(users)");
    console.log('users table columns:', JSON.stringify(r3.rows, null, 2));
  } catch (e) {
    console.error('Error:', e.message);
  }
  process.exit();
}

check();