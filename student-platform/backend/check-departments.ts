import db from './src/database/db';

async function checkDepartments() {
  try {
    console.log('=== 检查所有院系 ===\n');

    const departments = await db.execute(`
      SELECT id, name, school_id
      FROM departments
      ORDER BY id
    `);

    console.log('所有院系:');
    console.table(departments.rows);

    // 检查每个院系的学生
    for (const dept of departments.rows) {
      const d = dept as any;
      console.log(`\n院系: ${d.name} (ID: ${d.id})`);
      
      const students = await db.execute(`
        SELECT id, username, real_name, direction, status
        FROM users
        WHERE role = 'student' AND department_id = ?
      `, [d.id]);
      
      console.log(`  学生数: ${students.rows.length}`);
      if (students.rows.length > 0) {
        console.table(students.rows);
      }
    }

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkDepartments();
