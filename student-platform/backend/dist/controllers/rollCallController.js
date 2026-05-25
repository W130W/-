"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDirectionStudentCount = exports.getAbsenceStats = exports.getRollCallDetail = exports.getRollCalls = exports.submitRollCall = exports.updateRollCallRecord = exports.createRollCall = void 0;
const db_1 = __importDefault(require("../database/db"));
async function getDirectionStudents(teacherId) {
    const teacher = (await db_1.default.execute({ sql: 'SELECT direction FROM users WHERE id = ?', args: [teacherId] })).rows[0];
    if (!teacher?.direction)
        return { students: [], direction: null };
    const zone = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [teacher.direction] })).rows[0];
    if (!zone)
        return { students: [], direction: teacher.direction };
    const students = (await db_1.default.execute({
        sql: `SELECT u.id, u.real_name, u.username FROM users u
          JOIN student_zones sz ON u.id = sz.student_id
          WHERE sz.zone_id = ? AND u.role = 'student' AND u.status = 'active'`,
        args: [zone.id]
    })).rows;
    return { students, direction: teacher.direction };
}
const createRollCall = async (req, res) => {
    const { title, warning_threshold, count } = req.body;
    if (!title) {
        res.status(400).json({ code: 400, message: '标题不能为空' });
        return;
    }
    const { students: allStudents, direction } = await getDirectionStudents(req.user.id);
    if (allStudents.length === 0) {
        res.status(400).json({ code: 400, message: '您的方向下暂无学生' });
        return;
    }
    const shuffled = [...allStudents].sort(() => Math.random() - 0.5);
    const selectedCount = count && count > 0 && count < allStudents.length ? count : allStudents.length;
    const selected = shuffled.slice(0, selectedCount);
    const result = await db_1.default.execute({
        sql: 'INSERT INTO roll_calls (class_id, title, created_by, warning_threshold) VALUES (?, ?, ?, ?)',
        args: [0, title, req.user.id, warning_threshold || 3]
    });
    const rollCallId = Number(result.lastInsertRowid);
    for (const s of selected) {
        await db_1.default.execute({
            sql: 'INSERT INTO roll_call_records (roll_call_id, student_id, status) VALUES (?, ?, ?)',
            args: [rollCallId, s.id, 'absent']
        });
    }
    const studentList = await db_1.default.execute({
        sql: `SELECT rcr.id as record_id, rcr.student_id, rcr.status, u.real_name, u.username
          FROM roll_call_records rcr JOIN users u ON rcr.student_id = u.id
          WHERE rcr.roll_call_id = ?`,
        args: [rollCallId]
    });
    res.status(201).json({
        code: 201,
        message: `点名发起成功，共 ${selected.length} 人${count && count < allStudents.length ? `（随机抽取 ${count}/${allStudents.length} 人）` : ''}`,
        data: { id: rollCallId, students: studentList.rows, total_count: allStudents.length, selected_count: selected.length, direction }
    });
};
exports.createRollCall = createRollCall;
async function checkAbsenceAndNotify(student_id, teacher_id) {
    const absentCount = (await db_1.default.execute({
        sql: `SELECT COUNT(*) as c FROM roll_call_records rcr
          JOIN roll_calls rc ON rcr.roll_call_id = rc.id
          WHERE rcr.student_id = ? AND rc.created_by = ? AND rcr.status = 'absent'`,
        args: [student_id, teacher_id]
    })).rows[0];
    const count = absentCount.c;
    const studentInfo = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [student_id] })).rows[0];
    if (count >= 5) {
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)', args: [student_id, '挂科通知', `你已累计缺勤 ${count} 次，已达到挂科标准（5次），该科目已挂科`, 'system'] });
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)', args: [teacher_id, '学生挂科通知', `学生「${studentInfo?.real_name}」已累计缺勤 ${count} 次，已挂科`, 'system'] });
    }
    else if (count >= 3) {
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)', args: [student_id, '缺勤预警', `你已累计缺勤 ${count} 次，请注意出勤情况，达到5次将挂科`, 'system'] });
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)', args: [teacher_id, '学生缺勤预警', `学生「${studentInfo?.real_name}」已累计缺勤 ${count} 次，达到5次将挂科`, 'system'] });
    }
}
const updateRollCallRecord = async (req, res) => {
    const { roll_call_id, student_id, status, note } = req.body;
    if (!['present', 'absent', 'late'].includes(status)) {
        res.status(400).json({ code: 400, message: '无效的状态值' });
        return;
    }
    await db_1.default.execute({ sql: 'UPDATE roll_call_records SET status = ?, note = ? WHERE roll_call_id = ? AND student_id = ?', args: [status, note || null, roll_call_id, student_id] });
    if (status === 'absent') {
        const rollCall = (await db_1.default.execute({ sql: 'SELECT created_by FROM roll_calls WHERE id = ?', args: [roll_call_id] })).rows[0];
        if (rollCall)
            await checkAbsenceAndNotify(student_id, rollCall.created_by);
    }
    res.json({ code: 200, message: '点名记录已更新' });
};
exports.updateRollCallRecord = updateRollCallRecord;
const submitRollCall = async (req, res) => {
    const { roll_call_id, records } = req.body;
    if (!roll_call_id || !Array.isArray(records)) {
        res.status(400).json({ code: 400, message: '参数错误' });
        return;
    }
    const rollCall = (await db_1.default.execute({ sql: 'SELECT * FROM roll_calls WHERE id = ?', args: [roll_call_id] })).rows[0];
    if (!rollCall) {
        res.status(404).json({ code: 404, message: '点名记录不存在' });
        return;
    }
    for (const r of records) {
        await db_1.default.execute({ sql: 'UPDATE roll_call_records SET status = ?, note = ? WHERE roll_call_id = ? AND student_id = ?', args: [r.status, r.note || null, roll_call_id, r.student_id] });
    }
    const absentStudents = records.filter((r) => r.status === 'absent');
    for (const r of absentStudents) {
        await checkAbsenceAndNotify(r.student_id, rollCall.created_by);
    }
    res.json({ code: 200, message: '点名结果已提交' });
};
exports.submitRollCall = submitRollCall;
const getRollCalls = async (req, res) => {
    if (req.user.role === 'student') {
        const result = await db_1.default.execute({
            sql: `SELECT rc.*, rcr.status as my_status
            FROM roll_calls rc
            LEFT JOIN roll_call_records rcr ON rc.id = rcr.roll_call_id AND rcr.student_id = ?
            WHERE rc.id IN (SELECT roll_call_id FROM roll_call_records WHERE student_id = ?)
            ORDER BY rc.called_at DESC`,
            args: [req.user.id, req.user.id]
        });
        res.json({ code: 200, data: result.rows });
    }
    else {
        const result = await db_1.default.execute({
            sql: `SELECT rc.*,
              (SELECT COUNT(*) FROM roll_call_records WHERE roll_call_id = rc.id AND status = 'present') as present_count,
              (SELECT COUNT(*) FROM roll_call_records WHERE roll_call_id = rc.id AND status = 'absent') as absent_count,
              (SELECT COUNT(*) FROM roll_call_records WHERE roll_call_id = rc.id) as total_count
            FROM roll_calls rc
            WHERE rc.created_by = ?
            ORDER BY rc.called_at DESC`,
            args: [req.user.id]
        });
        res.json({ code: 200, data: result.rows });
    }
};
exports.getRollCalls = getRollCalls;
const getRollCallDetail = async (req, res) => {
    const { id } = req.params;
    const rollCall = (await db_1.default.execute({ sql: 'SELECT * FROM roll_calls WHERE id = ?', args: [id] })).rows[0];
    if (!rollCall) {
        res.status(404).json({ code: 404, message: '点名记录不存在' });
        return;
    }
    const records = await db_1.default.execute({
        sql: 'SELECT rcr.*, u.real_name, u.username FROM roll_call_records rcr JOIN users u ON rcr.student_id = u.id WHERE rcr.roll_call_id = ? ORDER BY rcr.status',
        args: [id]
    });
    res.json({ code: 200, data: { rollCall, records: records.rows } });
};
exports.getRollCallDetail = getRollCallDetail;
const getAbsenceStats = async (req, res) => {
    const teacherId = req.user.id;
    const { students } = await getDirectionStudents(teacherId);
    if (students.length === 0) {
        res.json({ code: 200, data: [] });
        return;
    }
    const studentIds = students.map((s) => s.id);
    const placeholders = studentIds.map(() => '?').join(',');
    const result = await db_1.default.execute({
        sql: `SELECT u.id, u.real_name, u.username,
            COUNT(CASE WHEN rcr.status = 'absent' THEN 1 END) as absent_count,
            COUNT(CASE WHEN rcr.status = 'present' THEN 1 END) as present_count,
            COUNT(CASE WHEN rcr.status = 'late' THEN 1 END) as late_count,
            COUNT(rcr.id) as total_count
          FROM users u
          LEFT JOIN roll_call_records rcr ON u.id = rcr.student_id
            AND rcr.roll_call_id IN (SELECT id FROM roll_calls WHERE created_by = ?)
          WHERE u.id IN (${placeholders})
          GROUP BY u.id, u.real_name, u.username
          ORDER BY absent_count DESC`,
        args: [teacherId, ...studentIds]
    });
    res.json({ code: 200, data: result.rows });
};
exports.getAbsenceStats = getAbsenceStats;
const getDirectionStudentCount = async (req, res) => {
    const { students, direction } = await getDirectionStudents(req.user.id);
    res.json({ code: 200, data: { count: students.length, direction } });
};
exports.getDirectionStudentCount = getDirectionStudentCount;
