import db from './src/database/db';

async function checkZones() {
  try {
    console.log('=== 检查 zones 表 ===\n');

    const zones = await db.execute('SELECT * FROM zones');
    console.log('zones 表数据:');
    console.table(zones.rows);

    // 检查系主任 xzr 的信息
    const deptHead = await db.execute(`
      SELECT u.*, d.name as dept_name, s.name as school_name
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN schools s ON d.school_id = s.id
      WHERE u.username = '222'
    `);
    console.log('\n系主任 xzr 信息:');
    console.table(deptHead.rows);

    // 检查 department_id=2 的院系有哪些学生及其方向
    const students = await db.execute(`
      SELECT id, username, real_name, direction, role
      FROM users
      WHERE department_id = 2 AND role = 'student'
    `);
    console.log('\n信息科学技术学院(did=2)的学生:');
    console.table(students.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkZones();
