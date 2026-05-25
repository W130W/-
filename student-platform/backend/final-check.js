const libsql = require('@libsql/client');
const path = require('path');

async function finalCheck() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 1. 获取WWX的用户ID
    console.log('=== 1. WWX用户信息 ===');
    const wwx = await db.execute(`SELECT id FROM users WHERE username = 'WWX'`);
    const wwxId = wwx.rows[0]?.id;
    console.log(`WWX用户ID: ${wwxId}`);

    // 2. WWX已加入的专区
    console.log('\n=== 2. WWX已加入的专区 ===');
    const wwxZones = await db.execute(`
      SELECT zone_id FROM user_zones WHERE user_id = ?
    `, [wwxId]);
    console.log(`WWX已加入的专区ID: ${JSON.stringify(wwxZones.rows.map(z => z.zone_id))}`);

    // 3. AI开发学习专区的资料
    console.log('\n=== 3. AI开发学习专区(zone_id=3)的资料 ===');
    const aiMaterials = await db.execute(`
      SELECT * FROM learning_materials WHERE zone_id = 3
    `);
    console.log(`AI开发学习专区共有 ${aiMaterials.rows.length} 条资料:`);
    aiMaterials.rows.forEach(m => {
      console.log(`  - ID: ${m.id}, 标题: ${m.title}, 创建者ID: ${m.created_by}`);
    });

    // 4. 模拟学生端查询
    console.log('\n=== 4. 模拟学生端查询(getMyMaterials) ===');
    const zoneIds = wwxZones.rows.map(z => z.zone_id);
    if (zoneIds.length > 0) {
      const zonePlaceholders = zoneIds.map(() => '?').join(',');
      const studentMaterials = await db.execute(`
        SELECT lm.*, u.real_name as teacher_name, u.role as creator_role, 
               COALESCE(lp.duration_seconds,0) as my_duration, 
               COALESCE(lp.is_completed,0) as is_completed 
        FROM learning_materials lm 
        JOIN users u ON lm.created_by = u.id 
        LEFT JOIN learning_progress lp ON lm.id = lp.material_id AND lp.student_id = ? 
        WHERE lm.zone_id IN (${zonePlaceholders}) 
        ORDER BY lm.created_at DESC
      `, [wwxId, ...zoneIds]);
      console.log(`学生端查询结果: ${studentMaterials.rows.length} 条资料`);
      studentMaterials.rows.forEach(m => {
        console.log(`  - 标题: ${m.title}, 专区ID: ${m.zone_id}, 老师: ${m.teacher_name}`);
      });
    }

  } catch (error) {
    console.error('❌ 查询失败:', error);
  }
}

finalCheck();