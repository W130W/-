const libsql = require('@libsql/client');
const path = require('path');

async function checkAiMaterials() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 1. 检查AI开发学习专区的资料
    console.log('=== 1. AI开发学习专区的资料 ===');
    const aiMaterials = await db.execute(`
      SELECT lm.*, u.real_name as teacher_name
      FROM learning_materials lm
      JOIN zones z ON lm.zone_id = z.id
      JOIN users u ON lm.created_by = u.id
      WHERE z.slug = 'ai-development'
    `);
    console.log(`AI开发学习专区共有 ${aiMaterials.rows.length} 条资料:`);
    aiMaterials.rows.forEach(m => {
      console.log(`  - 标题: ${m.title}, 类型: ${m.type}, 发布老师: ${m.teacher_name}`);
    });

    // 2. 检查WWX的信息
    console.log('\n=== 2. WWX学生信息 ===');
    const wwx = await db.execute(`
      SELECT u.id, u.username, u.real_name, u.direction 
      FROM users u 
      WHERE u.username = 'WWX'
    `);
    console.log('WWX:', wwx.rows[0]);

    // 3. 检查WWX的专区关联
    console.log('\n=== 3. WWX的专区关联 ===');
    const wwxZones = await db.execute(`
      SELECT uz.user_id, uz.zone_id, z.name as zone_name, z.slug
      FROM user_zones uz 
      JOIN zones z ON uz.zone_id = z.id 
      WHERE uz.user_id = (SELECT id FROM users WHERE username = 'WWX')
    `);
    console.log('WWX加入的专区:', wwxZones.rows);

    // 4. 检查蓝思追老师的信息
    console.log('\n=== 4. 蓝思追老师信息 ===');
    const teacher = await db.execute(`
      SELECT * FROM users WHERE real_name LIKE '%蓝思追%' OR username LIKE '%LS%'
    `);
    console.log('找到的老师:', teacher.rows);

    // 5. 检查蓝思追老师发布的资料
    console.log('\n=== 5. 蓝思追老师发布的资料 ===');
    if (teacher.rows.length > 0) {
      const teacherId = teacher.rows[0].id;
      const teacherMaterials = await db.execute(`
        SELECT lm.*, z.name as zone_name
        FROM learning_materials lm
        JOIN zones z ON lm.zone_id = z.id
        WHERE lm.created_by = ?
      `, [teacherId]);
      console.log(`蓝思追老师发布了 ${teacherMaterials.rows.length} 条资料:`);
      teacherMaterials.rows.forEach(m => {
        console.log(`  - 标题: ${m.title}, 专区: ${m.zone_name}`);
      });
    }

    // 6. WWX实际能看到的资料
    console.log('\n=== 6. WWX实际能看到的资料 ===');
    const wwxMaterials = await db.execute(`
      SELECT lm.*, z.name as zone_name
      FROM learning_materials lm
      JOIN zones z ON lm.zone_id = z.id
      WHERE lm.zone_id IN (SELECT zone_id FROM user_zones WHERE user_id = (SELECT id FROM users WHERE username = 'WWX'))
    `);
    console.log(`WWX实际能看到 ${wwxMaterials.rows.length} 条资料:`);
    wwxMaterials.rows.forEach(m => {
      console.log(`  - ${m.title} (${m.zone_name})`);
    });

  } catch (error) {
    console.error('❌ 查询失败:', error);
  }
}

checkAiMaterials();