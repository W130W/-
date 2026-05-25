import { Response } from 'express';
import path from 'path';
import fs from 'fs';
import db from '../database/db';
import { AuthRequest } from '../middleware/auth';

function getStoredFilename(f: Express.Multer.File): string {
  const ext = path.extname(f.originalname);
  const baseName = path.basename(f.path);
  const newName = baseName + ext;
  const oldPath = f.path;
  const newPath = oldPath + ext;
  try {
    fs.renameSync(oldPath, newPath);
  } catch (e) {}
  return newName;
}

export const createAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  const { title, description, start_time, deadline, questions } = req.body;
  if (!title || !deadline) { res.status(400).json({ code: 400, message: '标题、截止时间均为必填项' }); return; }
  if (new Date(deadline) <= new Date()) { res.status(400).json({ code: 400, message: '截止时间必须是未来的有效时间' }); return; }
  if (start_time && deadline && new Date(start_time) >= new Date(deadline)) {
    res.status(400).json({ code: 400, message: '开始时间必须早于截止时间' }); return;
  }

  let zone_id: number | null = null;
  if (req.user?.direction) {
    const zoneRow = (await db.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [req.user.direction] })).rows[0] as any;
    zone_id = zoneRow?.id || null;
  }

  const files = req.files as Express.Multer.File[] | undefined;
  const attachmentList = files ? files.map(f => getStoredFilename(f)) : [];
  const attachmentsJson = attachmentList.length > 0 ? JSON.stringify(attachmentList) : null;

  const result = await db.execute({
    sql: 'INSERT INTO assignments (title, description, zone_id, created_by, start_time, deadline, attachments) VALUES (?, ?, ?, ?, ?, ?, ?)',
    args: [title, description || null, zone_id, req.user!.id, start_time || null, deadline, attachmentsJson]
  });
  const assignmentId = Number(result.lastInsertRowid);

  const parsedQuestions = questions ? (typeof questions === 'string' ? JSON.parse(questions) : questions) : [];
  if (parsedQuestions.length > 0) {
    for (let i = 0; i < parsedQuestions.length; i++) {
      const q = parsedQuestions[i];
      await db.execute({
        sql: 'INSERT INTO assignment_questions (assignment_id, question_type, title, options, correct_answer, score, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        args: [
          assignmentId,
          q.question_type || 'short_answer',
          q.title || '',
          q.options ? JSON.stringify(q.options) : null,
          q.correct_answer || null,
          Number(q.score) || 0,
          i
        ]
      });
    }
  }

  const notifySet = new Set<number>();
  if (zone_id) {
    const rows = (await db.execute({ sql: 'SELECT student_id FROM student_zones WHERE zone_id = ?', args: [zone_id] })).rows;
    rows.forEach((r: any) => notifySet.add(r.student_id));
  }
  for (const userId of notifySet) {
    await db.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [userId, '新作业发布', `老师发布了新作业：${title}，截止时间：${deadline}`, 'assignment', assignmentId] });
  }
  res.status(201).json({ code: 201, message: '作业发布成功', data: { id: assignmentId } });
};

export const getAssignments = async (req: AuthRequest, res: Response): Promise<void> => {
  const { keyword } = req.query;
  const kw = keyword ? `%${keyword}%` : null;
  let result;
  if (req.user!.role === 'student') {
    const args: any[] = [req.user!.id];
    if (kw) args.push(kw);
    let zoneFilter = '';
    if (req.user?.direction) {
      const zoneRow = (await db.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [req.user.direction] })).rows[0] as any;
      if (zoneRow) {
        zoneFilter = 'AND a.zone_id = ?';
        args.push(zoneRow.id);
      }
    }
    result = await db.execute({ sql: `SELECT a.*, u.real_name as teacher_name, z.name as zone_name, CASE WHEN datetime(a.deadline) < datetime('now','localtime') THEN 1 ELSE 0 END as is_expired, sub.id as submission_id, sub.content as my_content, sub.link_url as my_link, sub.file_path as my_file_path, sub.score as my_score, sub.feedback as my_feedback, sub.submitted_at as my_submitted_at, sub.is_late as my_is_late, sub.is_rejected as my_is_rejected, sub.reject_reason as my_reject_reason FROM assignments a JOIN users u ON a.created_by = u.id LEFT JOIN zones z ON a.zone_id = z.id LEFT JOIN assignment_submissions sub ON a.id = sub.assignment_id AND sub.student_id = ? WHERE a.status = 'active' ${zoneFilter} ${kw ? 'AND a.title LIKE ?' : ''} ORDER BY a.created_at DESC`, args });
  } else {
    const args: any[] = [req.user!.id];
    if (kw) args.push(kw);
    result = await db.execute({ sql: `SELECT a.*, z.name as zone_name, CASE WHEN datetime(a.deadline) < datetime('now','localtime') THEN 1 ELSE 0 END as is_expired, (SELECT COUNT(*) FROM assignment_submissions sub WHERE sub.assignment_id = a.id) as submission_count FROM assignments a LEFT JOIN zones z ON a.zone_id = z.id WHERE a.created_by = ? ${kw ? 'AND a.title LIKE ?' : ''} ORDER BY a.created_at DESC`, args });
  }
  res.json({ code: 200, data: result.rows });
};

