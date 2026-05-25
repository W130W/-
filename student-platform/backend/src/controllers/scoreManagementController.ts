import { Response } from 'express';
import db from '../database/db';
import { AuthRequest } from '../middleware/auth';
import path from 'path';
import fs from 'fs';

// 获取本系所有课程成绩
export const getDepartmentScores = async (req: AuthRequest, res: Response): Promise<void> => {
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
    const params: any[] = [departmentId];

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

    const result = await db.execute(query, params);
    const scores = result.rows || [];

    const countQuery = `
      SELECT COUNT(*) as total FROM exam_scores es
      JOIN exams e ON es.exam_id = e.id
      JOIN users u ON es.student_id = u.id
      WHERE u.department_id = ?
    `;
    const countResult = await db.execute(countQuery, [departmentId]);
    const total = (countResult.rows?.[0] as any)?.total || 0;

    res.json({ success: true, data: { list: scores, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取成绩失败' });
  }
};

// 获取本系考试列表
export const getDepartmentExams = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;

    const result = await db.execute(
      `SELECT e.*, c.name as class_name FROM exams e
       LEFT JOIN classes c ON e.class_id = c.id
       WHERE e.department_id = ? ORDER BY e.created_at DESC`,
      [departmentId]
    );

    res.json({ success: true, data: result.rows || [] });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取考试列表失败' });
  }
};

// 更新成绩
export const updateScore = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { score, feedback } = req.body;

    await db.execute(
      `UPDATE exam_scores SET score = ?, feedback = ?, graded_at = datetime('now','localtime') WHERE id = ?`,
      [score, feedback || null, id]
    );

    res.json({ success: true, message: '成绩已更新' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新失败' });
  }
};

// 批量导入成绩
export const importScores = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { exam_id, scores } = req.body;

    for (const item of scores) {
      await db.execute(
        `UPDATE exam_scores SET score = ?, feedback = ?, graded_at = datetime('now','localtime') 
         WHERE exam_id = ? AND student_id = ?`,
        [item.score, item.feedback || null, exam_id, item.student_id]
      );
    }

    res.json({ success: true, message: '批量导入成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '批量导入失败' });
  }
};

// 导出成绩
export const exportScores = async (req: AuthRequest, res: Response): Promise<void> => {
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
    const params: any[] = [departmentId];

    if (exam_id) {
      query += " AND es.exam_id = ?";
      params.push(exam_id);
    }

    const result = await db.execute(query, params);
    const scores = result.rows || [];

    // 生成CSV内容
    let csv = '学号,姓名,学习方向,班级,考试名称,课程名称,成绩,评语,提交时间\n';
    for (const row of scores as any[]) {
      csv += `"${row.student_id || ''}","${row.student_name || ''}","${row.direction || ''}",`;
      csv += `"${row.class_name || ''}","${row.exam_title || ''}","${row.course_name || ''}",`;
      csv += `"${row.score || ''}","${row.feedback || ''}","${row.submitted_at || ''}"\n`;
    }

    // 保存文件
    const filename = `scores_export_${Date.now()}.csv`;
    const filepath = path.join(__dirname, '..', '..', 'uploads', filename);
    fs.writeFileSync(filepath, csv, { encoding: 'utf-8' });

    res.json({ success: true, data: { filename, downloadUrl: `/api/download/${filename}` } });
  } catch (error) {
    res.status(500).json({ success: false, message: '导出失败' });
  }
};

// 获取成绩修正申请列表
export const getScoreCorrections = async (req: AuthRequest, res: Response): Promise<void> => {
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
    const params: any[] = [departmentId];

    if (status) {
      query += " AND sc.status = ?";
      params.push(status);
    }

    query += " ORDER BY sc.created_at DESC LIMIT ? OFFSET ?";
    params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));

    const result = await db.execute(query, params);
    const corrections = result.rows || [];

    const countQuery = `
      SELECT COUNT(*) as total FROM score_corrections sc
      JOIN users u ON sc.student_id = u.id
      WHERE u.department_id = ? ${status ? 'AND sc.status = ?' : ''}
    `;
    const countParams: any[] = status ? [departmentId, status] : [departmentId];
    const countResult = await db.execute(countQuery, countParams);
    const total = (countResult.rows?.[0] as any)?.total || 0;

    res.json({ success: true, data: { list: corrections, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取修正申请失败' });
  }
};

// 审批成绩修正申请
export const approveScoreCorrection = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { approved, comment } = req.body;

    // 获取修正申请详情
    const result = await db.execute(`SELECT * FROM score_corrections WHERE id = ?`, [id]);
    const correction = (result.rows?.[0] as any);

    if (!correction) {
      res.status(404).json({ success: false, message: '申请不存在' });
      return;
    }

    const status = approved ? 'approved' : 'rejected';

    await db.execute(
      `UPDATE score_corrections SET status = ?, approved_by = ?, approved_at = datetime('now','localtime'), comment = ? WHERE id = ?`,
      [status, req.user?.id, comment || null, id]
    );

    // 如果批准，更新成绩
    if (approved) {
      await db.execute(
        `UPDATE exam_scores SET score = ? WHERE id = ?`,
        [correction.requested_score, correction.exam_score_id]
      );
    }

    res.json({ success: true, message: approved ? '已批准并更新成绩' : '已拒绝' });
  } catch (error) {
    res.status(500).json({ success: false, message: '审批失败' });
  }
};
