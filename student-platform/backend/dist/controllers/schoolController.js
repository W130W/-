"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeTeacherFromClass = exports.removeStudentFromClass = exports.getDeptClasses = exports.batchAssignUsers = exports.assignUserToSchool = exports.getSchoolsWithStats = exports.deleteDepartment = exports.updateDepartment = exports.createDepartment = exports.deleteSchool = exports.updateSchool = exports.createSchool = exports.getDepartments = exports.getSchools = void 0;
const db_1 = __importDefault(require("../database/db"));
// ==================== 学校管理 ====================
// 获取所有学校（注册时用，公开）
const getSchools = async (req, res) => {
    try {
        const result = await db_1.default.execute({
            sql: "SELECT id, name, code, description FROM schools WHERE status = 'active' ORDER BY name",
            args: []
        });
        res.json({ code: 200, data: result.rows });
    }
    catch (e) {
        console.error('[ERROR] getSchools:', e);
        res.status(500).json({ code: 500, message: '获取学校列表失败' });
    }
};
exports.getSchools = getSchools;
// 获取学校的院系列表（注册时用，公开）
const getDepartments = async (req, res) => {
    try {
        const { school_id } = req.params;
        const result = await db_1.default.execute({
            sql: 'SELECT id, name, description FROM departments WHERE school_id = ? ORDER BY name',
            args: [school_id]
        });
        res.json({ code: 200, data: result.rows });
    }
    catch (e) {
        console.error('[ERROR] getDepartments:', e);
        res.status(500).json({ code: 500, message: '获取院系列表失败' });
    }
};
exports.getDepartments = getDepartments;
// 管理员：创建学校
const createSchool = async (req, res) => {
    const { name, code, description } = req.body;
    if (!name?.trim()) {
        res.status(400).json({ code: 400, message: '学校名称不能为空' });
        return;
    }
    try {
        const result = await db_1.default.execute({
            sql: 'INSERT INTO schools (name, code, description) VALUES (?, ?, ?)',
            args: [name.trim(), code?.trim() || null, description?.trim() || null]
        });
        res.status(201).json({ code: 201, message: '学校创建成功', data: { id: Number(result.lastInsertRowid) } });
    }
    catch (e) {
        if (e.message?.includes('UNIQUE')) {
            res.status(409).json({ code: 409, message: '学校名称已存在' });
            return;
        }
        throw e;
    }
};
exports.createSchool = createSchool;
// 管理员：更新学校
const updateSchool = async (req, res) => {
    const { id } = req.params;
    const { name, code, description, status } = req.body;
    await db_1.default.execute({
        sql: 'UPDATE schools SET name = ?, code = ?, description = ?, status = ? WHERE id = ?',
        args: [name, code || null, description || null, status || 'active', id]
    });
    res.json({ code: 200, message: '更新成功' });
};
exports.updateSchool = updateSchool;
// 管理员：删除学校
const deleteSchool = async (req, res) => {
    const { id } = req.params;
    const userCount = (await db_1.default.execute({ sql: 'SELECT COUNT(*) as c FROM users WHERE school_id = ?', args: [id] })).rows[0];
    if (userCount.c > 0) {
        res.status(400).json({ code: 400, message: `该学校下还有 ${userCount.c} 名用户，无法删除` });
        return;
    }
    await db_1.default.execute({ sql: 'DELETE FROM schools WHERE id = ?', args: [id] });
    res.json({ code: 200, message: '删除成功' });
};
exports.deleteSchool = deleteSchool;
// 管理员：创建院系
const createDepartment = async (req, res) => {
    const { school_id, name, description } = req.body;
    if (!school_id || !name?.trim()) {
        res.status(400).json({ code: 400, message: '学校和院系名称不能为空' });
        return;
    }
    try {
        const result = await db_1.default.execute({
            sql: 'INSERT INTO departments (school_id, name, description) VALUES (?, ?, ?)',
            args: [school_id, name.trim(), description?.trim() || null]
        });
        res.status(201).json({ code: 201, message: '院系创建成功', data: { id: Number(result.lastInsertRowid) } });
    }
    catch (e) {
        if (e.message?.includes('UNIQUE')) {
            res.status(409).json({ code: 409, message: '该学校下已存在同名院系' });
            return;
        }
        throw e;
    }
};
exports.createDepartment = createDepartment;
// 管理员：更新院系
const updateDepartment = async (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name?.trim()) {
        res.status(400).json({ code: 400, message: '院系名称不能为空' });
        return;
    }
    try {
        await db_1.default.execute({
            sql: 'UPDATE departments SET name = ?, description = ? WHERE id = ?',
            args: [name.trim(), description?.trim() || null, id]
        });
        res.json({ code: 200, message: '院系更新成功' });
    }
    catch (e) {
        if (e.message?.includes('UNIQUE')) {
            res.status(409).json({ code: 409, message: '该学校下已存在同名院系' });
            return;
        }
        throw e;
    }
};
exports.updateDepartment = updateDepartment;
// 管理员：删除院系
const deleteDepartment = async (req, res) => {
    const { id } = req.params;
    const userCount = (await db_1.default.execute({ sql: 'SELECT COUNT(*) as c FROM users WHERE department_id = ?', args: [id] })).rows[0];
    if (userCount.c > 0) {
        res.status(400).json({ code: 400, message: `该院系下还有 ${userCount.c} 名用户，无法删除` });
        return;
    }
    await db_1.default.execute({ sql: 'DELETE FROM departments WHERE id = ?', args: [id] });
    res.json({ code: 200, message: '删除成功' });
};
exports.deleteDepartment = deleteDepartment;
// 管理员：获取所有学校及其院系和用户统计
const getSchoolsWithStats = async (req, res) => {
    // 一次性获取所有学校及其统计
    const schools = (await db_1.default.execute({
        sql: `SELECT s.*,
            (SELECT COUNT(*) FROM departments WHERE school_id = s.id) as dept_count,
            (SELECT COUNT(*) FROM users WHERE school_id = s.id AND role = 'student') as student_count,
            (SELECT COUNT(*) FROM users WHERE school_id = s.id AND role = 'teacher') as teacher_count
          FROM schools s ORDER BY s.name`,
        args: []
    })).rows;
    // 一次性获取所有院系及其统计，避免 N+1 查询
    const allDepts = (await db_1.default.execute({
        sql: `SELECT d.*,
            (SELECT COUNT(*) FROM users WHERE department_id = d.id AND role = 'student') as student_count,
            (SELECT COUNT(*) FROM users WHERE department_id = d.id AND role = 'teacher') as teacher_count
          FROM departments d ORDER BY d.school_id, d.name`,
        args: []
    })).rows;
    // 按学校ID分组院系列表
    const deptsBySchool = {};
    for (const dept of allDepts) {
        if (!deptsBySchool[dept.school_id]) {
            deptsBySchool[dept.school_id] = [];
        }
        deptsBySchool[dept.school_id].push(dept);
    }
    // 组装结果
    const result = [];
    for (const school of schools) {
        const schoolId = school.id;
        result.push({
            ...school,
            departments: deptsBySchool[schoolId] || []
        });
    }
    res.json({ code: 200, data: result });
};
exports.getSchoolsWithStats = getSchoolsWithStats;
// 管理员：将用户分配到学校/院系
const assignUserToSchool = async (req, res) => {
    const { user_id, school_id, department_id, direction } = req.body;
    if (!user_id) {
        res.status(400).json({ code: 400, message: '用户ID不能为空' });
        return;
    }
    await db_1.default.execute({
        sql: 'UPDATE users SET school_id = ?, department_id = ?, direction = ? WHERE id = ?',
        args: [school_id || null, department_id || null, direction || null, user_id]
    });
    if (direction) {
        const zone = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [direction] })).rows[0];
        if (zone) {
            await db_1.default.execute({ sql: 'INSERT OR IGNORE INTO student_zones (student_id, zone_id) VALUES (?, ?)', args: [user_id, zone.id] });
        }
    }
    res.json({ code: 200, message: '分配成功' });
};
exports.assignUserToSchool = assignUserToSchool;
// 管理员：批量分配用户到学校/院系
const batchAssignUsers = async (req, res) => {
    const { user_ids, school_id, department_id } = req.body;
    if (!Array.isArray(user_ids) || user_ids.length === 0) {
        res.status(400).json({ code: 400, message: '请选择要分配的用户' });
        return;
    }
    for (const uid of user_ids) {
        await db_1.default.execute({
            sql: 'UPDATE users SET school_id = ?, department_id = ? WHERE id = ?',
            args: [school_id || null, department_id || null, uid]
        });
    }
    res.json({ code: 200, message: `已将 ${user_ids.length} 名用户分配到指定学校/院系` });
};
exports.batchAssignUsers = batchAssignUsers;
// ==================== 院系班级管理 ====================
// 管理员：获取某院系下的所有班级及成员
const getDeptClasses = async (req, res) => {
    const { dept_id } = req.params;
    // 该院系下的用户所在班级（学生或老师）
    const classes = (await db_1.default.execute({
        sql: `SELECT DISTINCT c.id, c.name, c.description, c.invite_code, c.school_id,
            u.real_name as creator_name,
            (SELECT COUNT(*) FROM class_students cs2 WHERE cs2.class_id = c.id) as student_count,
            (SELECT COUNT(*) FROM class_teachers ct2 WHERE ct2.class_id = c.id) as teacher_count
          FROM classes c
          LEFT JOIN users u ON c.created_by = u.id
          WHERE c.school_id = (SELECT school_id FROM departments WHERE id = ?)
          ORDER BY c.created_at DESC`,
        args: [dept_id]
    })).rows;
    // 每个班级的学生和老师详情
    const result = [];
    for (const cls of classes) {
        const students = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.status, u.avatar,
              d.name as department_name, cs.joined_at
            FROM users u
            JOIN class_students cs ON u.id = cs.student_id AND cs.class_id = ?
            LEFT JOIN departments d ON u.department_id = d.id
            ORDER BY cs.joined_at DESC`,
            args: [cls.id]
        })).rows;
        const teachers = (await db_1.default.execute({
            sql: `SELECT u.id, u.username, u.real_name, u.status, u.avatar,
              d.name as department_name, ct.created_at as assigned_at
            FROM users u
            JOIN class_teachers ct ON u.id = ct.teacher_id AND ct.class_id = ?
            LEFT JOIN departments d ON u.department_id = d.id
            ORDER BY ct.created_at DESC`,
            args: [cls.id]
        })).rows;
        result.push({ ...cls, students, teachers });
    }
    res.json({ code: 200, data: result });
};
exports.getDeptClasses = getDeptClasses;
// 管理员：从班级移除学生
const removeStudentFromClass = async (req, res) => {
    const { class_id, student_id } = req.params;
    await db_1.default.execute({
        sql: 'DELETE FROM class_students WHERE class_id = ? AND student_id = ?',
        args: [class_id, student_id]
    });
    res.json({ code: 200, message: '已移除学生' });
};
exports.removeStudentFromClass = removeStudentFromClass;
// 管理员：从班级移除老师
const removeTeacherFromClass = async (req, res) => {
    const { class_id, teacher_id } = req.params;
    await db_1.default.execute({
        sql: 'DELETE FROM class_teachers WHERE class_id = ? AND teacher_id = ?',
        args: [class_id, teacher_id]
    });
    res.json({ code: 200, message: '已移除老师' });
};
exports.removeTeacherFromClass = removeTeacherFromClass;
