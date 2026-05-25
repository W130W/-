const libsql = require('@libsql/client');
const path = require('path');

async function checkMaterialContent() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 获取蓝思追老师发布的资料
    const materials = await db.execute(`
      SELECT id, title, type, content, zone_id 
      FROM learning_materials 
      WHERE created_by = 11
    `);
    
    console.log('📊 蓝思追老师发布的资料:');
    materials.rows.forEach(m => {
      console.log(`  - ID: ${m.id}`);
      console.log(`  - 标题: ${m.title}`);
      console.log(`  - 类型: ${m.type}`);
      console.log(`  - 内容: ${m.content}`);
      console.log(`  - 专区ID: ${m.zone_id}`);
    });

    // 检查学生 WWX (ID: 10) 的专区订阅
    const userZones = await db.execute(`
      SELECT zone_id 
      FROM user_zones 
      WHERE user_id = 10
    `);

    console.log('\n👤 学生 WWX (ID: 10) 已加入的专区:');
    if (userZones.rows.length === 0) {
      console.log('  - 未加入任何专区');
    } else {
      userZones.rows.forEach(z => {
        console.log(`  - 专区ID: ${z.zone_id}`);
      });
    }

  } catch (error) {
    console.error('❌ 查询失败:', error);
  }
}

checkMaterialContent();