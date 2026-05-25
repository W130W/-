import db from './src/database/db';

async function checkAllStudents() {
  try {
    console.log('=== 检查所有学生 ===\n');

    const students = await db.execute(`
      SELECT id, username, real_name, direction, status, department_id, school_id
      FROM users
      WHERE role = 'student'
      ORDER BY id
    `);

    console.log('所有学生（按ID排序）:');
    console.table(students.rows);

    // 检查土木工程学院的学生
    const civilStudents = await db.execute(`
      SELECT id, username, real_name, direction, status
      FROM users
      WHERE role = 'student' AND department_id = 5
    `);

    console.log('\n土木工程学院（department_id=5）的学生:');
    console.table(civilStudents.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkAllStudents();
