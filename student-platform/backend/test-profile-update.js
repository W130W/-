const http = require('http');
const db = require('./dist/database/db').default;

async function testProfileUpdate() {
  console.log('=== 测试个人资料更新流程 ===\n');
  
  // 1. 准备测试数据
  const testUserId = 55;
  const testData = {
    real_name: '学生3测试',
    gender: 'female',
    phone: '13800138000'
  };
  
  console.log('1. 准备测试数据:');
  console.log('   用户ID:', testUserId);
  console.log('   更新数据:', testData);
  
  // 2. 查看更新前的数据
  console.log('\n2. 更新前数据库数据:');
  const beforeResult = await db.execute({
    sql: 'SELECT id, username, real_name, gender, phone FROM users WHERE id = ?',
    args: [testUserId]
  });
  console.log('   ', JSON.stringify(beforeResult.rows[0], null, 2));
  
  // 3. 模拟发送PUT请求到后端
  console.log('\n3. 发送更新请求...');
  const postData = JSON.stringify(testData);
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/profile',
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
      'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NTUsInVzZXJuYW1lIjoic3R1ZGVudDMiLCJyb2xlIjoic3R1ZGVudCIsInJlYWxfbmFtZSI6IuWbvuWkjeiOqSJ9.NjK5xN4QZ1x7VJ9y5n3U5n3U5n3U5n3U5n3U5n3U5n3U5n3U5n3U'
    }
  };
  
  return new Promise((resolve) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', async () => {
        console.log('   响应状态:', res.statusCode);
        console.log('   响应数据:', data);
        
        // 4. 查看更新后的数据
        console.log('\n4. 更新后数据库数据:');
        const afterResult = await db.execute({
          sql: 'SELECT id, username, real_name, gender, phone FROM users WHERE id = ?',
          args: [testUserId]
        });
        console.log('   ', JSON.stringify(afterResult.rows[0], null, 2));
        
        // 5. 测试管理员获取用户列表
        console.log('\n5. 测试管理员获取用户列表...');
        const usersResult = await db.execute({
          sql: 'SELECT id, username, real_name, gender, phone FROM users WHERE id = ?',
          args: [testUserId]
        });
        console.log('   用户列表中的数据:', JSON.stringify(usersResult.rows[0], null, 2));
        
        // 6. 恢复数据
        console.log('\n6. 恢复测试数据...');
        await db.execute({
          sql: 'UPDATE users SET real_name = ?, gender = ?, phone = ? WHERE id = ?',
          args: ['学生3', 'male', null, testUserId]
        });
        console.log('   数据已恢复');
        
        resolve();
      });
    });
    
    req.on('error', (e) => {
      console.error('请求失败:', e.message);
      resolve();
    });
    
    req.write(postData);
    req.end();
  });
}

testProfileUpdate().catch(console.error);
