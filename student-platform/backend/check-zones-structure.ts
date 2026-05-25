import db from './src/database/db';

async function checkZonesStructure() {
  try {
    console.log('=== 检查 zones 表结构 ===\n');

    const schema = await db.execute('PRAGMA table_info(zones)');
    console.log('zones 表结构:');
    console.table(schema.rows);

    console.log('\n=== zones 表数据 ===');
    const zones = await db.execute('SELECT * FROM zones');
    console.table(zones.rows);

    console.log('\n=== departments 表数据 ===');
    const depts = await db.execute('SELECT * FROM departments');
    console.table(depts.rows);

    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkZonesStructure();
