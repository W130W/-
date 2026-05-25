import db from './src/database/db';

async function checkDeptHead() {
  try {
    console.log('=== 检查系主任信息 ===\n');

    const deptHeads = await db.execute(`
      SELECT id, username, real_name, role, department_id
      FROM users
      WHERE role = 'department_head'
    `);

    console.log('所有系主任:');
    console.table(deptHeads.rows);

    if (deptHeads.rows.length > 0) {
      const deptHead = deptHeads.rows[0] as any;
      console.log('\n系主任院系ID:', deptHead.department_id);

      // 检查该院系的学生
      const students = await db.execute(`
        SELECT id, username, real_name, direction
        FROM users
        WHERE role = 'student' AND department_id = ?
      `, [deptHead.department_id]);

      console.log('\n该院系的学生:');
      console.table(students.rows);

      // 检查方向
      const directions = await db.execute(`
        SELECT DISTINCT direction
        FROM users
        WHERE role = 'student' AND department_id = ? AND direction IS NOT NULL AND direction != ''
      `, [deptHead.department_id]);

      console.log('\n该院系的方向:', directions.rows.map((r: any) => r.direction));
    }

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkDeptHead();
