"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPlatformTrend = exports.exportUsers = exports.exportLearningProgress = exports.exportCheckinRecords = exports.batchResetPassword = exports.batchUpdateRole = exports.batchUpdateStatus = exports.getAnnouncementHistory = exports.sendAnnouncement = void 0;
const db_1 = __importDefault(require("../database/db"));
// ==================== 系统公告 ====================
// 发布系统公告（向指定角色或全体用户，支持按学校筛选）
const sendAnnouncement = async (req, res) => {
    const { title, content, target_role, school_id } = req.body;
    if (!title || !content) {
        res.status(400).json({ code: 400, message: '标题和内容不能为空' });
        return;
    }
    let sql = "SELECT id FROM users WHERE status = 'active'";
    const args = [];
    if (target_role && target_role !== 'all') {
        sql += ' AND role = ?';
        args.push(target_role);
    }
    if (school_id) {
        sql += ' AND school_id = ?';
        args.push(school_id);
    }
    const users = (await db_1.default.execute({ sql, args })).rows;
    let count = 0;
    for (const u of users) {
        await db_1.default.execute({
            sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)',
            args: [u.id, title, content, 'system']
        });
        count++;
    }
    res.json({ code: 200, message: `公告已发送给 ${count} 位用户`, data: { count } });
};
exports.sendAnnouncement = sendAnnouncement;
// 获取公告历史（管理员发出的 system 类型通知，去重）
const getAnnouncementHistory = async (req, res) => {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);
    // 按 title+content 去重，取最早一条
    const result = await db_1.default.execute({
        sql: `SELECT title, content, MIN(created_at) as sent_at, COUNT(*) as recipient_count
          FROM notifications WHERE type = 'system'
          GROUP BY title, content
          ORDER BY sent_at DESC
          LIMIT ? OFFSET ?`,
        args: [Number(pageSize), offset]
    });
    const countResult = await db_1.default.execute({
        sql: `SELECT COUNT(*) as total FROM (SELECT DISTINCT title, content FROM notifications WHERE type = 'system')`,
        args: []
    });
    res.json({
        code: 200,
        data: {
            list: result.rows,
            total: countResult.rows[0].total,
        }
    });
};
exports.getAnnouncementHistory = getAnnouncementHistory;
// ==================== 批量操作 ====================
// 批量修改用户状态
const batchUpdateStatus = async (req, res) => {
    const { ids, status } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ code: 400, message: '请选择要操作的用户' });
        return;
    }
    if (!['active', 'disabled'].includes(status)) {
        res.status(400).json({ code: 400, message: '无效的状态值' });
        return;
    }
    // 不能操作自己
    const filteredIds = ids.filter((id) => id !== req.user.id);
    if (filteredIds.length === 0) {
        res.status(400).json({ code: 400, message: '不能操作自己的账号' });
        return;
    }
    for (const id of filteredIds) {
        await db_1.default.execute({ sql: 'UPDATE users SET status = ? WHERE id = ?', args: [status, id] });
    }
    res.json({ code: 200, message: `已${status === 'active' ? '启用' : '禁用'} ${filteredIds.length} 个账号` });
};
exports.batchUpdateStatus = batchUpdateStatus;
// 批量修改用户角色
const batchUpdateRole = async (req, res) => {
    const { ids, role } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ code: 400, message: '请选择要操作的用户' });
        return;
    }
    if (!['student', 'teacher', 'admin', 'principal', 'department_head'].includes(role)) {
        res.status(400).json({ code: 400, message: '无效的角色' });
        return;
    }
    for (const id of ids) {
        await db_1.default.execute({ sql: 'UPDATE users SET role = ? WHERE id = ?', args: [role, id] });
    }
    const roleNames = { student: '学生', teacher: '老师', admin: '管理员', principal: '校长', department_head: '系主任' };
    res.json({ code: 200, message: `已将 ${ids.length} 个账号设为${roleNames[role] || role}` });
};
exports.batchUpdateRole = batchUpdateRole;
// 批量重置密码（重置为 123456）
const batchResetPassword = async (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ code: 400, message: '请选择要操作的用户' });
        return;
    }
    const bcrypt = require('bcryptjs');
    const hashed = bcrypt.hashSync('123456', 10);
    for (const id of ids) {
        await db_1.default.execute({ sql: 'UPDATE users SET password = ? WHERE id = ?', args: [hashed, id] });
    }
    res.json({ code: 200, message: `已重置 ${ids.length} 个账号的密码为 123456` });
};
exports.batchResetPassword = batchResetPassword;
// ==================== 数据导出 ====================
// 导出打卡记录（CSV格式），支持按学校/班级筛选
const exportCheckinRecords = async (req, res) => {
    const { class_id, school_id, start_date, end_date } = req.query;
    let sql = `
    SELECT u.real_name, u.username, s.name as school_name,
           dc.date, dc.period, dc.checkin_time, dc.note, dc.is_late
    FROM daily_checkins dc
    JOIN users u ON dc.student_id = u.id
    LEFT JOIN schools s ON u.school_id = s.id
    WHERE 1=1
  `;
    const args = [];
    if (school_id) {
        sql += ' AND u.school_id = ?';
        args.push(school_id);
    }
    if (start_date) {
        sql += ' AND dc.date >= ?';
        args.push(start_date);
    }
    if (end_date) {
        sql += ' AND dc.date <= ?';
        args.push(end_date);
    }
    sql += ' ORDER BY dc.date DESC, dc.checkin_time DESC';
    const result = await db_1.default.execute({ sql, args });
    const headers = ['姓名', '学号', '学校', '日期', '时段', '打卡时间', '是否迟到', '备注'];
    const rows = result.rows.map((r) => [
        r.real_name, r.username, r.school_name || '', r.date,
        r.period === 'morning' ? '上午' : '下午', r.checkin_time,
        r.is_late ? '迟到' : '准时', r.note || ''
    ]);
    const csv = [headers, ...rows]
        .map(row => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="checkin_records.csv"');
    res.send('\uFEFF' + csv);
};
exports.exportCheckinRecords = exportCheckinRecords;
// 导出学习进度（CSV格式），支持按学校/班级筛选
const exportLearningProgress = async (req, res) => {
    const { school_id, class_id } = req.query;
    let sql = `
    SELECT u.real_name, u.username, s.name as school_name,
           z.name as zone_name, lm.title as material_title,
           lp.duration_seconds, lp.is_completed, lp.created_at
    FROM learning_progress lp
    JOIN users u ON lp.student_id = u.id
    JOIN learning_materials lm ON lp.material_id = lm.id
    JOIN zones z ON lm.zone_id = z.id
    LEFT JOIN schools s ON u.school_id = s.id
    WHERE 1=1
  `;
    const args = [];
    if (school_id) {
        sql += ' AND u.school_id = ?';
        args.push(school_id);
    }
    if (class_id) {
        sql += ' AND u.id IN (SELECT student_id FROM class_students WHERE class_id = ?)';
        args.push(class_id);
    }
    sql += ' ORDER BY u.username, z.name, lm.title';
    const result = await db_1.default.execute({ sql, args });
    const headers = ['姓名', '学号', '学校', '专区', '资料名称', '学习时长(秒)', '是否完成', '最后学习时间'];
    const rows = result.rows.map((r) => [
        r.real_name, r.username, r.school_name || '', r.zone_name, r.material_title,
        r.duration_seconds, r.is_completed ? '是' : '否', r.created_at
    ]);
    const csv = [headers, ...rows]
        .map(row => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="learning_progress.csv"');
    res.send('\uFEFF' + csv);
};
exports.exportLearningProgress = exportLearningProgress;
// 导出用户列表（CSV格式），支持按学校/班级筛选
const exportUsers = async (req, res) => {
    const { school_id, class_id } = req.query;
    let sql = `
    SELECT u.username, u.real_name, u.role, u.status,
           s.name as school_name, d.name as department_name, u.created_at
    FROM users u
    LEFT JOIN schools s ON u.school_id = s.id
    LEFT JOIN departments d ON u.department_id = d.id
    WHERE 1=1
  `;
    const args = [];
    if (school_id) {
        sql += ' AND u.school_id = ?';
        args.push(school_id);
    }
    if (class_id) {
        sql += ' AND (u.id IN (SELECT student_id FROM class_students WHERE class_id = ?) OR u.id IN (SELECT teacher_id FROM class_teachers WHERE class_id = ?))';
        args.push(class_id, class_id);
    }
    sql += ' ORDER BY u.created_at DESC';
    const result = await db_1.default.execute({ sql, args });
    const roleMap = { student: '学生', teacher: '老师', admin: '管理员', principal: '校长', department_head: '系主任' };
    const statusMap = { active: '正常', disabled: '已禁用' };
    const headers = ['用户名/学号', '姓名', '角色', '状态', '学校', '院系', '注册时间'];
    const rows = result.rows.map((r) => [
        r.username, r.real_name,
        roleMap[r.role] || r.role,
        statusMap[r.status] || r.status,
        r.school_name || '', r.department_name || '',
        r.created_at
    ]);
    const csv = [headers, ...rows]
        .map(row => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="users.csv"');
    res.send('\uFEFF' + csv);
};
exports.exportUsers = exportUsers;
// ==================== 平台统计图表 ====================
// 近30天每日注册人数 + 活跃用户 + 打卡量
const getPlatformTrend = async (req, res) => {
    // 近30天每日注册
    const regTrend = await db_1.default.execute({
        sql: `SELECT date(created_at) as date, COUNT(*) as count
          FROM users
          WHERE created_at >= date('now', '-30 days', 'localtime')
          GROUP BY date(created_at) ORDER BY date ASC`,
        args: []
    });
    // 近30天每日打卡量
    const checkinTrend = await db_1.default.execute({
        sql: `SELECT date, COUNT(*) as count
          FROM daily_checkins
          WHERE date >= date('now', '-30 days', 'localtime')
          GROUP BY date ORDER BY date ASC`,
        args: []
    });
    // 近30天每日学习人次（有进度更新的）
    const learningTrend = await db_1.default.execute({
        sql: `SELECT date(created_at) as date, COUNT(DISTINCT student_id) as count
          FROM learning_progress
          WHERE created_at >= date('now', '-30 days', 'localtime')
          GROUP BY date(created_at) ORDER BY date ASC`,
        args: []
    });
    // 角色分布
    const roleDistribution = await db_1.default.execute({
        sql: `SELECT role, COUNT(*) as count FROM users WHERE role IN ('student', 'teacher') GROUP BY role`,
        args: []
    });
    // 专区学习人数
    const zoneStats = await db_1.default.execute({
        sql: `SELECT z.name, COUNT(DISTINCT sz.student_id) as student_count,
                 COUNT(lm.id) as material_count
          FROM zones z
          LEFT JOIN student_zones sz ON z.id = sz.zone_id
          LEFT JOIN learning_materials lm ON z.id = lm.zone_id
          GROUP BY z.id, z.name`,
        args: []
    });
    res.json({
        code: 200,
        data: {
            reg_trend: regTrend.rows,
            checkin_trend: checkinTrend.rows,
            learning_trend: learningTrend.rows,
            role_distribution: roleDistribution.rows,
            zone_stats: zoneStats.rows,
        }
    });
};
exports.getPlatformTrend = getPlatformTrend;
