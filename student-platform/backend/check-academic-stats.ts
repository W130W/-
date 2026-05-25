import db from './src/database/db';

async function checkAcademicStats() {
  try {
    console.log('=== 检查系主任 xzr 的学业统计 ===\n');

    const departmentId = 2; // xzr 属于 department_id=2

    // 获取所有方向列表（基于学生）
    const directions = await db.execute(`
      SELECT DISTINCT u.direction
      FROM users u
      WHERE u.role = 'student' AND u.department_id = ? AND u.direction IS NOT NULL AND u.direction != ''
    `, [departmentId]);

    console.log('该院系有学生的方向:');
    console.table(directions.rows);

    // 获取该院系 zones 表定义的方向（需要从 departments 表关联）
    const zonesWithDept = await db.execute(`
      SELECT z.*, d.name as dept_name
      FROM zones z
      CROSS JOIN departments d
      WHERE d.id = ?
    `, [departmentId]);

    console.log('\n该院系在 zones 中定义的方向:');
    console.table(zonesWithDept.rows);

    // 检查 departments 表是否有 direction_ids 字段
    const deptInfo = await db.execute('PRAGMA table_info(departments)');
    console.log('\ndepartments 表结构:');
    console.table(deptInfo.rows);

    // 检查是否有 direction_zones 关联表
    const allTables = await db.execute("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('\n所有表:');
    console.table(allTables.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkAcademicStats();
