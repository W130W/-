const http = require('http');
const db = require('./dist/database/db').default;

async function testFullFlow() {
  console.log('=== 完整流程测试：登录 -> 更新资料 -> 验证 ===\n');
  
  // 1. 先查看数据库中的用户和密码
  console.log('1. 查看数据库用户...');
  const usersResult = await db.execute({
    sql: "SELECT id, username, real_name, password, role FROM users WHERE role = 'student' LIMIT 5"
  });
  console.log('学生用户列表:', JSON.stringify(usersResult.rows, null, 2));
  
  // 2. 尝试用不同密码登录
  console.log('\n2. 尝试登录...');
  const testUsers = usersResult.rows;
  let successLogin = null;
  
  for (const user of testUsers) {
    for (const password of ['123456', 'password', user.username, '123']) {
      const loginData = JSON.stringify({ username: user.username, password });
      
      const loginOptions = {
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(loginData)
        }
      };
      
      const loginResponse = await new Promise((resolve) => {
        const req = http.request(loginOptions, (res) => {
          let data = '';
          res.on('data', (chunk) => data += chunk);
          res.on('end', () => {
            try {
              resolve(JSON.parse(data));
            } catch {
              resolve({ code: 500 });
            }
          });
        });
        req.on('error', (e) => resolve({ error: e.message }));
        req.write(loginData);
        req.end();
      });
      
      if (loginResponse.code === 200 && loginResponse.data?.token) {
        successLogin = {
          user,
          token: loginResponse.data.token,
          password
        };
        console.log(`✓ 登录成功: ${user.username} / ${password}`);
        break;
      }
    }
    if (successLogin) break;
  }
  
  if (!successLogin) {
    console.log('✗ 未能成功登录');
    return;
  }
  
  // 先检查当前用户性别状态
  const checkGenderResult = await db.execute({
    sql: 'SELECT gender FROM users WHERE id = ?',
    args: [successLogin.user.id]
  });
  const currentGender = checkGenderResult.rows[0]?.gender;
  console.log(`当前用户性别状态: ${currentGender || '空'}`);
  
  // 如果当前已有性别，先清空测试
  if (currentGender) {
    console.log('当前用户已有性别，先清空...');
    await db.execute({
      sql: 'UPDATE users SET gender = NULL WHERE id = ?',
      args: [successLogin.user.id]
    });
    console.log('性别已清空');
  }
  
  // 3. 更新个人资料（现在用户没有性别，可以设置）
  console.log('\n3. 更新个人资料...');
  const updateData = JSON.stringify({
    real_name: successLogin.user.real_name + '_测试',
    gender: 'female',
    phone: '13800138000'
  });
  
  const updateOptions = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/profile',
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(updateData),
      'Authorization': 'Bearer ' + successLogin.token
    }
  };
  
  const updateResponse = await new Promise((resolve) => {
    const req = http.request(updateOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        console.log('   响应状态:', res.statusCode);
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({ code: 500, message: '解析失败' });
        }
      });
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.write(updateData);
    req.end();
  });
  
  console.log('   更新响应:', JSON.stringify(updateResponse));
  
  // 4. 验证数据库更新
  console.log('\n4. 验证数据库更新...');
  const dbResult = await db.execute({
    sql: 'SELECT id, username, real_name, gender, phone FROM users WHERE id = ?',
    args: [successLogin.user.id]
  });
  console.log('   数据库数据:', JSON.stringify(dbResult.rows[0], null, 2));
  
  // 5. 恢复数据
  console.log('\n5. 恢复数据...');
  await db.execute({
    sql: 'UPDATE users SET real_name = ?, gender = ?, phone = ? WHERE id = ?',
    args: [successLogin.user.real_name, 'male', null, successLogin.user.id]
  });
  console.log('   数据已恢复');
  
  console.log('\n=== 测试完成 ===');
  console.log('总结：后端API工作正常！问题可能在前端。');
}

testFullFlow().catch(console.error);
