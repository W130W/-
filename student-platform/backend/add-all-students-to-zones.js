const libsql = require('@libsql/client');
const path = require('path');

async function addAllStudentsToZones() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 获取所有学生
    const students = await db.execute(`
      SELECT id, username, real_name, direction FROM users WHERE role = 'student'
    `);
    console.log(`📋 找到 ${students.rows.length} 名学生`);

    // 获取所有专区
    const zones = await db.execute('SELECT id, name, slug FROM zones');
    const zoneMap = new Map(zones.rows.map(z => [z.slug, z.id]));
    console.log(`🌍 可用专区:`, zones.rows);

    let addedCount = 0;
    let updatedCount = 0;

    for (const student of students.rows) {
      // 如果没有方向，默认设置为造价学习
      if (!student.direction) {
        // 更新学生方向
        await db.execute(`
          UPDATE users SET direction = 'cost-estimation' WHERE id = ?
        `, [student.id]);
        updatedCount++;
        console.log(`✅ 学生 ${student.username} (${student.real_name}) 已设置方向为造价学习`);
        
        // 添加专区关联
        await db.execute(`
          INSERT OR IGNORE INTO user_zones (user_id, zone_id) VALUES (?, ?)
        `, [student.id, 1]); // 专区ID:1 是造价学习
        addedCount++;
        console.log(`✅ 学生 ${student.username} 已加入造价学习专区`);
      } else {
        // 已有方向，检查是否已加入专区
        const zoneId = zoneMap.get(student.direction);
        if (zoneId) {
          await db.execute(`
            INSERT OR IGNORE INTO user_zones (user_id, zone_id) VALUES (?, ?)
          `, [student.id, zoneId]);
          console.log(`✅ 学生 ${student.username} 已加入 ${student.direction} 专区`);
        }
      }
    }

    // 验证结果
    const result = await db.execute('SELECT COUNT(*) as count FROM user_zones');
    console.log(`\n🎉 完成！`);
    console.log(`📊 更新了 ${updatedCount} 名学生的方向`);
    console.log(`📊 为 ${addedCount} 名学生添加了专区关联`);
    console.log(`📊 user_zones 表现在有 ${result.rows[0].count} 条记录`);

    // 验证学生可查看的资料
    const checkStudent = await db.execute(`
      SELECT COUNT(*) as count FROM learning_materials lm
      WHERE lm.zone_id IN (SELECT zone_id FROM user_zones WHERE user_id = (SELECT id FROM users WHERE username = 'student1'))
    `);
    console.log(`📚 student1 现在可查看 ${checkStudent.rows[0].count} 条资料`);

  } catch (error) {
    console.error('❌ 操作失败:', error);
  }
}

addAllStudentsToZones();