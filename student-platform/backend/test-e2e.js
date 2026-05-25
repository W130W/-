const http = require('http');
const db = require('./dist/database/db').default;

async function testE2E() {
  console.log('=== 端到端测试 ===\n');
  
  // 1. 先尝试不同密码登录
  const testPasswords = ['123456', 'password', '123', 'admin'];
  
  let token = null;
  let userId = null;
  
  for (const password of testPasswords) {
    console.log(`尝试登录: admin / ${password}`);
    
    const loginData = JSON.stringify({ username: 'admin', password });
    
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
            resolve({ code: 500, message: '解析失败' });
          }
        });
      });
      req.on('error', (e) => resolve({ error: e.message }));
      req.write(loginData);
      req.end();
    });
    
    if (loginResponse.code === 200 && loginResponse.data?.token) {
      token = loginResponse.data.token;
      userId = loginResponse.data.user.id;
      console.log('✓ 登录成功! Token:', token.substring(0, 20) + '...');
      break;
    } else {
      console.log('✗ 登录失败:', loginResponse.message);
    }
  }
  
  if (!token) {
    console.log('\n无法登录，跳过后续测试');
    return;
  }
  
  // 2. 更新个人资料
  console.log('\n2. 更新个人资料...');
  const updateData = JSON.stringify({
    real_name: '测试管理员',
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
  
  // 3. 验证数据库更新
  console.log('\n3. 验证数据库更新...');
  const dbResult = await db.execute({
    sql: 'SELECT id, username, real_name, gender, phone FROM users WHERE id = ?',
    args: [userId]
  });
  console.log('   数据库数据:', JSON.stringify(dbResult.rows[0], null, 2));
  
  // 4. 获取用户列表（模拟管理员查看）
  console.log('\n4. 获取用户列表...');
  const usersOptions = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/admin/users?role=student&page=1&pageSize=5',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer ' + token
    }
  };
  
  const usersResponse = await new Promise((resolve) => {
    const req = http.request(usersOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({ code: 500, message: '解析失败' });
        }
      });
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.end();
  });
  
  console.log('   用户列表响应:', usersResponse.code === 200 ? '成功' : '失败');
  if (usersResponse.data?.list) {
    console.log('   用户列表示例:', JSON.stringify(usersResponse.data.list.slice(0, 3), null, 2));
  }
  
  // 5. 恢复数据
  console.log('\n5. 恢复数据...');
  await db.execute({
    sql: 'UPDATE users SET real_name = ?, phone = ? WHERE id = ?',
    args: ['系统管理员', null, userId]
  });
  console.log('   数据已恢复');
}

testE2E().catch(console.error);
