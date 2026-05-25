import db from './src/database/db';

async function cleanupTestUsers() {
  try {
    console.log('=== 删除测试人员 ===\n');

    // 需要保留的用户（根据用户名）
    const keepUsers = ['999', '123456789', '111', '222'];
    
    console.log('需要保留的用户：', keepUsers);

    // 删除不在保留列表中的用户（排除管理员 admin）
    const result = await db.execute(`
      DELETE FROM users 
      WHERE username NOT IN ('admin', '999', '123456789', '111', '222')
    `);

    console.log(`\n已删除 ${result.changes} 个测试用户`);

    // 显示剩余用户
    const remainingUsers = await db.execute(`
      SELECT id, username, real_name, role, direction, department_id, status
      FROM users
      ORDER BY id
    `);

    console.log('\n剩余用户：');
    console.table(remainingUsers.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

cleanupTestUsers();
