import db from './src/database/db';

async function checkStudentStatus() {
  try {
    console.log('=== 检查学生status ===\n');

    const students = await db.execute(`
      SELECT id, username, real_name, direction, status, department_id
      FROM users
      WHERE role = 'student'
    `);

    console.log('所有学生:');
    console.table(students.rows);

    // 检查每个方向的学生（按status过滤）
    for (const dir of ['cost-estimation', 'bim', 'ai-development']) {
      console.log(`\n方向: ${dir}`);
      
      const activeStudents = await db.execute(`
        SELECT id, username, real_name, direction, status
        FROM users
        WHERE direction = ? AND status = 'active'
      `, [dir]);
      
      console.log('active学生:');
      console.table(activeStudents.rows);
    }

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkStudentStatus();
