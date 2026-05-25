"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLeaderboard = exports.getClassStudents = exports.getAdminOverview = exports.getStudentGenderStats = exports.getDepartmentTeachers = exports.getDepartmentStudents = exports.getDirectionStudents = exports.getTeacherOverview = exports.getClassCheckinStats = exports.getMyLearningStats = exports.getMyCheckinCalendar = void 0;
const db_1 = __importDefault(require("../database/db"));
const getMyCheckinCalendar = async (req, res) => {
    const r = await db_1.default.execute({ sql: `SELECT dc.date, COUNT(*) as count FROM daily_checkins dc WHERE dc.student_id = ? AND dc.date >= date('now','-90 days','localtime') GROUP BY dc.date ORDER BY dc.date ASC`, args: [req.user.id] });
    res.json({ code: 200, data: r.rows });
};
exports.getMyCheckinCalendar = getMyCheckinCalendar;
const getMyLearningStats = async (req, res) => {
    const r = await db_1.default.execute({ sql: `SELECT z.name as zone_name, z.slug, COUNT(lm.id) as total_materials, COUNT(lp.id) as studied_materials, SUM(CASE WHEN lp.is_completed = 1 THEN 1 ELSE 0 END) as completed_materials, COALESCE(SUM(lp.duration_seconds), 0) as total_duration FROM zones z JOIN student_zones sz ON z.id = sz.zone_id AND sz.student_id = ? LEFT JOIN learning_materials lm ON lm.zone_id = z.id LEFT JOIN learning_progress lp ON lp.material_id = lm.id AND lp.student_id = ? GROUP BY z.id, z.name, z.slug`, args: [req.user.id, req.user.id] });
    res.json({ code: 200, data: r.rows });
};
exports.getMyLearningStats = getMyLearningStats;
const getClassCheckinStats = async (req, res) => {
    const { class_id } = req.params;
    const daily = await db_1.default.execute({ sql: `SELECT dc.date, COUNT(DISTINCT dc.student_id) as student_count FROM daily_checkins dc JOIN users u ON dc.student_id = u.id WHERE u.direction = (SELECT direction FROM users WHERE id = ?) AND dc.date >= date('now','-30 days','localtime') GROUP BY dc.date ORDER BY dc.date ASC`, args: [req.user.id] });
    const totalStudents = (await db_1.default.execute({ sql: "SELECT COUNT(*) as total FROM users WHERE role = 'student' AND direction = (SELECT direction FROM users WHERE id = ?)", args: [req.user.id] })).rows[0];
    const recent = await db_1.default.execute({ sql: `SELECT dc.date, dc.period, COUNT(*) as checked_count FROM daily_checkins dc JOIN users u ON dc.student_id = u.id WHERE u.direction = (SELECT direction FROM users WHERE id = ?) AND dc.date >= date('now','-7 days','localtime') GROUP BY dc.date, dc.period ORDER BY dc.date DESC, dc.period LIMIT 20`, args: [req.user.id] });
    res.json({ code: 200, data: { daily: daily.rows, total_students: totalStudents.total, recent: recent.rows } });
};
exports.getClassCheckinStats = getClassCheckinStats;
const getTeacherOverview = async (req, res) => {
    const user = req.user;
    let studentCount = { count: 0 };
    let teacherCount = { count: 0 };
    if (user.role === 'department_head') {
        if (user.department_id) {
            studentCount = (await db_1.default.execute({
                sql: `SELECT COUNT(*) as count FROM users u 
              WHERE u.role = 'student' AND u.status = 'active' AND u.department_id = ?`,
                args: [user.department_id]
            })).rows[0];
            teacherCount = (await db_1.default.execute({
                sql: `SELECT COUNT(*) as count FROM users u 
              WHERE u.role = 'teacher' AND u.status = 'active' AND u.department_id = ?`,
                args: [user.department_id]
            })).rows[0];
        }
        else {
            studentCount = (await db_1.default.execute({
                sql: `SELECT COUNT(*) as count FROM users u 
              WHERE u.role = 'student' AND u.status = 'active'`,
                args: []
            })).rows[0];
            teacherCount = (await db_1.default.execute({
                sql: `SELECT COUNT(*) as count FROM users u 
              WHERE u.role = 'teacher' AND u.status = 'active'`,
                args: []
            })).rows[0];
        }
    }
    else {
        studentCount = (await db_1.default.execute({
            sql: `SELECT COUNT(*) as count FROM users u 
            JOIN student_zones sz ON u.id = sz.student_id 
            JOIN zones z ON sz.zone_id = z.id 
            WHERE z.slug = (SELECT direction FROM users WHERE id = ?) 
            AND u.role = 'student' AND u.status = 'active'`,
            args: [user.id]
        })).rows[0];
        teacherCount = (await db_1.default.execute({
            sql: `SELECT COUNT(*) as count FROM users u 
            WHERE u.role = 'teacher' AND u.status = 'active' AND direction = (SELECT direction FROM users WHERE id = ?)`,
            args: [user.id]
        })).rows[0];
    }
    const classes = await db_1.default.execute({ sql: `SELECT c.id, c.name, (SELECT COUNT(*) FROM class_students cs WHERE cs.class_id = c.id) as student_count FROM classes c JOIN class_teachers ct ON c.id = ct.class_id WHERE ct.teacher_id = ?`, args: [user.id] });
    const pending = (await db_1.default.execute({ sql: `SELECT COUNT(*) as count FROM assignment_submissions sub JOIN assignments a ON sub.assignment_id = a.id WHERE a.created_by = ? AND sub.score IS NULL`, args: [user.id] })).rows[0];
    const today = (await db_1.default.execute({ sql: `SELECT COUNT(*) as count FROM daily_checkins dc JOIN users u ON dc.student_id = u.id WHERE u.direction = (SELECT direction FROM users WHERE id = ?) AND dc.date = date('now','localtime')`, args: [user.id] })).rows[0];
    const assignmentCount = (await db_1.default.execute({ sql: `SELECT COUNT(*) as count FROM assignments WHERE created_by = ?`, args: [user.id] })).rows[0];
    // 学习资料数量统计
    const materialCount = (await db_1.default.execute({ sql: `SELECT COUNT(*) as count FROM learning_materials WHERE created_by = ?`, args: [user.id] })).rows[0];
    res.json({ code: 200, data: { classes: classes.rows, pending_grade: pending.count, today_checkins: today.count, student_count: studentCount.count, teacher_count: teacherCount.count, assignment_count: assignmentCount.count, material_count: materialCount.count } });
};
exports.getTeacherOverview = getTeacherOverview;
const getDirectionStudents = async (req, res) => {
    const teacher = (await db_1.default.execute({ sql: 'SELECT direction FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    if (!teacher?.direction) {
        res.json({ code: 200, data: [] });
        return;
    }
    const zone = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [teacher.direction] })).rows[0];
    if (!zone) {
        res.json({ code: 200, data: [] });
        return;
    }
    const students = (await db_1.default.execute({
        sql: `SELECT u.id, u.username, u.real_name, u.direction, u.gender, u.phone,
            s.name as school_name, d.name as department_name
          FROM users u
          JOIN student_zones sz ON u.id = sz.student_id
          LEFT JOIN schools s ON u.school_id = s.id
          LEFT JOIN departments d ON u.department_id = d.id
          WHERE sz.zone_id = ? AND u.role = 'student' AND u.status = 'active'
          ORDER BY u.real_name`,
        args: [zone.id]
    })).rows;
    const studentIds = students.map((s) => s.id);
    const absentMap = new Map();
    if (studentIds.length > 0) {
        const placeholders = studentIds.map(() => '?').join(',');
        const absentResult = await db_1.default.execute({
            sql: `SELECT rcr.student_id, COUNT(*) as absent_count
            FROM roll_call_records rcr
            JOIN roll_calls rc ON rcr.roll_call_id = rc.id
            WHERE rcr.student_id IN (${placeholders}) AND rcr.status = 'absent'
            GROUP BY rcr.student_id`,
            args: studentIds
        });
        for (const row of absentResult.rows) {
            absentMap.set(row.student_id, row.absent_count);
        }
    }
    const result = students.map((s) => ({
        ...s,
        absent_count: absentMap.get(s.id) || 0,
        is_failed: (absentMap.get(s.id) || 0) >= 5,
    }));
    res.json({ code: 200, data: result });
};
exports.getDirectionStudents = getDirectionStudents;
const getDepartmentStudents = async (req, res) => {
    const user = req.user;
    if (user.role !== 'department_head') {
        res.status(403).json({ code: 403, message: '权限不足' });
        return;
    }
    let students = [];
    if (user.department_id) {
        students = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.direction,
              s.name as school_name, d.name as department_name
            FROM users u
            LEFT JOIN schools s ON u.school_id = s.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.department_id = ? AND u.role = 'student' AND u.status = 'active'
            ORDER BY u.real_name`,
            args: [user.department_id]
        })).rows;
    }
    else {
        students = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.direction,
              s.name as school_name, d.name as department_name
            FROM users u
            LEFT JOIN schools s ON u.school_id = s.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.role = 'student' AND u.status = 'active'
            ORDER BY u.real_name`,
            args: []
        })).rows;
    }
    const studentIds = students.map((s) => s.id);
    const absentMap = new Map();
    if (studentIds.length > 0) {
        const placeholders = studentIds.map(() => '?').join(',');
        const absentResult = await db_1.default.execute({
            sql: `SELECT rcr.student_id, COUNT(*) as absent_count
            FROM roll_call_records rcr
            JOIN roll_calls rc ON rcr.roll_call_id = rc.id
            WHERE rcr.student_id IN (${placeholders}) AND rcr.status = 'absent'
            GROUP BY rcr.student_id`,
            args: studentIds
        });
        for (const row of absentResult.rows) {
            absentMap.set(row.student_id, row.absent_count);
        }
    }
    const result = students.map((s) => ({
        ...s,
        absent_count: absentMap.get(s.id) || 0,
        is_failed: (absentMap.get(s.id) || 0) >= 5,
    }));
    res.json({ code: 200, data: result });
};
exports.getDepartmentStudents = getDepartmentStudents;
const getDepartmentTeachers = async (req, res) => {
    const user = req.user;
    let teachers = [];
    // 系主任只能查看本系老师，校长和管理员可以查看所有老师
    if (user.role === 'department_head' && user.department_id) {
        teachers = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.direction, u.gender, u.phone,
              s.name as school_name, d.name as department_name
            FROM users u
            LEFT JOIN schools s ON u.school_id = s.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.department_id = ? AND u.role = 'teacher' AND u.status = 'active'
            ORDER BY u.real_name`,
            args: [user.department_id]
        })).rows;
    }
    else {
        teachers = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.direction, u.gender, u.phone,
              s.name as school_name, d.name as department_name
            FROM users u
            LEFT JOIN schools s ON u.school_id = s.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.role = 'teacher' AND u.status = 'active'
            ORDER BY u.real_name`,
            args: []
        })).rows;
    }
    res.json({ code: 200, data: teachers });
};
exports.getDepartmentTeachers = getDepartmentTeachers;
// 校长：获取学生性别比例
const getStudentGenderStats = async (req, res) => {
    const user = req.user;
    let sql = `
    SELECT 
      SUM(CASE WHEN gender = 'male' THEN 1 ELSE 0 END) as male_count,
      SUM(CASE WHEN gender = 'female' THEN 1 ELSE 0 END) as female_count,
      COUNT(*) as total_count
    FROM users 
    WHERE role = 'student' AND status = 'active'
  `;
    let args = [];
    // 如果是校长，只统计自己学校的学生
    if (user.role === 'principal' && user.school_id) {
        sql += ' AND school_id = ?';
        args.push(user.school_id);
    }
    res.json({ code: 200, data: (await db_1.default.execute({ sql, args })).rows[0] });
};
exports.getStudentGenderStats = getStudentGenderStats;
// 管理员：平台总览数据
const getAdminOverview = async (req, res) => {
    const totalUsers = (await db_1.default.execute(`SELECT COUNT(*) as count FROM users`)).rows[0];
    const totalStudents = (await db_1.default.execute(`SELECT COUNT(*) as count FROM users WHERE role = 'student'`)).rows[0];
    const totalTeachers = (await db_1.default.execute(`SELECT COUNT(*) as count FROM users WHERE role = 'teacher'`)).rows[0];
    const totalSchools = (await db_1.default.execute(`SELECT COUNT(*) as count FROM schools`)).rows[0];
    const totalMaterials = (await db_1.default.execute(`SELECT COUNT(*) as count FROM learning_materials`)).rows[0];
    const pendingGrade = (await db_1.default.execute(`SELECT COUNT(*) as count FROM assignment_submissions WHERE score IS NULL`)).rows[0];
    // 各方向人数统计
    const directionStats = await db_1.default.execute(`
    SELECT direction,
           COUNT(*) as total,
           SUM(CASE WHEN role='student' THEN 1 ELSE 0 END) as student_count,
           SUM(CASE WHEN role='teacher' THEN 1 ELSE 0 END) as teacher_count
    FROM users
    WHERE direction IS NOT NULL AND direction != ''
    GROUP BY direction
  `);
    // 最近注册的用户
    const recentUsers = await db_1.default.execute(`
    SELECT id, username, real_name, role, status, created_at
    FROM users ORDER BY created_at DESC LIMIT 8
  `);
    res.json({
        code: 200,
        data: {
            total_users: totalUsers.count,
            total_students: totalStudents.count,
            total_teachers: totalTeachers.count,
            total_schools: totalSchools.count,
            total_materials: totalMaterials.count,
            pending_grade: pendingGrade.count,
            direction_stats: directionStats.rows,
            recent_users: recentUsers.rows,
        }
    });
};
exports.getAdminOverview = getAdminOverview;
// 管理员/老师：查看某班级的所有学生详情
const getClassStudents = async (req, res) => {
    const { class_id } = req.params;
    const classInfo = (await db_1.default.execute({ sql: `SELECT c.*, u.real_name as creator_name, s.name as school_name FROM classes c LEFT JOIN users u ON c.created_by = u.id LEFT JOIN schools s ON c.school_id = s.id WHERE c.id = ?`, args: [class_id] })).rows[0];
    if (!classInfo) {
        res.status(404).json({ code: 404, message: '班级不存在' });
        return;
    }
    // 老师只能查看自己班级
    if (req.user.role === 'teacher') {
        const isMember = (await db_1.default.execute({ sql: 'SELECT id FROM class_teachers WHERE class_id = ? AND teacher_id = ?', args: [class_id, req.user.id] })).rows;
        const isCreator = classInfo.created_by === req.user.id;
        if (!isMember.length && !isCreator) {
            res.status(403).json({ code: 403, message: '只能查看自己班级的学生' });
            return;
        }
    }
    const students = await db_1.default.execute({ sql: `
    SELECT u.id, u.username, u.real_name, u.status, u.created_at,
      cs.joined_at,
      (SELECT COUNT(*) FROM daily_checkins dc WHERE dc.student_id = u.id) as checkin_count,
      (SELECT COUNT(*) FROM assignment_submissions sub JOIN assignments a ON sub.assignment_id = a.id WHERE sub.student_id = u.id AND sub.score IS NOT NULL) as graded_count
    FROM users u
    JOIN class_students cs ON u.id = cs.student_id AND cs.class_id = ?
    ORDER BY cs.joined_at DESC
  `, args: [class_id, class_id] });
    const teachers = await db_1.default.execute({ sql: `
    SELECT u.id, u.username, u.real_name FROM users u
    JOIN class_teachers ct ON u.id = ct.teacher_id AND ct.class_id = ?
  `, args: [class_id] });
    res.json({ code: 200, data: { class: classInfo, students: students.rows, teachers: teachers.rows } });
};
exports.getClassStudents = getClassStudents;
// ==================== 学习排行榜 ====================
const getLeaderboard = async (req, res) => {
    const { type = 'learning', class_id, zone_id, period = 'week' } = req.query;
    // 计算时间范围
    const periodDays = { week: 7, month: 30, all: 3650 };
    const days = periodDays[period] || 7;
    const since = `date('now', '-${days} days', 'localtime')`;
    let rows = [];
    if (type === 'learning') {
        // 学习时长排行
        let where = `WHERE lp.created_at >= ${since}`;
        const args = [];
        if (zone_id) {
            where += ' AND lm.zone_id = ?';
            args.push(zone_id);
        }
        if (class_id) {
            where += ' AND u.id IN (SELECT student_id FROM class_students WHERE class_id = ?)';
            args.push(class_id);
        }
        const result = await db_1.default.execute({
            sql: `SELECT u.id, u.real_name, u.username,
              SUM(lp.duration_seconds) as total_seconds,
              COUNT(CASE WHEN lp.is_completed = 1 THEN 1 END) as completed_count,
              COUNT(lp.id) as studied_count
            FROM learning_progress lp
            JOIN users u ON lp.student_id = u.id
            JOIN learning_materials lm ON lp.material_id = lm.id
            ${where}
            GROUP BY u.id, u.real_name, u.username
            ORDER BY total_seconds DESC
            LIMIT 20`,
            args
        });
        rows = result.rows;
    }
    else if (type === 'checkin') {
        let where = `WHERE dc.date >= ${since}`;
        const args = [];
        if (zone_id) {
            where += ' AND u.direction = (SELECT direction FROM zones WHERE id = ?)';
            args.push(zone_id);
        }
        const result = await db_1.default.execute({
            sql: `SELECT u.id, u.real_name, u.username,
              COUNT(DISTINCT dc.date) as checkin_days,
              COUNT(dc.id) as total_checkins
            FROM daily_checkins dc
            JOIN users u ON dc.student_id = u.id
            ${where}
            GROUP BY u.id, u.real_name, u.username
            ORDER BY checkin_days DESC
            LIMIT 20`,
            args
        });
        rows = result.rows;
    }
    else if (type === 'exam') {
        // 考试成绩排行（平均分）
        let sql = `
      SELECT u.id, u.real_name, u.username,
             ROUND(AVG(es.score), 1) as avg_score,
             COUNT(es.id) as exam_count,
             MAX(es.score) as max_score
      FROM exam_scores es
      JOIN users u ON es.student_id = u.id
      JOIN exams e ON es.exam_id = e.id
      WHERE es.score IS NOT NULL
        AND e.exam_date >= date('now', '-${days} days', 'localtime')
    `;
        const args = [];
        if (class_id) {
            sql += ' AND e.class_id = ?';
            args.push(class_id);
        }
        sql += `
      GROUP BY u.id, u.real_name, u.username
      ORDER BY avg_score DESC, exam_count DESC
      LIMIT 20
    `;
        const result = await db_1.default.execute({ sql, args });
        rows = result.rows;
    }
    // 加上排名
    const ranked = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    res.json({ code: 200, data: ranked });
};
exports.getLeaderboard = getLeaderboard;