export const getAssignmentDetail = async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await db.execute({ sql: `SELECT a.*, u.real_name as teacher_name, z.name as zone_name, CASE WHEN datetime(a.deadline) < datetime('now','localtime') THEN 1 ELSE 0 END as is_expired FROM assignments a JOIN users u ON a.created_by = u.id LEFT JOIN zones z ON a.zone_id = z.id WHERE a.id = ?`, args: [req.params.id] });
  if (result.rows.length === 0) { res.status(404).json({ code: 404, message: '作业不存在' }); return; }
  const assignment = result.rows[0] as any;

  const questions = await db.execute({
    sql: 'SELECT * FROM assignment_questions WHERE assignment_id = ? ORDER BY sort_order',
    args: [req.params.id]
  });
  const parsedQuestions = questions.rows.map((q: any) => ({
    ...q,
    options: q.options ? JSON.parse(q.options) : null
  }));

  let mySubmission = null;
  let myAnswers: any[] = [];
  if (req.user!.role === 'student') {
    const subResult = await db.execute({
      sql: 'SELECT * FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
      args: [req.params.id, req.user!.id]
    });
    mySubmission = subResult.rows[0] || null;
    if (mySubmission) {
      const rawPath = (mySubmission as any).file_path;
      (mySubmission as any).files = rawPath ? (rawPath.startsWith('[') ? JSON.parse(rawPath) : [rawPath]) : [];
    }

    const ansResult = await db.execute({
      sql: 'SELECT * FROM assignment_answers WHERE assignment_id = ? AND student_id = ?',
      args: [req.params.id, req.user!.id]
    });
    myAnswers = ansResult.rows as any[];
  }

  let studentAnswers: any[] = [];
  if (req.user!.role !== 'student') {
    const ansResult = await db.execute({
      sql: 'SELECT * FROM assignment_answers WHERE assignment_id = ?',
      args: [req.params.id]
    });
    studentAnswers = ansResult.rows as any[];
  }

  res.json({
    code: 200,
    data: {
      ...assignment,
      my_submission: mySubmission,
      questions: parsedQuestions,
      myAnswers,
      studentAnswers,
      attachments: assignment.attachments ? JSON.parse(assignment.attachments) : []
    }
  });
};

export const getAssignmentQuestions = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const assignment = (await db.execute({ sql: "SELECT * FROM assignments WHERE id = ? AND status = 'active'", args: [id] })).rows[0] as any;
  if (!assignment) { res.status(404).json({ code: 404, message: '作业不存在' }); return; }

  const questions = await db.execute({
    sql: 'SELECT id, assignment_id, question_type, title, options, score, sort_order FROM assignment_questions WHERE assignment_id = ? ORDER BY sort_order',
    args: [id]
  });
  const parsedQuestions = questions.rows.map((q: any) => ({
    ...q,
    options: q.options ? JSON.parse(q.options) : null
  }));

  const existingAnswers = await db.execute({
    sql: 'SELECT question_id, answer FROM assignment_answers WHERE assignment_id = ? AND student_id = ?',
    args: [id, req.user!.id]
  });

  res.json({
    code: 200,
    data: {
      questions: parsedQuestions,
      myAnswers: existingAnswers.rows,
      attachments: assignment.attachments ? JSON.parse(assignment.attachments) : []
    }
  });
};

