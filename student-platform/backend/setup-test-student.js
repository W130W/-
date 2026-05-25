const libsql = require('@libsql/client');
const path = require('path');

async function setupTestStudent() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 为 student1 设置方向为造价学习
    await db.execute(`
      UPDATE users SET direction = 'cost-estimation' WHERE username = 'student1'
    `);
    console.log('✅ 已为 student1 设置方向为造价学习');

    // 添加专区关联
    await db.execute(`
      INSERT OR IGNORE INTO user_zones (user_id, zone_id)
      SELECT id, 1 FROM users WHERE username = 'student1'
    `);
    console.log('✅ 已将 student1 添加到造价学习专区');

    // 验证
    const student = await db.execute(`
      SELECT u.id, u.username, u.real_name, u.direction, uz.zone_id 
      FROM users u 
      LEFT JOIN user_zones uz ON u.id = uz.user_id 
      WHERE u.username = 'student1'
    `);
    console.log('📋 student1 信息:', student.rows[0]);

    // 查看该学生可以看到的学习资料
    const materials = await db.execute(`
      SELECT lm.* FROM learning_materials lm
      WHERE lm.zone_id IN (SELECT zone_id FROM user_zones WHERE user_id = (SELECT id FROM users WHERE username = 'student1'))
    `);
    console.log(`📚 student1 可以看到 ${materials.rows.length} 条学习资料`);

  } catch (error) {
    console.error('❌ 设置失败:', error);
  }
}

setupTestStudent();