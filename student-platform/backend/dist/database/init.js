"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabase = initDatabase;
const db_1 = __importDefault(require("./db"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function initDatabase() {
    // 建表（逐条执行，libsql 不支持多语句批量）
    const tables = [
        // ===== 学校表 =====
        `CREATE TABLE IF NOT EXISTS schools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT UNIQUE,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )`,
        // ===== 院系/部门表 =====
        `CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
      UNIQUE(school_id, name)
    )`,
        `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      real_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      status TEXT NOT NULL DEFAULT 'active',
      avatar TEXT,
      school_id INTEGER,
      department_id INTEGER,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (school_id) REFERENCES schools(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )`,
        `CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      invite_code TEXT UNIQUE,
      school_id INTEGER,
      department_id INTEGER,
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (school_id) REFERENCES schools(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )`,
        `CREATE TABLE IF NOT EXISTS class_teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      teacher_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(class_id, teacher_id)
    )`,
        `CREATE TABLE IF NOT EXISTS class_students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      joined_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(class_id, student_id)
    )`,
        `CREATE TABLE IF NOT EXISTS checkin_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      class_id INTEGER NOT NULL,
      created_by INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )`,
        `CREATE TABLE IF NOT EXISTS checkin_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      checkin_time TEXT DEFAULT (datetime('now','localtime')),
      note TEXT
    )`,
        `CREATE TABLE IF NOT EXISTS zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      department_id INTEGER,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
      UNIQUE(department_id, name)
    )`,
        `CREATE TABLE IF NOT EXISTS learning_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      zone_id INTEGER NOT NULL,
      school_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      file_path TEXT,
      required_duration INTEGER NOT NULL DEFAULT 0,
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime'))
    )`,
        `CREATE TABLE IF NOT EXISTS learning_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      material_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      is_completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(material_id, student_id)
    )`,
        `CREATE TABLE IF NOT EXISTS student_zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      zone_id INTEGER NOT NULL,
      joined_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(student_id, zone_id)
    )`,
        `CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      zone_id INTEGER,
      class_id INTEGER,
      created_by INTEGER NOT NULL,
      deadline TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )`,
        `CREATE TABLE IF NOT EXISTS assignment_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      content TEXT,
      link_url TEXT,
      file_path TEXT,
      score INTEGER,
      feedback TEXT,
      is_late INTEGER NOT NULL DEFAULT 0,
      submitted_at TEXT DEFAULT (datetime('now','localtime')),
      reviewed_at TEXT,
      reviewed_by INTEGER,
      UNIQUE(assignment_id, student_id)
    )`,
        `CREATE TABLE IF NOT EXISTS assignment_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id INTEGER NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'short_answer',
      title TEXT NOT NULL,
      options TEXT,
      correct_answer TEXT,
      score REAL NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE
    )`,
        `CREATE TABLE IF NOT EXISTS assignment_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      answer TEXT,
      is_correct INTEGER,
      score REAL,
      submitted_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(assignment_id, question_id, student_id),
      FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES assignment_questions(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
        `CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'system',
      is_read INTEGER NOT NULL DEFAULT 0,
      related_id INTEGER,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )`,
        // ===== 系级公告通知表 =====
        `CREATE TABLE IF NOT EXISTS dept_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'teaching' CHECK(type IN ('teaching','activity','regulation')),
      target_audience TEXT NOT NULL DEFAULT 'all' CHECK(target_audience IN ('all','students','teachers')),
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','draft')),
      views INTEGER NOT NULL DEFAULT 0,
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`,
        // ===== 测验/考试模块 =====
        `CREATE TABLE IF NOT EXISTS exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      class_id INTEGER,
      zone_id INTEGER,
      created_by INTEGER NOT NULL,
      exam_date TEXT NOT NULL,
      total_score INTEGER NOT NULL DEFAULT 100,
      weight REAL NOT NULL DEFAULT 0.2,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`,
        `CREATE TABLE IF NOT EXISTS exam_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      answer TEXT,
      answer_file TEXT,
      submitted_at TEXT,
      score REAL,
      feedback TEXT,
      graded_by INTEGER,
      graded_at TEXT,
      is_locked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(exam_id, student_id),
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
        `CREATE TABLE IF NOT EXISTS exam_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'short_answer',
      title TEXT NOT NULL,
      options TEXT,
      correct_answer TEXT,
      score REAL NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
    )`,
        `CREATE TABLE IF NOT EXISTS exam_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      answer TEXT,
      answer_file TEXT,
      is_correct INTEGER,
      score REAL,
      submitted_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(exam_id, question_id, student_id),
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES exam_questions(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
        // ===== 随机点名模块 =====
        `CREATE TABLE IF NOT EXISTS roll_calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      created_by INTEGER NOT NULL,
      warning_threshold INTEGER NOT NULL DEFAULT 3,
      called_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`,
        `CREATE TABLE IF NOT EXISTS roll_call_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roll_call_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'absent' CHECK(status IN ('present','absent','late')),
      note TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(roll_call_id, student_id),
      FOREIGN KEY (roll_call_id) REFERENCES roll_calls(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
        // ===== 请假模块 =====
        `CREATE TABLE IF NOT EXISTS leave_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      applicant_id INTEGER NOT NULL,
      applicant_type TEXT NOT NULL DEFAULT 'student' CHECK(applicant_type IN ('student','teacher')),
      class_id INTEGER,
      reason TEXT NOT NULL,
      leave_type TEXT NOT NULL DEFAULT 'sick' CHECK(leave_type IN ('sick','personal','other')),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','cancelled')),
      approver_id INTEGER,
      approver_note TEXT,
      approver_at TEXT,
      return_at TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (applicant_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
        // ===== 群聊模块 =====
        `CREATE TABLE IF NOT EXISTS chat_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      invite_code TEXT UNIQUE,
      created_by INTEGER NOT NULL,
      avatar_color TEXT DEFAULT '#6366f1',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`,
        `CREATE TABLE IF NOT EXISTS chat_group_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('owner','admin','member')),
      joined_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
        `CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      msg_type TEXT NOT NULL DEFAULT 'text' CHECK(msg_type IN ('text','image','file')),
      file_url TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
        // ===== 学业预警模块 =====
        `CREATE TABLE IF NOT EXISTS academic_warnings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      risk_score REAL NOT NULL DEFAULT 0,
      attendance_rate REAL NOT NULL DEFAULT 1,
      submission_rate REAL NOT NULL DEFAULT 1,
      avg_score REAL,
      level TEXT NOT NULL DEFAULT 'normal' CHECK(level IN ('normal','low','medium','high')),
      detail TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
    )`,
        // ===== 学生异动表 =====
        `CREATE TABLE IF NOT EXISTS student_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      change_type TEXT NOT NULL CHECK(change_type IN ('transfer','suspension','resume','withdraw','major_change')),
      reason TEXT NOT NULL,
      target_department_id INTEGER,
      target_school_id INTEGER,
      department_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      approved_by INTEGER,
      approved_at TEXT,
      comment TEXT,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (target_department_id) REFERENCES departments(id),
      FOREIGN KEY (target_school_id) REFERENCES schools(id),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (approved_by) REFERENCES users(id)
    )`,
        // ===== 学生奖惩表 =====
        `CREATE TABLE IF NOT EXISTS student_awards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      award_type TEXT NOT NULL CHECK(award_type IN ('reward','punishment')),
      title TEXT NOT NULL,
      description TEXT,
      points INTEGER DEFAULT 0,
      department_id INTEGER NOT NULL,
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )`,
        // ===== 授课安排表 =====
        `CREATE TABLE IF NOT EXISTS teaching_arrangements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL,
      direction TEXT NOT NULL,
      course_name TEXT NOT NULL,
      class_id INTEGER NOT NULL,
      classroom TEXT,
      period INTEGER NOT NULL DEFAULT 2,
      schedule TEXT,
      department_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
    )`,
        // ===== 成绩修正申请表 =====
        `CREATE TABLE IF NOT EXISTS score_corrections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_score_id INTEGER NOT NULL,
      exam_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      original_score REAL NOT NULL,
      requested_score REAL NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      approved_by INTEGER,
      approved_at TEXT,
      comment TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (exam_score_id) REFERENCES exam_scores(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
    )`,
        // ===== 匿名意见箱模块 =====
        `CREATE TABLE IF NOT EXISTS anonymous_complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('dormitory','teaching','canteen','discipline','management','other')),
      school_id INTEGER,
      ip_address TEXT,
      user_id INTEGER,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','replied','archived','resolved')),
      reply_content TEXT,
      reply_type TEXT CHECK(reply_type IN ('public','private')),
      reply_by INTEGER,
      replied_at TEXT,
      is_top INTEGER NOT NULL DEFAULT 0,
      is_resolved INTEGER NOT NULL DEFAULT 0,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (school_id) REFERENCES schools(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (reply_by) REFERENCES users(id)
    )`,
    ];
    for (const sql of tables) {
        await db_1.default.execute(sql);
    }
    // 迁移：给已有 classes 表补 invite_code 字段
    try {
        await db_1.default.execute('ALTER TABLE classes ADD COLUMN invite_code TEXT UNIQUE');
        console.log('✅ classes 表已添加 invite_code 字段');
    }
    catch { /* 字段已存在，忽略 */ }
    // 迁移：给 users 表补 school_id 和 department_id 字段
    try {
        await db_1.default.execute('ALTER TABLE users ADD COLUMN school_id INTEGER');
    }
    catch { }
    try {
        await db_1.default.execute('ALTER TABLE users ADD COLUMN department_id INTEGER');
    }
    catch { }
    // 迁移：给 users 表补 phone 和 direction 字段
    try {
        await db_1.default.execute('ALTER TABLE users ADD COLUMN phone TEXT');
    }
    catch { }
    try {
        await db_1.default.execute('ALTER TABLE users ADD COLUMN direction TEXT');
    }
    catch { }
    // 迁移：给 users 表补性别字段
    try {
        await db_1.default.execute("ALTER TABLE users ADD COLUMN gender TEXT CHECK(gender IN ('male', 'female', 'other'))");
    }
    catch { }
    // 迁移：给 classes 表补 school_id 和 department_id 字段
    try {
        await db_1.default.execute('ALTER TABLE classes ADD COLUMN school_id INTEGER');
    }
    catch { }
    try {
        await db_1.default.execute('ALTER TABLE classes ADD COLUMN department_id INTEGER');
    }
    catch { }
    // 迁移：给 learning_materials 表补 school_id 字段
    try {
        await db_1.default.execute('ALTER TABLE learning_materials ADD COLUMN school_id INTEGER');
    }
    catch { }
    // 迁移：给 zones 表补 department_id 字段
    try {
        await db_1.default.execute('ALTER TABLE zones ADD COLUMN department_id INTEGER');
    }
    catch { }
    // 迁移：移除 zones 表的 name 全局唯一约束，改为 (department_id, name) 唯一约束
    try {
        const cols = (await db_1.default.execute("PRAGMA table_info(zones)")).rows;
        const hasDeptId = cols.some((c) => c.name === 'department_id');
        // 检查是否已经有正确的唯一约束（通过检查是否存在旧的 name 唯一索引）
        const indexes = (await db_1.default.execute("PRAGMA index_list(zones)")).rows;
        const hasOldUniqueIndex = indexes.some((idx) => idx.name === 'zones_name' || (idx.unique && !idx.name.includes('department')));
        if (hasDeptId && hasOldUniqueIndex) {
            // 创建新表，使用 (department_id, name) 唯一约束
            await db_1.default.execute(`
        CREATE TABLE IF NOT EXISTS zones_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          description TEXT,
          department_id INTEGER,
          created_at TEXT DEFAULT (datetime('now','localtime')),
          FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
          UNIQUE(department_id, name)
        )
      `);
            // 迁移数据
            await db_1.default.execute('INSERT INTO zones_new SELECT id, name, slug, description, department_id, created_at FROM zones');
            // 删除旧表
            await db_1.default.execute('DROP TABLE zones');
            // 重命名新表
            await db_1.default.execute('ALTER TABLE zones_new RENAME TO zones');
            console.log('[迁移] zones 表已修改为按院系唯一的名称约束');
        }
    }
    catch (e) {
        console.log('[迁移] zones 表约束迁移跳过:', e.message);
    }
    // 迁移：给 exam_scores 表补作答字段
    for (const col of ['answer TEXT', 'answer_file TEXT', 'submitted_at TEXT', 'is_locked INTEGER NOT NULL DEFAULT 0']) {
        try {
            await db_1.default.execute(`ALTER TABLE exam_scores ADD COLUMN ${col}`);
        }
        catch { /* 已存在 */ }
    }
    // 迁移：给 assignment_submissions 表补打回字段
    try {
        await db_1.default.execute('ALTER TABLE assignment_submissions ADD COLUMN is_rejected INTEGER NOT NULL DEFAULT 0');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE assignment_submissions ADD COLUMN reject_reason TEXT');
    }
    catch { /* 已存在 */ }
    // 迁移：给 assignments 表补开始时间字段
    try {
        await db_1.default.execute('ALTER TABLE assignments ADD COLUMN start_time TEXT');
    }
    catch { /* 已存在 */ }
    // 迁移：给 assignments 表的 description 字段允许 NULL
    try {
        const cols = (await db_1.default.execute("PRAGMA table_info(assignments)")).rows;
        const descCol = cols.find((c) => c.name === 'description');
        if (descCol && descCol.notnull === 1) {
            await db_1.default.execute('CREATE TABLE IF NOT EXISTS assignments_new (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT, zone_id INTEGER, class_id INTEGER, created_by INTEGER NOT NULL, deadline TEXT NOT NULL, status TEXT NOT NULL DEFAULT \'active\', created_at TEXT DEFAULT (datetime(\'now\',\'localtime\')), start_time TEXT, attachments TEXT)');
            await db_1.default.execute('INSERT INTO assignments_new SELECT * FROM assignments');
            await db_1.default.execute('DROP TABLE assignments');
            await db_1.default.execute('ALTER TABLE assignments_new RENAME TO assignments');
            console.log('[迁移] assignments.description 已改为允许 NULL');
        }
    }
    catch (e) {
        console.log('[迁移] assignments.description 迁移跳过:', e.message);
    }
    // 迁移：给 exams 表补开始/结束时间字段
    try {
        await db_1.default.execute('ALTER TABLE exams ADD COLUMN start_time TEXT');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE exams ADD COLUMN end_time TEXT');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE exams ADD COLUMN attachments TEXT');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE assignments ADD COLUMN attachments TEXT');
    }
    catch { /* 已存在 */ }
    // 迁移：给 academic_warnings 表加唯一约束（用于 UPSERT）
    try {
        await db_1.default.execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_warnings_student_class ON academic_warnings(student_id, class_id)');
    }
    catch { /* 已存在 */ }
    // 迁移：给 anonymous_complaints 表补缺失字段
    try {
        await db_1.default.execute('ALTER TABLE anonymous_complaints ADD COLUMN reply_by INTEGER');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE anonymous_complaints ADD COLUMN reply_content TEXT');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE anonymous_complaints ADD COLUMN reply_type TEXT');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE anonymous_complaints ADD COLUMN replied_at TEXT');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE anonymous_complaints ADD COLUMN is_top INTEGER NOT NULL DEFAULT 0');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE anonymous_complaints ADD COLUMN is_resolved INTEGER NOT NULL DEFAULT 0');
    }
    catch { /* 已存在 */ }
    try {
        await db_1.default.execute('ALTER TABLE anonymous_complaints ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0');
    }
    catch { /* 已存在 */ }
    // ===== 周报模块 =====
    try {
        await db_1.default.execute(`CREATE TABLE IF NOT EXISTS weekly_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      week_start TEXT NOT NULL,
      week_end TEXT NOT NULL,
      content_learned TEXT NOT NULL,
      content_problems TEXT,
      content_plan TEXT,
      ai_review TEXT,
      ai_score INTEGER,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewed')),
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    }
    catch { /* 已存在 */ }
    // ===== 每日打卡模块 =====
    try {
        await db_1.default.execute(`CREATE TABLE IF NOT EXISTS daily_checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      period TEXT NOT NULL CHECK(period IN ('morning','afternoon')),
      checkin_time TEXT DEFAULT (datetime('now','localtime')),
      note TEXT,
      is_late INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(student_id, date, period),
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
        await db_1.default.execute(`CREATE TABLE IF NOT EXISTS checkin_leaves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      period TEXT NOT NULL CHECK(period IN ('morning','afternoon','allday')),
      reason TEXT,
      approved_by INTEGER,
      status TEXT NOT NULL DEFAULT 'approved' CHECK(status IN ('pending','approved','rejected')),
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (approved_by) REFERENCES users(id)
    )`);
        await db_1.default.execute(`CREATE TABLE IF NOT EXISTS absence_warning_solved (
      student_id INTEGER PRIMARY KEY NOT NULL,
      solved_by INTEGER NOT NULL,
      solved_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (solved_by) REFERENCES users(id)
    )`);
    }
    catch { /* 已存在 */ }
    // 初始化专区
    const zonesResult = await db_1.default.execute('SELECT COUNT(*) as c FROM zones');
    if (zonesResult.rows[0].c === 0) {
        await db_1.default.execute({ sql: 'INSERT INTO zones (name, slug, description) VALUES (?, ?, ?)', args: ['造价学习', 'cost-estimation', '工程造价相关学习资料与课程'] });
        await db_1.default.execute({ sql: 'INSERT INTO zones (name, slug, description) VALUES (?, ?, ?)', args: ['BIM学习', 'bim', 'BIM建模与应用相关学习资料与课程'] });
        await db_1.default.execute({ sql: 'INSERT INTO zones (name, slug, description) VALUES (?, ?, ?)', args: ['AI开发学习', 'ai-development', '人工智能开发相关学习资料与课程'] });
    }
    // 初始化管理员
    const adminResult = await db_1.default.execute({ sql: "SELECT id FROM users WHERE username = 'admin'", args: [] });
    if (adminResult.rows.length === 0) {
        const hashed = bcryptjs_1.default.hashSync('admin123456', 10);
        await db_1.default.execute({ sql: 'INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)', args: ['admin', hashed, '系统管理员', 'admin'] });
        console.log('✅ 默认管理员: admin / admin123456');
    }
    // 初始化测试数据：学校和院系
    const schoolResult = await db_1.default.execute({ sql: 'SELECT id FROM schools WHERE name = ?', args: ['测试学校'] });
    let schoolId;
    if (schoolResult.rows.length === 0) {
        const schoolRes = await db_1.default.execute({ sql: 'INSERT INTO schools (name, code) VALUES (?, ?)', args: ['测试学校', 'TEST001'] });
        schoolId = Number(schoolRes.lastInsertRowid);
        console.log('✅ 创建测试学校');
    }
    else {
        schoolId = schoolResult.rows[0].id;
    }
    // 初始化测试院系
    const deptResult = await db_1.default.execute({ sql: 'SELECT id FROM departments WHERE name = ?', args: ['计算机学院'] });
    let deptId;
    if (deptResult.rows.length === 0) {
        const deptRes = await db_1.default.execute({ sql: 'INSERT INTO departments (school_id, name) VALUES (?, ?)', args: [schoolId, '计算机学院'] });
        deptId = Number(deptRes.lastInsertRowid);
        console.log('✅ 创建测试院系：计算机学院');
    }
    else {
        deptId = deptResult.rows[0].id;
    }
    // 初始化测试系主任账号
    const xzrResult = await db_1.default.execute({ sql: "SELECT id FROM users WHERE username = 'xzr'", args: [] });
    if (xzrResult.rows.length === 0) {
        const xzrHashed = bcryptjs_1.default.hashSync('xzr123456', 10);
        await db_1.default.execute({ sql: 'INSERT INTO users (username, password, real_name, role, school_id, department_id) VALUES (?, ?, ?, ?, ?, ?)', args: ['xzr', xzrHashed, '张主任', 'department_head', schoolId, deptId] });
        console.log('✅ 创建测试系主任: xzr / xzr123456');
    }
    console.log('✅ 数据库初始化完成');
}
// ---- 以下内容由 fix-materials 模块单独维护 ----
