const db = require('./dist/database/db').default;

async function addColumn() {
  try {
    const result = await db.execute({ sql: "PRAGMA table_info(anonymous_complaints)", args: [] });
    const columns = result.rows.map(r => r.name);
    console.log('现有列:', columns);
    
    if (!columns.includes('user_id')) {
      await db.execute({ sql: "ALTER TABLE anonymous_complaints ADD COLUMN user_id INTEGER", args: [] });
      console.log('✓ 成功添加 user_id 列');
    } else {
      console.log('✓ user_id 列已存在');
    }
  } catch (e) {
    console.error('错误:', e.message);
  }
}

addColumn();
