const libsql = require('@libsql/client');
const path = require('path');

async function checkDb() {
  try {
    const dbPath = path.join(__dirname, 'data', 'student_platform.db');
    const db = libsql.createClient({
      url: `file:${dbPath}`
    });

    // 检查学习资料
    const materials = await db.execute('SELECT * FROM learning_materials LIMIT 5');
    console.log('=== 学习资料 ===');
    console.log(materials.rows);
    console.log('数量:', materials.rows.length);

    // 检查学习专区
    const zones = await db.execute('SELECT * FROM zones');
    console.log('\n=== 学习专区 ===');
    console.log(zones.rows);

    // 检查用户专区关联
    const userZones = await db.execute('SELECT * FROM user_zones LIMIT 10');
    console.log('\n=== 用户专区关联 ===');
    console.log(userZones.rows);
    console.log('数量:', userZones.rows.length);

    // 检查学生用户
    const students = await db.execute("SELECT id, username, real_name, direction FROM users WHERE role = 'student' LIMIT 5");
    console.log('\n=== 学生用户 ===');
    console.log(students.rows);

  } catch (error) {
    console.error('数据库查询错误:', error);
  }
}

checkDb();