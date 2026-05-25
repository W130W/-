"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.approveScoreCorrection = exports.getScoreCorrections = exports.exportScores = exports.importScores = exports.updateScore = exports.getDepartmentExams = exports.getDepartmentScores = void 0;
const db_1 = __importDefault(require("../database/db"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// 获取本系所有课程成绩
const getDepartmentScores = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const { page = 1, pageSize = 20, exam_id = '', class_id = '', student_id = '' } = req.query;
        let query = `
      SELECT es.*, e.title as exam_title, e.course_name, u.real_name as student_name, u.direction, c.name as class_name
      FROM exam_scores es
      JOIN exams e ON es.exam_id = e.id
      JOIN users u ON es.student_id = u.id
      LEFT JOIN classes c ON e.class_id = c.id
      WHERE u.department_id = ?
    `;
        const params = [departmentId];
        if (exam_id) {
            query += " AND es.exam_id = ?";
            params.push(exam_id);
        }
        if (class_id) {
            query += " AND e.class_id = ?";
            params.push(class_id);
        }
        if (student_id) {
            query += " AND es.student_id = ?";
            params.push(student_id);
        }
        query += " ORDER BY e.created_at DESC, es.created_at DESC LIMIT ? OFFSET ?";
        params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));
        const result = await db_1.default.execute(query, params);
        const scores = result.rows || [];
        const countQuery = `
      SELECT COUNT(*) as total FROM exam_scores es
      JOIN exams e ON es.exam_id = e.id
      JOIN users u ON es.student_id = u.id
      WHERE u.department_id = ?
    `;
        const countResult = await db_1.default.execute(countQuery, [departmentId]);
        const total = countResult.rows?.[0]?.total || 0;
        res.json({ success: true, data: { list: scores, total } });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取成绩失败' });
    }
};
exports.getDepartmentScores = getDepartmentScores;
// 获取本系考试列表
const getDepartmentExams = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const result = await db_1.default.execute(`SELECT e.*, c.name as class_name FROM exams e
       LEFT JOIN classes c ON e.class_id = c.id
       WHERE e.department_id = ? ORDER BY e.created_at DESC`, [departmentId]);
        res.json({ success: true, data: result.rows || [] });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取考试列表失败' });
    }
};
exports.getDepartmentExams = getDepartmentExams;
// 更新成绩
const updateScore = async (req, res) => {
    try {
        const { id } = req.params;
        const { score, feedback } = req.body;
        await db_1.default.execute(`UPDATE exam_scores SET score = ?, feedback = ?, graded_at = datetime('now','localtime') WHERE id = ?`, [score, feedback || null, id]);
        res.json({ success: true, message: '成绩已更新' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '更新失败' });
    }
};
exports.updateScore = updateScore;
// 批量导入成绩
const importScores = async (req, res) => {
    try {
        const { exam_id, scores } = req.body;
        for (const item of scores) {
            await db_1.default.execute(`UPDATE exam_scores SET score = ?, feedback = ?, graded_at = datetime('now','localtime') 
         WHERE exam_id = ? AND student_id = ?`, [item.score, item.feedback || null, exam_id, item.student_id]);
        }
        res.json({ success: true, message: '批量导入成功' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '批量导入失败' });
    }
};
exports.importScores = importScores;
// 导出成绩
const exportScores = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const { exam_id } = req.query;
        let query = `
      SELECT u.student_id, u.real_name as student_name, u.direction, c.name as class_name,
             e.title as exam_title, e.course_name, es.score, es.feedback, es.submitted_at
      FROM exam_scores es
      JOIN exams e ON es.exam_id = e.id
      JOIN users u ON es.student_id = u.id
      LEFT JOIN classes c ON e.class_id = c.id
      WHERE u.department_id = ?
    `;
        const params = [departmentId];
        if (exam_id) {
            query += " AND es.exam_id = ?";
            params.push(exam_id);
        }
        const result = await db_1.default.execute(query, params);
        const scores = result.rows || [];
        // 生成CSV内容
        let csv = '学号,姓名,学习方向,班级,考试名称,课程名称,成绩,评语,提交时间\n';
        for (const row of scores) {
            csv += `"${row.student_id || ''}","${row.student_name || ''}","${row.direction || ''}",`;
            csv += `"${row.class_name || ''}","${row.exam_title || ''}","${row.course_name || ''}",`;
            csv += `"${row.score || ''}","${row.feedback || ''}","${row.submitted_at || ''}"\n`;
        }
        // 保存文件
        const filename = `scores_export_${Date.now()}.csv`;
        const filepath = path_1.default.join(__dirname, '..', '..', 'uploads', filename);
        fs_1.default.writeFileSync(filepath, csv, { encoding: 'utf-8' });
        res.json({ success: true, data: { filename, downloadUrl: `/api/download/${filename}` } });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '导出失败' });
    }
};
exports.exportScores = exportScores;
// 获取成绩修正申请列表
const getScoreCorrections = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const { page = 1, pageSize = 20, status = '' } = req.query;
        let query = `
      SELECT sc.*, u.real_name as student_name, u.direction, e.title as exam_title, e.course_name,
             approver.real_name as approver_name
      FROM score_corrections sc
      JOIN users u ON sc.student_id = u.id
      JOIN exams e ON sc.exam_id = e.id
      LEFT JOIN users approver ON sc.approved_by = approver.id
      WHERE u.department_id = ?
    `;
        const params = [departmentId];
        if (status) {
            query += " AND sc.status = ?";
            params.push(status);
        }
        query += " ORDER BY sc.created_at DESC LIMIT ? OFFSET ?";
        params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));
        const result = await db_1.default.execute(query, params);
        const corrections = result.rows || [];
        const countQuery = `
      SELECT COUNT(*) as total FROM score_corrections sc
      JOIN users u ON sc.student_id = u.id
      WHERE u.department_id = ? ${status ? 'AND sc.status = ?' : ''}
    `;
        const countParams = status ? [departmentId, status] : [departmentId];
        const countResult = await db_1.default.execute(countQuery, countParams);
        const total = countResult.rows?.[0]?.total || 0;
        res.json({ success: true, data: { list: corrections, total } });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取修正申请失败' });
    }
};
exports.getScoreCorrections = getScoreCorrections;
// 审批成绩修正申请
const approveScoreCorrection = async (req, res) => {
    try {
        const { id } = req.params;
        const { approved, comment } = req.body;
        // 获取修正申请详情
        const result = await db_1.default.execute(`SELECT * FROM score_corrections WHERE id = ?`, [id]);
        const correction = result.rows?.[0];
        if (!correction) {
            res.status(404).json({ success: false, message: '申请不存在' });
            return;
        }
        const status = approved ? 'approved' : 'rejected';
        await db_1.default.execute(`UPDATE score_corrections SET status = ?, approved_by = ?, approved_at = datetime('now','localtime'), comment = ? WHERE id = ?`, [status, req.user?.id, comment || null, id]);
        // 如果批准，更新成绩
        if (approved) {
            await db_1.default.execute(`UPDATE exam_scores SET score = ? WHERE id = ?`, [correction.requested_score, correction.exam_score_id]);
        }
        res.json({ success: true, message: approved ? '已批准并更新成绩' : '已拒绝' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '审批失败' });
    }
};
exports.approveScoreCorrection = approveScoreCorrection;
