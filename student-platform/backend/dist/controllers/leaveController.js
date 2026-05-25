"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelLeave = exports.getLeaves = exports.getStudentLeavesForTeacher = exports.returnFromLeave = exports.approveLeave = exports.applyLeave = void 0;
const db_1 = __importDefault(require("../database/db"));
// 申请请假（学生和老师都可以使用）
const applyLeave = async (req, res) => {
    const { class_id, reason, leave_type, start_time, end_time } = req.body;
    if (!reason || !start_time || !end_time) {
        res.status(400).json({ code: 400, message: '请假原因和时间不能为空' });
        return;
    }
    if (new Date(start_time) >= new Date(end_time)) {
        res.status(400).json({ code: 400, message: '结束时间必须晚于开始时间' });
        return;
    }
    const user = (await db_1.default.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    const applicantType = user.role === 'student' ? 'student' : 'teacher';
    const result = await db_1.default.execute({
        sql: 'INSERT INTO leave_requests (applicant_id, applicant_type, class_id, reason, leave_type, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?, ?)',
        args: [req.user.id, applicantType, class_id || null, reason, leave_type || 'personal', start_time, end_time]
    });
    const leaveId = Number(result.lastInsertRowid);
    // 根据申请人类型发送通知
    if (applicantType === 'student') {
        // 学生请假：通知班级老师审批
        if (class_id) {
            const teachers = (await db_1.default.execute({ sql: 'SELECT teacher_id FROM class_teachers WHERE class_id = ?', args: [class_id] })).rows;
            const student = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
            for (const t of teachers) {
                await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [t.teacher_id, '学生请假申请', `学生「${student?.real_name}」申请请假，请及时审批`, 'system', leaveId] });
            }
        }
    }
    else {
        // 老师请假：通知系主任审批
        const departmentId = user.department_id;
        if (departmentId) {
            const deptHeads = (await db_1.default.execute({ sql: 'SELECT id, real_name FROM users WHERE role = ? AND department_id = ?', args: ['department_head', departmentId] })).rows;
            const teacher = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
            for (const dh of deptHeads) {
                await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [dh.id, '老师请假申请', `老师「${teacher?.real_name}」申请请假，请及时审批`, 'system', leaveId] });
            }
        }
    }
    res.status(201).json({ code: 201, message: '请假申请已提交，等待审批', data: { id: leaveId } });
};
exports.applyLeave = applyLeave;
// 审批请假（老师审批学生，系主任审批老师）
const approveLeave = async (req, res) => {
    const { id } = req.params;
    const { approved, note } = req.body;
    const leave = (await db_1.default.execute({ sql: 'SELECT * FROM leave_requests WHERE id = ?', args: [id] })).rows[0];
    if (!leave) {
        res.status(404).json({ code: 404, message: '请假申请不存在' });
        return;
    }
    if (leave.status !== 'pending') {
        res.status(400).json({ code: 400, message: '该申请已处理' });
        return;
    }
    const user = (await db_1.default.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    // 验证权限
    if (leave.applicant_type === 'student') {
        // 老师可以审批学生请假
        if (user.role !== 'teacher') {
            res.status(403).json({ code: 403, message: '只有老师可以审批学生请假' });
            return;
        }
    }
    else {
        // 系主任可以审批老师请假
        if (user.role !== 'department_head') {
            res.status(403).json({ code: 403, message: '只有系主任可以审批老师请假' });
            return;
        }
        // 系主任只能审批本院系的老师
        const applicant = (await db_1.default.execute({ sql: 'SELECT department_id FROM users WHERE id = ?', args: [leave.applicant_id] })).rows[0];
        if (applicant.department_id !== user.department_id) {
            res.status(403).json({ code: 403, message: '只能审批本院系老师的请假申请' });
            return;
        }
    }
    const newStatus = approved ? 'approved' : 'rejected';
    await db_1.default.execute({
        sql: "UPDATE leave_requests SET status = ?, approver_id = ?, approver_note = ?, approver_at = datetime('now','localtime') WHERE id = ?",
        args: [newStatus, req.user.id, note || null, id]
    });
    // 通知申请人
    const applicantInfo = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [leave.applicant_id] })).rows[0];
    const approverInfo = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    const msg = approved
        ? `你的请假申请已通过${leave.applicant_type === 'student' ? '老师' : '系主任'}审批，请假生效${note ? `，备注：${note}` : ''}`
        : `你的请假申请被${leave.applicant_type === 'student' ? '老师' : '系主任'}驳回${note ? `，原因：${note}` : ''}`;
    await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [leave.applicant_id, '请假审批结果', msg, 'system', id] });
    res.json({ code: 200, message: approved ? '已通过审批，请假生效' : '已驳回申请' });
};
exports.approveLeave = approveLeave;
// 销假（返校）
const returnFromLeave = async (req, res) => {
    const { id } = req.params;
    const leave = (await db_1.default.execute({ sql: 'SELECT * FROM leave_requests WHERE id = ? AND applicant_id = ?', args: [id, req.user.id] })).rows[0];
    if (!leave) {
        res.status(404).json({ code: 404, message: '请假记录不存在' });
        return;
    }
    if (leave.status !== 'approved') {
        res.status(400).json({ code: 400, message: '请假未完成审批，无需销假' });
        return;
    }
    if (leave.return_at) {
        res.status(400).json({ code: 400, message: '已完成销假' });
        return;
    }
    await db_1.default.execute({ sql: "UPDATE leave_requests SET return_at = datetime('now','localtime') WHERE id = ?", args: [id] });
    // 通知审批人申请人已返校
    const applicant = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    if (leave.approver_id) {
        const approverRole = leave.applicant_type === 'student' ? '老师' : '系主任';
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)', args: [leave.approver_id, `${leave.applicant_type === 'student' ? '学生' : '老师'}已返校`, `${leave.applicant_type === 'student' ? '学生' : '老师'}「${applicant?.real_name}」已销假返校`, 'system'] });
    }
    res.json({ code: 200, message: '销假成功，欢迎返校' });
};
exports.returnFromLeave = returnFromLeave;
// 获取老师班级学生请假记录（用于审批）
const getStudentLeavesForTeacher = async (req, res) => {
    const { status } = req.query;
    let sql = `SELECT lr.*, u.real_name as applicant_name, u.username, c.name as class_name
             FROM leave_requests lr 
             LEFT JOIN users u ON lr.applicant_id = u.id 
             LEFT JOIN classes c ON lr.class_id = c.id
             WHERE lr.applicant_type = 'student' 
               AND lr.class_id IN (SELECT class_id FROM class_teachers WHERE teacher_id = ?)`;
    const args = [req.user.id];
    if (status) {
        sql += ' AND lr.status = ?';
        args.push(status);
    }
    sql += ' ORDER BY lr.created_at DESC';
    const result = await db_1.default.execute({ sql, args });
    res.json({ code: 200, data: result.rows });
};
exports.getStudentLeavesForTeacher = getStudentLeavesForTeacher;
// 获取请假列表
const getLeaves = async (req, res) => {
    const { status, class_id } = req.query;
    let sql = '';
    const args = [];
    if (req.user.role === 'student') {
        // 学生：查看自己的请假记录
        sql = `SELECT lr.*, c.name as class_name 
           FROM leave_requests lr LEFT JOIN classes c ON lr.class_id = c.id 
           WHERE lr.applicant_id = ? AND lr.applicant_type = 'student'`;
        args.push(req.user.id);
        if (status) {
            sql += ' AND lr.status = ?';
            args.push(status);
        }
        sql += ' ORDER BY lr.created_at DESC';
    }
    else if (req.user.role === 'teacher') {
        // 老师：查看自己的请假记录 + 自己班级学生的请假记录
        sql = `SELECT lr.*, u.real_name as applicant_name, u.username, c.name as class_name
           FROM leave_requests lr 
           LEFT JOIN users u ON lr.applicant_id = u.id 
           LEFT JOIN classes c ON lr.class_id = c.id
           WHERE (lr.applicant_id = ? AND lr.applicant_type = 'teacher')
              OR (lr.applicant_type = 'student' AND lr.class_id IN (SELECT class_id FROM class_teachers WHERE teacher_id = ?))`;
        args.push(req.user.id, req.user.id);
        if (status) {
            sql += ' AND lr.status = ?';
            args.push(status);
        }
        sql += ' ORDER BY lr.created_at DESC';
    }
    else if (req.user.role === 'department_head') {
        // 系主任：查看本院系老师的请假记录
        const user = (await db_1.default.execute({ sql: 'SELECT department_id FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
        sql = `SELECT lr.*, u.real_name as applicant_name, u.username
           FROM leave_requests lr 
           JOIN users u ON lr.applicant_id = u.id 
           WHERE lr.applicant_type = 'teacher' 
             AND u.department_id = ?`;
        args.push(user.department_id);
        if (status) {
            sql += ' AND lr.status = ?';
            args.push(status);
        }
        sql += ' ORDER BY lr.created_at DESC';
    }
    else {
        // 管理员：查看所有请假记录
        sql = `SELECT lr.*, u.real_name as applicant_name, u.username, c.name as class_name
           FROM leave_requests lr 
           JOIN users u ON lr.applicant_id = u.id 
           LEFT JOIN classes c ON lr.class_id = c.id 
           WHERE 1=1`;
        if (status) {
            sql += ' AND lr.status = ?';
            args.push(status);
        }
        if (class_id) {
            sql += ' AND lr.class_id = ?';
            args.push(class_id);
        }
        sql += ' ORDER BY lr.created_at DESC';
    }
    const result = await db_1.default.execute({ sql, args });
    res.json({ code: 200, data: result.rows });
};
exports.getLeaves = getLeaves;
// 撤销请假（申请人）
const cancelLeave = async (req, res) => {
    const { id } = req.params;
    const leave = (await db_1.default.execute({ sql: 'SELECT * FROM leave_requests WHERE id = ? AND applicant_id = ?', args: [id, req.user.id] })).rows[0];
    if (!leave) {
        res.status(404).json({ code: 404, message: '请假记录不存在' });
        return;
    }
    if (!['pending'].includes(leave.status)) {
        res.status(400).json({ code: 400, message: '该状态下无法撤销，请假已审批通过' });
        return;
    }
    await db_1.default.execute({ sql: "UPDATE leave_requests SET status = 'cancelled' WHERE id = ?", args: [id] });
    res.json({ code: 200, message: '请假申请已撤销' });
};
exports.cancelLeave = cancelLeave;
