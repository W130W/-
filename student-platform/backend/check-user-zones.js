const Database = require('libsql');

async function checkUserZones() {
  const db = new Database({ url: 'file:./data/example_db.sqlite' });

  try {
    console.log('=== 检查学生 WWX (ID: 10) 的专区订阅 ===');
    const userZones = await db.execute({
      sql: 'SELECT * FROM user_zones WHERE user_id = 10',
      args: []
    });
    console.log('学生 WWX 已加入的专区:', JSON.stringify(userZones.rows, null, 2));

    console.log('\n=== 检查所有专区 ===');
    const zones = await db.execute({
      sql: 'SELECT * FROM learning_zones',
      args: []
    });
    console.log('所有专区:', JSON.stringify(zones.rows, null, 2));

    console.log('\n=== 检查学习资料的专区关联 ===');
    const materials = await db.execute({
      sql: 'SELECT id, title, zone_id FROM learning_materials WHERE created_by = 11',
      args: []
    });
    console.log('蓝思追老师发布的资料:', JSON.stringify(materials.rows, null, 2));

  } catch (error) {
    console.error('查询失败:', error);
  } finally {
    process.exit(0);
  }
}

checkUserZones();