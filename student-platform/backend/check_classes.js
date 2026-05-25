const { createClient } = require('@libsql/client');
const db = createClient({ url: 'file:./data/student_platform.db' });

async function check() {
  try {
    const r = await db.execute("PRAGMA table_info(classes)");
    console.log('classes table columns:', JSON.stringify(r.rows, null, 2));

    const r2 = await db.execute("PRAGMA table_info(class_teachers)");
    console.log('class_teachers table columns:', JSON.stringify(r2.rows, null, 2));

    const r3 = await db.execute("PRAGMA table_info(class_students)");
    console.log('class_students table columns:', JSON.stringify(r3.rows, null, 2));

    const r4 = await db.execute("SELECT * FROM classes LIMIT 3");
    console.log('sample classes:', JSON.stringify(r4.rows, null, 2));
  } catch (e) {
    console.error('Error:', e.message);
  }
  process.exit();
}

check();