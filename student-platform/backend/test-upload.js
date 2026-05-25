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

async function testUpload() {
  try {
    // 测试后端 uploads 静态文件服务
    console.log('=== 测试后端静态文件服务 ===');
    const res = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/uploads/2aaa0d6eb327867e437c867cae233cb4.mp4',
      method: 'GET'
    });
    console.log('响应状态:', res.status);
    console.log('Content-Type:', res.headers['content-type']);
    console.log('文件开头:', res.body);

    if (res.status === 200) {
      console.log('\n✅ 后端静态文件服务正常');
    } else {
      console.log('\n❌ 后端静态文件服务返回:', res.status);
    }

  } catch (error) {
    console.error('❌ 请求失败:', error.message);
  }
}

testUpload();