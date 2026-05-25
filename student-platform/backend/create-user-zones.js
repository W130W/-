const libsql = require('@libsql/client');
const path = require('path');

async function createTable() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 创建 user_zones 表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS user_zones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        zone_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, zone_id)
      )
    `);
    console.log('✅ user_zones 表创建成功');

    // 检查是否有 student_zones 表，并迁移数据
    try {
      const result = await db.execute('SELECT * FROM student_zones LIMIT 1');
      console.log('📦 发现 student_zones 表，开始迁移数据...');
      
      // 迁移数据
      await db.execute(`
        INSERT OR IGNORE INTO user_zones (user_id, zone_id, created_at)
        SELECT student_id AS user_id, zone_id, created_at FROM student_zones
      `);
      console.log('✅ 数据迁移成功');
    } catch (e) {
      console.log('ℹ️ 未找到 student_zones 表，跳过数据迁移');
    }

    // 查询验证
    const userZones = await db.execute('SELECT COUNT(*) as count FROM user_zones');
    console.log(`✅ user_zones 表中有 ${userZones.rows[0].count} 条记录`);

  } catch (error) {
    console.error('❌ 创建表失败:', error);
  }
}

createTable();