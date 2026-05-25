const db = require('./dist/database/db').default;

async function testDBFlow() {
  console.log('=== 测试数据库数据流程 ===\n');
  
  // 使用学生用户进行测试
  const studentId = 53; // student1
  
  console.log('1. 更新学生数据...');
  await db.execute({
    sql: 'UPDATE users SET real_name = ?, gender = ?, phone = ? WHERE id = ?',
    args: ['学生1_测试', 'female', '13800138000', studentId]
  });
  console.log('   ✓ 数据更新成功');
  
  console.log('\n2. 查询更新后的数据...');
  const studentResult = await db.execute({
    sql: 'SELECT id, username, real_name, gender, phone FROM users WHERE id = ?',
    args: [studentId]
  });
  console.log('   学生数据:', JSON.stringify(studentResult.rows[0], null, 2));
  
  console.log('\n3. 模拟管理员查询用户列表...');
  const adminResult = await db.execute({
    sql: `
      SELECT u.id, u.username, u.real_name, u.role, u.gender, u.phone,
             s.name as school_name, d.name as department_name
      FROM users u
      LEFT JOIN schools s ON u.school_id = s.id
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.id = ?
    `,
    args: [studentId]
  });
  console.log('   管理员查询结果:', JSON.stringify(adminResult.rows[0], null, 2));
  
  // 检查是否包含gender和phone字段
  const userData = adminResult.rows[0];
  console.log('\n4. 验证字段是否存在:');
  console.log(`   gender字段存在: ${'gender' in userData}`);
  console.log(`   phone字段存在: ${'phone' in userData}`);
  console.log(`   gender值: ${userData.gender}`);
  console.log(`   phone值: ${userData.phone}`);
  
  // 恢复数据
  console.log('\n5. 恢复原始数据...');
  await db.execute({
    sql: 'UPDATE users SET real_name = ?, gender = ?, phone = ? WHERE id = ?',
    args: ['学生1', 'female', null, studentId]
  });
  console.log('   ✓ 数据已恢复');
  
  console.log('\n=== 测试完成 ===');
}

testDBFlow().catch(console.error);
