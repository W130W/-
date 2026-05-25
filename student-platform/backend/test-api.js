const http = require('http');

function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function testApi() {
  try {
    // 先登录获取token
    console.log('=== 1. 登录 WWX ===');
    const loginOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    };
    const loginRes = await makeRequest(loginOptions, JSON.stringify({ username: 'WWX', password: '123456' }));
    console.log('登录响应:', JSON.stringify(loginRes.data, null, 2));
    
    const token = loginRes.data.data?.token;
    if (!token) {
      console.error('❌ 登录失败，未获取到token');
      return;
    }
    console.log('token:', token.substring(0, 20) + '...');

    // 获取学习资料
    console.log('\n=== 2. 获取学生端学习资料 ===');
    const materialsOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/learning/materials/my?page=1&pageSize=12',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    };
    const materialsRes = await makeRequest(materialsOptions);
    console.log('响应状态:', materialsRes.status);
    console.log('响应数据:', JSON.stringify(materialsRes.data, null, 2));

  } catch (error) {
    console.error('❌ 请求失败:', error.message);
  }
}

testApi();