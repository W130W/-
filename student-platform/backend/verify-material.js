const libsql = require('@libsql/client');
const path = require('path');

async function verifyMaterial() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 检查蓝思追老师发布的资料
    const materials = await db.execute(`
      SELECT lm.title, lm.zone_id, z.name as zone_name, z.slug
      FROM learning_materials lm
      JOIN zones z ON lm.zone_id = z.id
      WHERE created_by = 11
    `);
    
    console.log('📊 蓝思追老师发布的资料:');
    materials.rows.forEach(m => {
      console.log(`  - 标题: ${m.title}`);
      console.log(`  - 专区ID: ${m.zone_id}`);
      console.log(`  - 专区名称: ${m.zone_name}`);
      console.log(`  - 专区标识: ${m.slug}`);
    });

    // 检查所有专区
    const zones = await db.execute('SELECT id, name, slug FROM zones');
    console.log('\n🌍 所有专区:');
    zones.rows.forEach(z => {
      console.log(`  - ID: ${z.id}, 名称: ${z.name}, 标识: ${z.slug}`);
    });

  } catch (error) {
    console.error('❌ 查询失败:', error);
  }
}

verifyMaterial();