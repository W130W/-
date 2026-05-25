const db = require('./dist/database/db').default;

async function testDb() {
  console.log('=== 数据库测试 ===\n');
  
  // 1. 查看用户表结构
  console.log('1. 查看用户表结构...');
  const tableInfo = await db.execute({
    sql: "PRAGMA table_info(users)"
  });
  console.log('表结构:', JSON.stringify(tableInfo.rows, null, 2));
  
  // 2. 查看用户数据
  console.log('\n2. 查看用户数据...');
  const userResult = await db.execute({
    sql: "SELECT id, username, real_name, gender, phone FROM users WHERE id = 10"
  });
  console.log('用户数据:', JSON.stringify(userResult.rows[0], null, 2));
  
  // 3. 尝试直接更新
  console.log('\n3. 尝试直接更新...');
  await db.execute({
    sql: "UPDATE users SET gender = 'female', phone = '13800138000' WHERE id = 10"
  });
  
  // 4. 验证更新结果
  console.log('\n4. 验证更新结果...');
  const updatedResult = await db.execute({
    sql: "SELECT id, username, real_name, gender, phone FROM users WHERE id = 10"
  });
  console.log('更新后数据:', JSON.stringify(updatedResult.rows[0], null, 2));
  
  // 5. 恢复数据
  console.log('\n5. 恢复数据...');
  await db.execute({
    sql: "UPDATE users SET gender = NULL, phone = NULL WHERE id = 10"
  });
  
  console.log('\n=== 测试完成 ===');
}

testDb().catch(console.error);
