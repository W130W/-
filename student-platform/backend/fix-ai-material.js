const libsql = require('@libsql/client');
const path = require('path');

async function fixAiMaterial() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 将蓝思追老师发布的资料移动到AI开发学习专区(zone_id=3)
    const result = await db.execute(`
      UPDATE learning_materials 
      SET zone_id = 3 
      WHERE created_by = 11
    `);
    
    console.log(`✅ 已将蓝思追老师发布的 ${result.rowsAffected} 条资料移动到AI开发学习专区`);

    // 验证结果
    const check = await db.execute(`
      SELECT lm.title, lm.zone_id, z.name as zone_name
      FROM learning_materials lm
      JOIN zones z ON lm.zone_id = z.id
      WHERE created_by = 11
    `);
    console.log('\n📊 更新后的资料:');
    check.rows.forEach(m => {
      console.log(`  - 标题: ${m.title}`);
      console.log(`  - 专区ID: ${m.zone_id}`);
      console.log(`  - 专区名称: ${m.zone_name}`);
    });

    // 验证WWX能看到的资料
    const wwxMaterials = await db.execute(`
      SELECT lm.title, z.name as zone_name
      FROM learning_materials lm
      JOIN zones z ON lm.zone_id = z.id
      WHERE lm.zone_id IN (SELECT zone_id FROM user_zones WHERE user_id = (SELECT id FROM users WHERE username = 'WWX'))
    `);
    console.log(`\n🎉 WWX现在能看到 ${wwxMaterials.rows.length} 条资料:`);
    wwxMaterials.rows.forEach(m => {
      console.log(`  - ${m.title} (${m.zone_name})`);
    });

  } catch (error) {
    console.error('❌ 操作失败:', error);
  }
}

fixAiMaterial();