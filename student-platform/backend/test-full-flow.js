const http = require('http');

async function loginAndUpdate() {
  console.log('=== 完整流程测试：登录 -> 更新资料 -> 查询 ===\n');
  
  // 1. 先登录获取token
  console.log('1. 登录获取Token...');
  const loginData = JSON.stringify({ username: 'student3', password: '123456' });
  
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
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.write(loginData);
    req.end();
  });
  
  console.log('   登录响应:', JSON.stringify(loginResponse));
  
  if (!loginResponse.data?.token) {
    console.log('登录失败！');
    return;
  }
  
  const token = loginResponse.data.token;
  console.log('   获取到Token:', token.substring(0, 20) + '...');
  
  // 2. 更新个人资料
  console.log('\n2. 更新个人资料...');
  const updateData = JSON.stringify({
    real_name: '学生3测试',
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
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        console.log('   响应状态:', res.statusCode);
        resolve(JSON.parse(data));
      });
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.write(updateData);
    req.end();
  });
  
  console.log('   更新响应:', JSON.stringify(updateResponse));
  
  // 3. 获取个人资料验证更新
  console.log('\n3. 获取个人资料验证更新...');
  const profileOptions = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/profile',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer ' + token
    }
  };
  
  const profileResponse = await new Promise((resolve) => {
    const req = http.request(profileOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.end();
  });
  
  console.log('   个人资料:', JSON.stringify(profileResponse.data));
  
  // 4. 测试管理员获取用户列表
  console.log('\n4. 测试管理员获取用户列表...');
  // 使用管理员账号登录
  const adminLoginData = JSON.stringify({ username: 'admin', password: '123456' });
  
  const adminLoginOptions = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(adminLoginData)
    }
  };
  
  const adminLoginResponse = await new Promise((resolve) => {
    const req = http.request(adminLoginOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.write(adminLoginData);
    req.end();
  });
  
  if (adminLoginResponse.data?.token) {
    const adminToken = adminLoginResponse.data.token;
    
    const usersOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/admin/users?role=student&page=1&pageSize=10',
      method: 'GET',
      headers: {
        'Authorization': 'Bearer ' + adminToken
      }
    };
    
    const usersResponse = await new Promise((resolve) => {
      const req = http.request(usersOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => resolve(JSON.parse(data)));
      });
      req.on('error', (e) => resolve({ error: e.message }));
      req.end();
    });
    
    console.log('   用户列表:', JSON.stringify(usersResponse.data?.list?.find(u => u.username === 'student3')));
  }
  
  // 5. 恢复数据
  console.log('\n5. 恢复测试数据...');
  const { db } = require('./dist/database/db');
  await db.execute({
    sql: 'UPDATE users SET real_name = ?, gender = ?, phone = ? WHERE id = ?',
    args: ['学生3', 'male', null, 55]
  });
  console.log('   数据已恢复');
}

loginAndUpdate().catch(console.error);
