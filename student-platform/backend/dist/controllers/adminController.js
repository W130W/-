"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.batchUpdateDirection = exports.updateUserDirection = exports.getDirections = exports.dissolveClass = exports.addStudentToClass = exports.assignTeacherToClass = exports.getMyClasses = exports.joinByInviteCode = exports.refreshInviteCode = exports.getAllClasses = exports.createClass = exports.deleteUser = exports.updateUserInfo = exports.resetUserPassword = exports.updateUserStatus = exports.updateUserRole = exports.getAllUsers = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = __importDefault(require("../database/db"));
// 生成6位大写邀请码
function generateInviteCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}
const getAllUsers = async (req, res) => {
    const { page = 1, pageSize = 20, role, status, keyword, school_id, direction } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);
    let where = 'WHERE 1=1';
    const args = [];
    if (role) {
        where += ' AND u.role = ?';
        args.push(role);
    }
    if (status) {
        where += ' AND u.status = ?';
        args.push(status);
    }
    if (keyword) {
        where += ' AND (u.username LIKE ? OR u.real_name LIKE ?)';
        args.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (school_id) {
        where += ' AND u.school_id = ?';
        args.push(school_id);
    }
    if (direction) {
        where += ' AND u.direction = ?';
        args.push(direction);
    }
    const countSql = `SELECT COUNT(*) as c FROM users u ${where}`;
    const countResult = await db_1.default.execute({ sql: countSql, args });
    const total = countResult.rows[0].c;
    const listSql = `
    SELECT u.id, u.username, u.real_name, u.role, u.status, u.avatar, u.created_at,
           u.school_id, u.department_id, u.direction, u.gender, u.phone,
           s.name as school_name,
           d.name as department_name
    FROM users u
    LEFT JOIN schools s ON u.school_id = s.id
    LEFT JOIN departments d ON u.department_id = d.id
    ${where}
    ORDER BY u.created_at DESC
    LIMIT ? OFFSET ?
  `;
    const listResult = await db_1.default.execute({ sql: listSql, args: [...args, Number(pageSize), offset] });
    res.json({ code: 200, data: { list: listResult.rows, total, page: Number(page), pageSize: Number(pageSize) } });
};
exports.getAllUsers = getAllUsers;
const updateUserRole = async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;
    if (!['student', 'teacher', 'admin', 'principal', 'department_head'].includes(role)) {
        res.status(400).json({ code: 400, message: '无效的角色类型' });
        return;
    }
    await db_1.default.execute({ sql: 'UPDATE users SET role = ? WHERE id = ?', args: [role, id] });
    res.json({ code: 200, message: '角色修改成功' });
};
exports.updateUserRole = updateUserRole;
const updateUserStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!['active', 'disabled'].includes(status)) {
        res.status(400).json({ code: 400, message: '无效的状态值' });
        return;
    }
    if (Number(id) === req.user.id) {
        res.status(400).json({ code: 400, message: '不能修改自己的状态' });
        return;
    }
    await db_1.default.execute({ sql: 'UPDATE users SET status = ? WHERE id = ?', args: [status, id] });
    res.json({ code: 200, message: status === 'active' ? '账号已启用' : '账号已禁用' });
};
exports.updateUserStatus = updateUserStatus;
const resetUserPassword = async (req, res) => {
    const { id } = req.params;
    const { new_password } = req.body;
    if (!new_password || new_password.length < 6) {
        res.status(400).json({ code: 400, message: '新密码长度不能少于6位' });
        return;
    }
    await db_1.default.execute({ sql: 'UPDATE users SET password = ? WHERE id = ?', args: [bcryptjs_1.default.hashSync(new_password, 10), id] });
    res.json({ code: 200, message: '密码重置成功' });
};
exports.resetUserPassword = resetUserPassword;
const updateUserInfo = async (req, res) => {
    const { id } = req.params;
    const { real_name, gender, phone } = req.body;
    if (gender && !['male', 'female'].includes(gender)) {
        res.status(400).json({ code: 400, message: '性别格式不正确' });
        return;
    }
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
        res.status(400).json({ code: 400, message: '手机号格式不正确' });
        return;
    }
    const setParts = [];
    const args = [];
    if (real_name !== undefined) {
        setParts.push('real_name = ?');
        args.push(real_name.trim());
    }
    if (gender !== undefined) {
        setParts.push('gender = ?');
        args.push(gender || null);
    }
    if (phone !== undefined) {
        setParts.push('phone = ?');
        args.push(phone || null);
    }
    if (setParts.length === 0) {
        res.status(400).json({ code: 400, message: '至少需要修改一项信息' });
        return;
    }
    args.push(id);
    await db_1.default.execute({
        sql: `UPDATE users SET ${setParts.join(', ')} WHERE id = ?`,
        args
    });
    res.json({ code: 200, message: '用户信息修改成功' });
};
exports.updateUserInfo = updateUserInfo;
const deleteUser = async (req, res) => {
    const { id } = req.params;
    if (Number(id) === req.user.id) {
        res.status(400).json({ code: 400, message: '不能注销自己的账号' });
        return;
    }
    const userResult = await db_1.default.execute({ sql: 'SELECT id, role FROM users WHERE id = ?', args: [id] });
    if (!userResult.rows.length) {
        res.status(404).json({ code: 404, message: '用户不存在' });
        return;
    }
    const safe = async (sql, args) => { try {
        await db_1.default.execute({ sql, args });
    }
    catch { } };
    await safe('DELETE FROM class_students WHERE student_id = ?', [id]);
    await safe('DELETE FROM class_teachers WHERE teacher_id = ?', [id]);
    await safe('DELETE FROM notifications WHERE user_id = ?', [id]);
    await safe('DELETE FROM daily_checkins WHERE student_id = ?', [id]);
    await safe('DELETE FROM checkin_records WHERE student_id = ?', [id]);
    await safe('DELETE FROM checkin_leaves WHERE student_id = ?', [id]);
    await safe('UPDATE checkin_leaves SET approved_by = NULL WHERE approved_by = ?', [id]);
    await safe('DELETE FROM assignment_submissions WHERE student_id = ?', [id]);
    await safe('UPDATE assignment_submissions SET reviewed_by = NULL WHERE reviewed_by = ?', [id]);
    await safe('DELETE FROM learning_progress WHERE student_id = ?', [id]);
    await safe('DELETE FROM student_zones WHERE student_id = ?', [id]);
    await safe('DELETE FROM academic_warnings WHERE student_id = ?', [id]);
    await safe('DELETE FROM exam_scores WHERE student_id = ?', [id]);
    await safe('UPDATE exam_scores SET graded_by = NULL WHERE graded_by = ?', [id]);
    await safe('DELETE FROM roll_call_records WHERE student_id = ?', [id]);
    await safe('DELETE FROM leave_requests WHERE student_id = ?', [id]);
    await safe('UPDATE leave_requests SET teacher_id = NULL WHERE teacher_id = ?', [id]);
    await safe('DELETE FROM chat_group_members WHERE user_id = ?', [id]);
    await safe('DELETE FROM chat_messages WHERE user_id = ?', [id]);
    await safe('DELETE FROM weekly_reports WHERE student_id = ?', [id]);
    await safe('DELETE FROM exam_scores WHERE exam_id IN (SELECT id FROM exams WHERE created_by = ?)', [id]);
    await safe('DELETE FROM exams WHERE created_by = ?', [id]);
    await safe('DELETE FROM assignment_submissions WHERE assignment_id IN (SELECT id FROM assignments WHERE created_by = ?)', [id]);
    await safe('DELETE FROM assignments WHERE created_by = ?', [id]);
    await safe('DELETE FROM roll_call_records WHERE roll_call_id IN (SELECT id FROM roll_calls WHERE created_by = ?)', [id]);
    await safe('DELETE FROM roll_calls WHERE created_by = ?', [id]);
    await safe('DELETE FROM checkin_records WHERE task_id IN (SELECT id FROM checkin_tasks WHERE created_by = ?)', [id]);
    await safe('DELETE FROM checkin_tasks WHERE created_by = ?', [id]);
    await safe('DELETE FROM learning_progress WHERE material_id IN (SELECT id FROM learning_materials WHERE created_by = ?)', [id]);
    await safe('DELETE FROM learning_materials WHERE created_by = ?', [id]);
    await safe('DELETE FROM chat_group_members WHERE group_id IN (SELECT id FROM chat_groups WHERE created_by = ?)', [id]);
    await safe('DELETE FROM chat_messages WHERE group_id IN (SELECT id FROM chat_groups WHERE created_by = ?)', [id]);
    await safe('DELETE FROM chat_groups WHERE created_by = ?', [id]);
    const classRows = (await db_1.default.execute({ sql: 'SELECT id FROM classes WHERE created_by = ?', args: [id] })).rows;
    for (const cls of classRows) {
        const cid = cls.id;
        await safe('DELETE FROM class_students WHERE class_id = ?', [cid]);
        await safe('DELETE FROM class_teachers WHERE class_id = ?', [cid]);
        await safe('DELETE FROM academic_warnings WHERE class_id = ?', [cid]);
        await safe('DELETE FROM classes WHERE id = ?', [cid]);
    }
    await db_1.default.execute({ sql: 'DELETE FROM users WHERE id = ?', args: [id] });
    res.json({ code: 200, message: '账号已注销' });
};
exports.deleteUser = deleteUser;
// 创建班级（管理员和老师都可以）
const createClass = async (req, res) => {
    const { name, description, school_id } = req.body;
    if (!name) {
        res.status(400).json({ code: 400, message: '班级名称不能为空' });
        return;
    }
    // 生成唯一邀请码
    let invite_code = '';
    let attempts = 0;
    while (attempts < 10) {
        const code = generateInviteCode();
        const existing = await db_1.default.execute({ sql: 'SELECT id FROM classes WHERE invite_code = ?', args: [code] });
        if (existing.rows.length === 0) {
            invite_code = code;
            break;
        }
        attempts++;
    }
    const result = await db_1.default.execute({
        sql: 'INSERT INTO classes (name, description, created_by, invite_code, school_id) VALUES (?, ?, ?, ?, ?)',
        args: [name, description || null, req.user.id, invite_code, school_id || null]
    });
    const classId = Number(result.lastInsertRowid);
    // 如果是老师创建，自动把自己加入班级
    if (req.user.role === 'teacher') {
        await db_1.default.execute({ sql: 'INSERT OR IGNORE INTO class_teachers (class_id, teacher_id) VALUES (?, ?)', args: [classId, req.user.id] });
    }
    res.status(201).json({ code: 201, message: '班级创建成功', data: { id: classId, invite_code } });
};
exports.createClass = createClass;
// 获取班级列表
const getAllClasses = async (req, res) => {
    let sql = '';
    let args = [];
    if (req.user.role === 'admin') {
        // 管理员看所有班级，带学校名
        sql = `SELECT c.*, u.real_name as creator_name, s.name as school_name,
      (SELECT COUNT(*) FROM class_students cs WHERE cs.class_id = c.id) as student_count,
      (SELECT COUNT(*) FROM class_teachers ct WHERE ct.class_id = c.id) as teacher_count
      FROM classes c
      LEFT JOIN users u ON c.created_by = u.id
      LEFT JOIN schools s ON c.school_id = s.id
      ORDER BY c.created_at DESC`;
    }
    else {
        // 老师只看自己的班级
        sql = `SELECT c.*, u.real_name as creator_name, s.name as school_name,
      (SELECT COUNT(*) FROM class_students cs WHERE cs.class_id = c.id) as student_count,
      (SELECT COUNT(*) FROM class_teachers ct WHERE ct.class_id = c.id) as teacher_count
      FROM classes c
      LEFT JOIN users u ON c.created_by = u.id
      LEFT JOIN schools s ON c.school_id = s.id
      WHERE c.created_by = ? OR c.id IN (SELECT class_id FROM class_teachers WHERE teacher_id = ?)
      ORDER BY c.created_at DESC`;
        args = [req.user.id, req.user.id];
    }
    const result = await db_1.default.execute({ sql, args });
    res.json({ code: 200, data: result.rows });
};
exports.getAllClasses = getAllClasses;
// 刷新邀请码
const refreshInviteCode = async (req, res) => {
    const { id } = req.params;
    // 验证权限：只有班级创建者或管理员可以刷新
    const classResult = await db_1.default.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [id] });
    if (classResult.rows.length === 0) {
        res.status(404).json({ code: 404, message: '班级不存在' });
        return;
    }
    const cls = classResult.rows[0];
    if (req.user.role !== 'admin' && cls.created_by !== req.user.id) {
        res.status(403).json({ code: 403, message: '只有班级创建者才能刷新邀请码' });
        return;
    }
    let invite_code = '';
    let attempts = 0;
    while (attempts < 10) {
        const code = generateInviteCode();
        const existing = await db_1.default.execute({ sql: 'SELECT id FROM classes WHERE invite_code = ? AND id != ?', args: [code, id] });
        if (existing.rows.length === 0) {
            invite_code = code;
            break;
        }
        attempts++;
    }
    await db_1.default.execute({ sql: 'UPDATE classes SET invite_code = ? WHERE id = ?', args: [invite_code, id] });
    res.json({ code: 200, message: '邀请码已刷新', data: { invite_code } });
};
exports.refreshInviteCode = refreshInviteCode;
// 学生用邀请码加入班级
const joinByInviteCode = async (req, res) => {
    const { invite_code } = req.body;
    if (!invite_code) {
        res.status(400).json({ code: 400, message: '请输入邀请码' });
        return;
    }
    const classResult = await db_1.default.execute({ sql: 'SELECT * FROM classes WHERE invite_code = ?', args: [invite_code.toUpperCase().trim()] });
    if (classResult.rows.length === 0) {
        res.status(404).json({ code: 404, message: '邀请码无效，请检查后重试' });
        return;
    }
    const cls = classResult.rows[0];
    // 检查是否已在班级
    const existing = await db_1.default.execute({ sql: 'SELECT id FROM class_students WHERE class_id = ? AND student_id = ?', args: [cls.id, req.user.id] });
    if (existing.rows.length > 0) {
        res.status(409).json({ code: 409, message: `你已经在「${cls.name}」班级中了` });
        return;
    }
    await db_1.default.execute({ sql: 'INSERT INTO class_students (class_id, student_id) VALUES (?, ?)', args: [cls.id, req.user.id] });
    res.json({ code: 200, message: `成功加入「${cls.name}」班级`, data: { class_id: cls.id, class_name: cls.name } });
};
exports.joinByInviteCode = joinByInviteCode;
// 获取学生自己加入的班级
const getMyClasses = async (req, res) => {
    const result = await db_1.default.execute({
        sql: `SELECT c.id, c.name, c.description, u.real_name as creator_name,
      (SELECT COUNT(*) FROM class_students cs WHERE cs.class_id = c.id) as student_count
      FROM classes c
      JOIN class_students cs ON c.id = cs.class_id AND cs.student_id = ?
      LEFT JOIN users u ON c.created_by = u.id
      ORDER BY cs.joined_at DESC`,
        args: [req.user.id]
    });
    res.json({ code: 200, data: result.rows });
};
exports.getMyClasses = getMyClasses;
const assignTeacherToClass = async (req, res) => {
    const { class_id, teacher_id } = req.body;
    await db_1.default.execute({ sql: 'INSERT OR IGNORE INTO class_teachers (class_id, teacher_id) VALUES (?, ?)', args: [class_id, teacher_id] });
    res.json({ code: 200, message: '老师分配成功' });
};
exports.assignTeacherToClass = assignTeacherToClass;
const addStudentToClass = async (req, res) => {
    const { class_id, student_id } = req.body;
    await db_1.default.execute({ sql: 'INSERT OR IGNORE INTO class_students (class_id, student_id) VALUES (?, ?)', args: [class_id, student_id] });
    res.json({ code: 200, message: '学生加入班级成功' });
};
exports.addStudentToClass = addStudentToClass;
// 解散班级（仅管理员）
const dissolveClass = async (req, res) => {
    const { id } = req.params;
    const classResult = await db_1.default.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [id] });
    if (classResult.rows.length === 0) {
        res.status(404).json({ code: 404, message: '班级不存在' });
        return;
    }
    const cls = classResult.rows[0];
    // 删除班级及所有关联数据
    await db_1.default.execute({ sql: 'DELETE FROM class_students WHERE class_id = ?', args: [id] });
    await db_1.default.execute({ sql: 'DELETE FROM class_teachers WHERE class_id = ?', args: [id] });
    await db_1.default.execute({ sql: 'DELETE FROM classes WHERE id = ?', args: [id] });
    res.json({ code: 200, message: `班级「${cls.name}」已解散` });
};
exports.dissolveClass = dissolveClass;
// ==================== 方向管理 ====================
const DIRECTIONS = [
    { slug: 'cost-estimation', name: '工程造价', emoji: '🏗️' },
    { slug: 'bim', name: 'BIM', emoji: '🏢' },
    { slug: 'ai-development', name: 'AI开发', emoji: '🤖' },
];
// 获取所有方向及其用户统计
const getDirections = async (req, res) => {
    const result = [];
    for (const dir of DIRECTIONS) {
        const students = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.status, s.name as school_name, d.name as department_name
            FROM users u
            LEFT JOIN schools s ON u.school_id = s.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.direction = ? AND u.role = 'student'
            ORDER BY u.real_name`,
            args: [dir.slug]
        })).rows;
        const teachers = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.status, s.name as school_name
            FROM users u
            LEFT JOIN schools s ON u.school_id = s.id
            WHERE u.direction = ? AND u.role = 'teacher'
            ORDER BY u.real_name`,
            args: [dir.slug]
        })).rows;
        result.push({
            slug: dir.slug,
            name: dir.name,
            emoji: dir.emoji,
            student_count: students.length,
            teacher_count: teachers.length,
            students,
            teachers,
        });
    }
    res.json({ code: 200, data: result });
};
exports.getDirections = getDirections;
// 更新用户方向
const updateUserDirection = async (req, res) => {
    const { id } = req.params;
    const { direction } = req.body;
    const valid = DIRECTIONS.map(d => d.slug);
    if (direction && !valid.includes(direction)) {
        res.status(400).json({ code: 400, message: '无效的方向值' });
        return;
    }
    await db_1.default.execute({ sql: 'UPDATE users SET direction = ? WHERE id = ?', args: [direction || null, id] });
    // 同步 student_zones：如果有方向则加入对应专区
    if (direction) {
        const zone = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [direction] })).rows[0];
        if (zone) {
            await db_1.default.execute({
                sql: 'INSERT OR IGNORE INTO student_zones (student_id, zone_id) VALUES (?, ?)',
                args: [id, zone.id]
            });
        }
    }
    res.json({ code: 200, message: '方向更新成功' });
};
exports.updateUserDirection = updateUserDirection;
// 批量更新用户方向
const batchUpdateDirection = async (req, res) => {
    const { ids, direction } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ code: 400, message: '请选择要操作的用户' });
        return;
    }
    const valid = DIRECTIONS.map(d => d.slug);
    if (direction && !valid.includes(direction)) {
        res.status(400).json({ code: 400, message: '无效的方向值' });
        return;
    }
    for (const uid of ids) {
        await db_1.default.execute({ sql: 'UPDATE users SET direction = ? WHERE id = ?', args: [direction || null, uid] });
        if (direction) {
            const zone = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [direction] })).rows[0];
            if (zone) {
                await db_1.default.execute({ sql: 'INSERT OR IGNORE INTO student_zones (student_id, zone_id) VALUES (?, ?)', args: [uid, zone.id] });
            }
        }
    }
    res.json({ code: 200, message: `已更新 ${ids.length} 名用户的方向` });
};
exports.batchUpdateDirection = batchUpdateDirection;
