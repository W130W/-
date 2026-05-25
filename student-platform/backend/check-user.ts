import db from './src/database/db';

async function checkCurrentUser() {
  try {
    console.log('=== 检查当前登录用户 ===\n');

    // 检查管理员用户
    const admin = await db.execute(`
      SELECT id, username, real_name, role, direction, department_id
      FROM users
      WHERE username = 'admin'
    `);

    console.log('管理员用户:');
    console.table(admin.rows);

    // 检查系主任用户
    const deptHead = await db.execute(`
      SELECT id, username, real_name, role, direction, department_id
      FROM users
      WHERE username = 'depthead'
    `);

    console.log('\n系主任用户:');
    console.table(deptHead.rows);

    // 检查所有用户
    const allUsers = await db.execute(`
      SELECT id, username, real_name, role, direction, department_id, status
      FROM users
      ORDER BY id
    `);

    console.log('\n所有用户:');
    console.table(allUsers.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkCurrentUser();
