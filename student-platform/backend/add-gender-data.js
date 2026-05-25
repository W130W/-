const { createClient } = require('@libsql/client');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'student_platform.db');
const db = createClient({ url: `file:${dbPath}` });

async function addGenderData() {
  console.log('开始添加性别数据...');
  
  const students = await db.execute({
    sql: "SELECT id, username FROM users WHERE role = 'student' AND status = 'active'",
    args: []
  });
  
  console.log(`找到 ${students.rows.length} 名学生`);
  
  let maleCount = 0;
  let femaleCount = 0;
  let otherCount = 0;
  
  for (const student of students.rows) {
    const id = student.id;
    const genderIndex = id % 5;
    let gender;
    if (genderIndex < 2) {
      gender = 'male';
      maleCount++;
    } else if (genderIndex < 4) {
      gender = 'female';
      femaleCount++;
    } else {
      gender = 'other';
      otherCount++;
    }
    
    await db.execute({
      sql: 'UPDATE users SET gender = ? WHERE id = ?',
      args: [gender, id]
    });
  }
  
  console.log(`已更新性别数据：男生 ${maleCount} 人，女生 ${femaleCount} 人，其他 ${otherCount} 人`);
  console.log('完成！');
}

addGenderData().catch(console.error);
