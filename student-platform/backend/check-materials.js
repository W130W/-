const libsql = require('@libsql/client');
const path = require('path');

async function checkMaterials() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 1. 检查所有学习资料
    console.log('=== 1. 所有学习资料 ===');
    const materials = await db.execute('SELECT * FROM learning_materials');
    console.log(`共 ${materials.rows.length} 条资料:`);
    materials.rows.forEach(m => {
      console.log(`  - ID: ${m.id}, 标题: ${m.title}, 专区ID: ${m.zone_id}, 创建者: ${m.created_by}`);
    });

    // 2. 检查学习专区
    console.log('\n=== 2. 学习专区 ===');
    const zones = await db.execute('SELECT * FROM zones');
    zones.rows.forEach(z => {
      console.log(`  - ID: ${z.id}, 名称: ${z.name}, 标识: ${z.slug}`);
    });

    // 3. 检查学生用户及其方向
    console.log('\n=== 3. 学生用户 ===');
    const students = await db.execute(`
      SELECT u.id, u.username, u.real_name, u.direction 
      FROM users u 
      WHERE u.role = 'student'
    `);
    students.rows.forEach(s => {
      console.log(`  - ID: ${s.id}, 用户名: ${s.username}, 姓名: ${s.real_name}, 方向: ${s.direction || '未设置'}`);
    });

    // 4. 检查用户专区关联
    console.log('\n=== 4. 用户专区关联 ===');
    const userZones = await db.execute(`
      SELECT uz.user_id, uz.zone_id, z.name as zone_name, u.username 
      FROM user_zones uz 
      JOIN zones z ON uz.zone_id = z.id 
      JOIN users u ON uz.user_id = u.id
    `);
    console.log(`共 ${userZones.rows.length} 条关联:`);
    userZones.rows.forEach(uz => {
      console.log(`  - 用户 ${uz.username} (ID:${uz.user_id}) -> 专区 ${uz.zone_name} (ID:${uz.zone_id})`);
    });

    // 5. 模拟学生查询学习资料
    console.log('\n=== 5. 学生可查看的资料 ===');
    for (const student of students.rows) {
      if (student.direction) {
        const result = await db.execute(`
          SELECT lm.id, lm.title, z.name as zone_name
          FROM learning_materials lm
          JOIN zones z ON lm.zone_id = z.id
          WHERE lm.zone_id IN (SELECT zone_id FROM user_zones WHERE user_id = ?)
        `, [student.id]);
        console.log(`  学生 ${student.username} 可查看 ${result.rows.length} 条资料:`);
        result.rows.forEach(r => {
          console.log(`    - ${r.title} (${r.zone_name})`);
        });
      }
    }

  } catch (error) {
    console.error('❌ 查询失败:', error);
  }
}

checkMaterials();