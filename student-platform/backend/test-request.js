const http = require('http');

async function testUpdateProfile() {
  console.log('=== 测试更新个人资料 ===\n');
  
  // 1. 先清空用户的性别和电话
  const db = require('./dist/database/db').default;
  await db.execute({
    sql: 'UPDATE users SET gender = NULL, phone = NULL WHERE id = 10'
  });
  
  // 2. 登录获取token
  console.log('1. 登录获取token...');
  const loginData = JSON.stringify({ username: 'WWX', password: '123456' });
  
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
  
  if (!loginResponse.data?.token) {
    console.log('登录失败:', loginResponse);
    return;
  }
  
  const token = loginResponse.data.token;
  console.log('登录成功，token:', token.substring(0, 20) + '...');
  
  // 3. 更新个人资料
  console.log('\n2. 更新个人资料...');
  const updateData = JSON.stringify({
    real_name: '魏无羡_测试',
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
      'Authorization': 'Bearer ' + token
    }
  };
  
  const updateResponse = await new Promise((resolve) => {
    const req = http.request(updateOptions, (res) => {
      console.log('响应状态码:', res.statusCode);
      console.log('响应头:', JSON.stringify(res.headers));
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({ code: 500, message: '解析失败', raw: data });
        }
      });
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.write(updateData);
    req.end();
  });
  
  console.log('更新响应:', JSON.stringify(updateResponse));
  
  // 4. 验证数据库
  console.log('\n3. 验证数据库...');
  const dbResult = await db.execute({
    sql: 'SELECT id, username, real_name, gender, phone FROM users WHERE id = 10'
  });
  console.log('数据库数据:', JSON.stringify(dbResult.rows[0], null, 2));
  
  // 5. 恢复数据
  console.log('\n4. 恢复数据...');
  await db.execute({
    sql: 'UPDATE users SET real_name = "魏无羡", gender = NULL, phone = NULL WHERE id = 10'
  });
  
  console.log('\n=== 测试完成 ===');
}

testUpdateProfile().catch(console.error);
