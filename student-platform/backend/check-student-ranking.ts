import db from './src/database/db';

async function checkStudentRanking() {
  try {
    console.log('=== 检查系主任 xzr 所在院系的学生 ===\n');

    const departmentId = 2; // xzr 属于 department_id=2

    // 获取该院系所有学生
    const students = await db.execute(`
      SELECT id, username, real_name, student_id, direction, role
      FROM users
      WHERE role = 'student' AND department_id = ?
      ORDER BY id ASC
    `, [departmentId]);

    console.log('该院系学生列表:');
    console.table(students.rows);

    // 检查成绩表
    const scores = await db.execute(`
      SELECT student_id, score, course_name
      FROM exam_scores
      ORDER BY student_id, score DESC
    `);

    console.log('\n成绩记录:');
    console.table(scores.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkStudentRanking();
