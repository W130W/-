import db from './src/database/db';

async function checkDirections() {
  try {
    console.log('=== 检查数据库中的学生方向数据 ===\n');

    // 检查所有学生
    const students = await db.execute(`
      SELECT id, username, real_name, role, department_id, direction
      FROM users
      WHERE role = 'student'
    `);

    console.log('所有学生:');
    console.table(students.rows);

    // 检查院系
    const departments = await db.execute(`
      SELECT id, name
      FROM departments
    `);

    console.log('\n所有院系:');
    console.table(departments.rows);

    // 检查方向统计
    const directions = await db.execute(`
      SELECT DISTINCT direction, COUNT(*) as count
      FROM users
      WHERE role = 'student' AND direction IS NOT NULL AND direction != ''
      GROUP BY direction
    `);

    console.log('\n方向分布:');
    console.table(directions.rows);

    // 检查成绩记录
    const scores = await db.execute(`
      SELECT COUNT(*) as count
      FROM exam_scores
    `);

    console.log('\n成绩记录总数:', scores.rows[0].count);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkDirections();