export const submitAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  const { assignment_id, content, link_url, question_answers } = req.body;
  if (!assignment_id) { res.status(400).json({ code: 400, message: '作业ID不能为空' }); return; }

  const files = req.files as Express.Multer.File[] | undefined;
  const fileList = files ? files.map(f => getStoredFilename(f)) : [];
  const filesJson = fileList.length > 0 ? JSON.stringify(fileList) : null;

  const aResult = await db.execute({ sql: "SELECT * FROM assignments WHERE id = ? AND status = 'active'", args: [assignment_id] });
  if (aResult.rows.length === 0) { res.status(404).json({ code: 404, message: '作业不存在' }); return; }
  const assignment = aResult.rows[0] as any;
  if (assignment.start_time && new Date() < new Date(assignment.start_time)) {
    res.status(403).json({ code: 403, message: `作业尚未开始，开始时间：${assignment.start_time}` }); return;
  }
  if (new Date() > new Date(assignment.deadline)) { res.status(403).json({ code: 403, message: '已超过截止时间，无法提交' }); return; }

  if (!content && !link_url && !filesJson && !question_answers) {
    res.status(400).json({ code: 400, message: '提交内容不能为空' }); return;
  }

  await db.execute({
    sql: `INSERT INTO assignment_submissions (assignment_id, student_id, content, link_url, file_path, is_late, submitted_at) VALUES (?, ?, ?, ?, ?, 0, datetime('now','localtime')) ON CONFLICT(assignment_id, student_id) DO UPDATE SET content = excluded.content, link_url = excluded.link_url, file_path = excluded.file_path, is_late = 0, submitted_at = datetime('now','localtime'), score = NULL, feedback = NULL, reviewed_at = NULL, reviewed_by = NULL, is_rejected = 0, reject_reason = NULL`,
    args: [assignment_id, req.user!.id, content || null, link_url || null, filesJson]
  });

  if (question_answers) {
    const parsed = typeof question_answers === 'string' ? JSON.parse(question_answers) : question_answers;
    for (const qa of parsed) {
      if (qa.question_id && qa.answer !== undefined && qa.answer !== null && qa.answer !== '') {
        await db.execute({
          sql: `INSERT INTO assignment_answers (assignment_id, question_id, student_id, answer, submitted_at) VALUES (?, ?, ?, ?, datetime('now','localtime')) ON CONFLICT(assignment_id, question_id, student_id) DO UPDATE SET answer = excluded.answer, submitted_at = datetime('now','localtime')`,
          args: [assignment_id, qa.question_id, req.user!.id, String(qa.answer)]
        });
      }
    }
  }

  res.json({ code: 200, message: '提交成功' });
};

export const getSubmissions = async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await db.execute({ sql: 'SELECT sub.*, u.real_name, u.username FROM assignment_submissions sub JOIN users u ON sub.student_id = u.id WHERE sub.assignment_id = ? ORDER BY sub.submitted_at DESC', args: [req.params.assignment_id] });
  const rows = result.rows.map((r: any) => {
    const rawPath = r.file_path;
    return { ...r, files: rawPath ? (rawPath.startsWith('[') ? JSON.parse(rawPath) : [rawPath]) : [] };
  });
  res.json({ code: 200, data: rows });
};

export const rejectSubmission = async (req: AuthRequest, res: Response): Promise<void> => {
  const { submission_id } = req.params;
  const { reason } = req.body;

  const sub = (await db.execute({ sql: 'SELECT * FROM assignment_submissions WHERE id = ?', args: [submission_id] })).rows[0] as any;
  if (!sub) { res.status(404).json({ code: 404, message: '提交记录不存在' }); return; }

  await db.execute({
    sql: `UPDATE assignment_submissions SET is_rejected = 1, reject_reason = ?, score = NULL, feedback = NULL, reviewed_at = NULL, reviewed_by = NULL WHERE id = ?`,
    args: [reason || '请修改后重新提交', submission_id]
  });

  const assignment = (await db.execute({ sql: 'SELECT title FROM assignments WHERE id = ?', args: [sub.assignment_id] })).rows[0] as any;
  await db.execute({
    sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)',
    args: [sub.student_id, '作业被打回', `你的「${assignment?.title}」作业被打回，原因：${reason || '请修改后重新提交'}，请重新提交`, 'assignment', sub.assignment_id]
  });

  res.json({ code: 200, message: '已打回，学生可重新提交' });
};

export const gradeSubmission = async (req: AuthRequest, res: Response): Promise<void> => {
  const { score, feedback } = req.body;
  if (score === undefined || score === null) { res.status(400).json({ code: 400, message: '分数不能为空' }); return; }
  if (score < 0 || score > 100) { res.status(400).json({ code: 400, message: '分数必须在0-100之间' }); return; }
  const subResult = await db.execute({ sql: 'SELECT * FROM assignment_submissions WHERE id = ?', args: [req.params.submission_id] });
  if (subResult.rows.length === 0) { res.status(404).json({ code: 404, message: '提交记录不存在' }); return; }
  const sub = subResult.rows[0] as any;
  await db.execute({ sql: "UPDATE assignment_submissions SET score = ?, feedback = ?, reviewed_at = datetime('now','localtime'), reviewed_by = ? WHERE id = ?", args: [score, feedback || null, req.user!.id, req.params.submission_id] });
  await db.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [sub.student_id, '作业已批改', `你的作业已被批改，得分：${score}分${feedback ? `，评语：${feedback}` : ''}`, 'grade', sub.assignment_id] });
  res.json({ code: 200, message: '评分成功' });
};
