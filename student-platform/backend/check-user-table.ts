import db from './src/database/db';

async function checkUserTable() {
  try {
    console.log('=== 检查 users 表结构 ===\n');

    const schema = await db.execute('PRAGMA table_info(users)');
    console.log('users 表结构:');
    console.table(schema.rows);

    // 获取该院系所有学生
    const students = await db.execute(`
      SELECT id, username, real_name, direction, role, department_id
      FROM users
      WHERE role = 'student' AND department_id = 2
      ORDER BY id ASC
    `);

    console.log('\n该院系学生列表:');
    console.table(students.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkUserTable();
