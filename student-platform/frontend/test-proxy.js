const http = require('http');

function makeRequest(options) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, headers: res.headers, body: body.substring(0, 100) });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function testProxy() {
  try {
    // 测试 Vite 代理 (通过前端 5173 端口)
    console.log('=== 测试 Vite 代理 (localhost:5173) ===');
    const res = await makeRequest({
      hostname: 'localhost',
      port: 5173,
      path: '/uploads/2aaa0d6eb327867e437c867cae233cb4.mp4',
      method: 'GET'
    });
    console.log('响应状态:', res.status);
    console.log('Content-Type:', res.headers['content-type']);
    console.log('文件开头:', res.body);

    if (res.status === 200) {
      console.log('\n✅ Vite 代理正常工作');
    } else {
      console.log('\n❌ Vite 代理返回:', res.status);
    }

  } catch (error) {
    console.error('❌ 请求失败:', error.message);
  }
}

testProxy();