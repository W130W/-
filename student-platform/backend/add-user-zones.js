const libsql = require('@libsql/client');
const path = require('path');

async function addUserZones() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 获取所有学生及其方向
    const students = await db.execute(`
      SELECT id, username, real_name, direction FROM users WHERE role = 'student'
    `);
    console.log(`📋 找到 ${students.rows.length} 名学生`);

    // 获取所有专区
    const zones = await db.execute('SELECT id, name, slug FROM zones');
    const zoneMap = new Map(zones.rows.map(z => [z.slug, z.id]));
    console.log(`🌍 可用专区:`, zones.rows);

    // 为有方向的学生添加专区关联
    let addedCount = 0;
    for (const student of students.rows) {
      if (student.direction) {
        const zoneId = zoneMap.get(student.direction);
        if (zoneId) {
          await db.execute(`
            INSERT OR IGNORE INTO user_zones (user_id, zone_id)
            VALUES (?, ?)
          `, [student.id, zoneId]);
          console.log(`✅ 学生 ${student.username} (${student.real_name}) 已加入专区 ${student.direction}`);
          addedCount++;
        } else {
          console.log(`❌ 学生 ${student.username} 的方向 ${student.direction} 未找到对应专区`);
        }
      } else {
        console.log(`⚠️ 学生 ${student.username} (${student.real_name}) 没有设置方向`);
      }
    }

    // 验证结果
    const result = await db.execute('SELECT COUNT(*) as count FROM user_zones');
    console.log(`\n🎉 完成！共为 ${addedCount} 名学生添加了专区关联`);
    console.log(`📊 user_zones 表现在有 ${result.rows[0].count} 条记录`);

  } catch (error) {
    console.error('❌ 添加专区关联失败:', error);
  }
}

addUserZones();