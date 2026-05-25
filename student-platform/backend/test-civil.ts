import db from './src/database/db';

async function testCivilCollege() {
  try {
    const department_id = 7; // 土木工程学院

    console.log('=== 土木工程学院方向统计 ===\n');
    console.log(`院系ID: ${department_id}\n`);

    const zones = await db.execute('SELECT * FROM zones ORDER BY id ASC');
    const rows = zones.rows as any[];

    for (const z of rows) {
      console.log(`方向: ${z.name} (${z.slug})`);
      
      // 按院系统计（只统计active状态）
      const countSql = 'SELECT COUNT(*) as c FROM users WHERE direction = ? AND status = \'active\' AND department_id = ?';
      const countArgs: any[] = [z.slug, department_id];
      const cnt = await db.execute({ sql: countSql, args: countArgs });
      
      console.log(`  学生数: ${cnt.rows[0].c}`);
      
      // 显示具体学生
      const students = await db.execute(`
        SELECT id, username, real_name, direction, status
        FROM users
        WHERE direction = ? AND department_id = ?
      `, [z.slug, department_id]);
      
      if (students.rows.length > 0) {
        console.log('  学生列表:');
        console.table(students.rows);
      }
      console.log('');
    }

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

testCivilCollege();
