"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportGradeExcel = exports.triggerClassWarning = exports.getWarnings = exports.getExamQuestions = exports.submitAnswer = exports.batchGradeExam = exports.gradeExam = exports.getExamDetail = exports.getExams = exports.createExam = void 0;
exports.calcWarning = calcWarning;
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const db_1 = __importDefault(require("../database/db"));
const exceljs_1 = __importDefault(require("exceljs"));
function getStoredFilename(f) {
    const ext = path_1.default.extname(f.originalname);
    const baseName = path_1.default.basename(f.path);
    const newName = baseName + ext;
    const oldPath = f.path;
    const newPath = oldPath + ext;
    try {
        fs_1.default.renameSync(oldPath, newPath);
    }
    catch (e) { }
    return newName;
}
// 老师发布测验
const createExam = async (req, res) => {
    const { title, description, start_time, end_time, total_score, questions } = req.body;
    if (!title || !start_time || !end_time) {
        res.status(400).json({ code: 400, message: '标题、开始时间、结束时间均为必填项' });
        return;
    }
    if (new Date(start_time) >= new Date(end_time)) {
        res.status(400).json({ code: 400, message: '开始时间必须早于结束时间' });
        return;
    }
    let zone_id = null;
    if (req.user?.direction) {
        const zoneRow = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [req.user.direction] })).rows[0];
        zone_id = zoneRow?.id || null;
    }
    const calcTotal = questions && questions.length > 0
        ? questions.reduce((sum, q) => sum + (Number(q.score) || 0), 0)
        : (total_score || 100);
    const files = req.files;
    const attachmentList = files ? files.map(f => getStoredFilename(f)) : [];
    const attachmentsJson = attachmentList.length > 0 ? JSON.stringify(attachmentList) : null;
    const result = await db_1.default.execute({
        sql: 'INSERT INTO exams (title, description, zone_id, created_by, exam_date, start_time, end_time, total_score, attachments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        args: [title, description || null, zone_id, req.user.id, start_time, start_time, end_time, calcTotal, attachmentsJson]
    });
    const examId = Number(result.lastInsertRowid);
    if (questions && questions.length > 0) {
        const parsedQuestions = typeof questions === 'string' ? JSON.parse(questions) : questions;
        for (let i = 0; i < parsedQuestions.length; i++) {
            const q = parsedQuestions[i];
            await db_1.default.execute({
                sql: 'INSERT INTO exam_questions (exam_id, question_type, title, options, correct_answer, score, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
                args: [
                    examId,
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
    const notifySet = new Set();
    if (zone_id) {
        const rows = (await db_1.default.execute({ sql: 'SELECT student_id FROM student_zones WHERE zone_id = ?', args: [zone_id] })).rows;
        rows.forEach((r) => notifySet.add(r.student_id));
    }
    for (const userId of notifySet) {
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [userId, '新测验发布', `老师发布了新测验：${title}，开始时间：${start_time}，结束时间：${end_time}`, 'system', examId] });
    }
    res.status(201).json({ code: 201, message: '测验发布成功', data: { id: examId } });
};
exports.createExam = createExam;
// 获取测验列表
const getExams = async (req, res) => {
    let result;
    if (req.user.role === 'student') {
        const args = [req.user.id];
        let zoneFilter = '';
        if (req.user?.direction) {
            const zoneRow = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [req.user.direction] })).rows[0];
            if (zoneRow) {
                zoneFilter = 'AND e.zone_id = ?';
                args.push(zoneRow.id);
            }
        }
        result = await db_1.default.execute({
            sql: `SELECT e.*, u.real_name as teacher_name,
              es.score as my_score, es.feedback as my_feedback,
              es.submitted_at as my_submitted_at, es.is_locked as my_is_locked
            FROM exams e
            JOIN users u ON e.created_by = u.id
            LEFT JOIN exam_scores es ON e.id = es.exam_id AND es.student_id = ?
            WHERE e.status = 'active' ${zoneFilter}
            ORDER BY e.exam_date DESC`,
            args
        });
    }
    else {
        result = await db_1.default.execute({
            sql: `SELECT e.*,
              (SELECT COUNT(*) FROM exam_scores es WHERE es.exam_id = e.id AND es.score IS NOT NULL AND es.is_locked = 1) as graded_count,
              (SELECT COUNT(*) FROM exam_scores es WHERE es.exam_id = e.id AND es.submitted_at IS NOT NULL) as submitted_count
            FROM exams e
            WHERE e.created_by = ?
            ORDER BY e.exam_date DESC`,
            args: [req.user.id]
        });
    }
    res.json({ code: 200, data: result.rows });
};
exports.getExams = getExams;
// 获取测验详情（含学生作答列表）
const getExamDetail = async (req, res) => {
    const { id } = req.params;
    const exam = (await db_1.default.execute({ sql: 'SELECT e.*, u.real_name as teacher_name FROM exams e JOIN users u ON e.created_by = u.id WHERE e.id = ?', args: [id] })).rows[0];
    if (!exam) {
        res.status(404).json({ code: 404, message: '测验不存在' });
        return;
    }
    const scores = await db_1.default.execute({
        sql: `SELECT es.*, u.real_name, u.username FROM exam_scores es JOIN users u ON es.student_id = u.id WHERE es.exam_id = ? ORDER BY es.submitted_at DESC NULLS LAST`,
        args: [id]
    });
    const parsedScores = scores.rows.map((s) => {
        const raw = s.answer_file;
        return { ...s, files: raw ? (raw.startsWith('[') ? JSON.parse(raw) : [raw]) : [] };
    });
    const questions = await db_1.default.execute({
        sql: 'SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY sort_order',
        args: [id]
    });
    const parsedQuestions = questions.rows.map((q) => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : null
    }));
    const studentAnswers = await db_1.default.execute({
        sql: 'SELECT * FROM exam_answers WHERE exam_id = ?',
        args: [id]
    });
    res.json({ code: 200, data: { exam, scores: parsedScores, questions: parsedQuestions, studentAnswers: studentAnswers.rows } });
};
exports.getExamDetail = getExamDetail;
// 老师录入/修改成绩
const gradeExam = async (req, res) => {
    const { exam_id, student_id, score, feedback } = req.body;
    if (score === undefined || score === null) {
        res.status(400).json({ code: 400, message: '分数不能为空' });
        return;
    }
    const exam = (await db_1.default.execute({ sql: 'SELECT * FROM exams WHERE id = ?', args: [exam_id] })).rows[0];
    if (!exam) {
        res.status(404).json({ code: 404, message: '测验不存在' });
        return;
    }
    if (score < 0 || score > exam.total_score) {
        res.status(400).json({ code: 400, message: `分数需在 0-${exam.total_score} 之间` });
        return;
    }
    // 检查是否已锁定
    const existing = (await db_1.default.execute({ sql: 'SELECT is_locked FROM exam_scores WHERE exam_id = ? AND student_id = ?', args: [exam_id, student_id] })).rows[0];
    if (existing?.is_locked) {
        res.status(409).json({ code: 409, message: '该成绩已锁定，不可修改' });
        return;
    }
    await db_1.default.execute({
        sql: `INSERT INTO exam_scores (exam_id, student_id, score, feedback, graded_by, graded_at, is_locked)
          VALUES (?, ?, ?, ?, ?, datetime('now','localtime'), 1)
          ON CONFLICT(exam_id, student_id) DO UPDATE SET score=excluded.score, feedback=excluded.feedback, graded_by=excluded.graded_by, graded_at=excluded.graded_at, is_locked=1`,
        args: [exam_id, student_id, score, feedback || null, req.user.id]
    });
    // 通知学生
    await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [student_id, '测验成绩发布', `你的「${exam.title}」成绩已录入：${score}分${feedback ? `，评语：${feedback}` : ''}，成绩已锁定`, 'grade', exam_id] });
    if (exam.class_id) {
        await calcWarning(student_id, exam.class_id);
    }
    res.json({ code: 200, message: '成绩录入成功并已锁定' });
};
exports.gradeExam = gradeExam;
// 批量录入成绩（提交后锁定）
const batchGradeExam = async (req, res) => {
    const { exam_id, scores } = req.body;
    if (!exam_id || !Array.isArray(scores)) {
        res.status(400).json({ code: 400, message: '参数错误' });
        return;
    }
    const exam = (await db_1.default.execute({ sql: 'SELECT * FROM exams WHERE id = ?', args: [exam_id] })).rows[0];
    if (!exam) {
        res.status(404).json({ code: 404, message: '测验不存在' });
        return;
    }
    let lockedCount = 0;
    for (const item of scores) {
        if (item.score === null || item.score === undefined)
            continue;
        // 检查是否已锁定
        const existing = (await db_1.default.execute({ sql: 'SELECT is_locked FROM exam_scores WHERE exam_id = ? AND student_id = ?', args: [exam_id, item.student_id] })).rows[0];
        if (existing?.is_locked) {
            lockedCount++;
            continue;
        }
        await db_1.default.execute({
            sql: `INSERT INTO exam_scores (exam_id, student_id, score, feedback, graded_by, graded_at, is_locked)
            VALUES (?, ?, ?, ?, ?, datetime('now','localtime'), 1)
            ON CONFLICT(exam_id, student_id) DO UPDATE SET score=excluded.score, feedback=excluded.feedback, graded_by=excluded.graded_by, graded_at=excluded.graded_at, is_locked=1`,
            args: [exam_id, item.student_id, item.score, item.feedback || null, req.user.id]
        });
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [item.student_id, '测验成绩发布', `你的「${exam.title}」成绩已录入：${item.score}分，成绩已锁定`, 'grade', exam_id] });
    }
    if (exam.class_id) {
        const students = (await db_1.default.execute({ sql: 'SELECT student_id FROM class_students WHERE class_id = ?', args: [exam.class_id] })).rows;
        for (const s of students)
            await calcWarning(s.student_id, exam.class_id);
    }
    const msg = lockedCount > 0 ? `已录入成绩，${lockedCount} 条已锁定成绩跳过` : `已录入 ${scores.length} 条成绩并锁定`;
    res.json({ code: 200, message: msg });
};
exports.batchGradeExam = batchGradeExam;
// 学生提交作答
const submitAnswer = async (req, res) => {
    const { exam_id, answer, question_answers } = req.body;
    if (!exam_id) {
        res.status(400).json({ code: 400, message: '测验ID不能为空' });
        return;
    }
    const exam = (await db_1.default.execute({ sql: "SELECT * FROM exams WHERE id = ? AND status = 'active'", args: [exam_id] })).rows[0];
    if (!exam) {
        res.status(404).json({ code: 404, message: '测验不存在' });
        return;
    }
    const now = new Date();
    if (exam.start_time && now < new Date(exam.start_time)) {
        res.status(403).json({ code: 403, message: `测验尚未开始，开始时间：${exam.start_time}` });
        return;
    }
    if (exam.end_time && now > new Date(exam.end_time)) {
        res.status(403).json({ code: 403, message: '测验已结束，无法提交作答' });
        return;
    }
    const existing = (await db_1.default.execute({ sql: 'SELECT id, submitted_at FROM exam_scores WHERE exam_id = ? AND student_id = ?', args: [exam_id, req.user.id] })).rows[0];
    if (existing?.submitted_at) {
        res.status(409).json({ code: 409, message: '你已提交过作答，不可修改' });
        return;
    }
    const files = req.files;
    const fileList = files ? files.map(f => getStoredFilename(f)) : [];
    const answerFile = fileList.length > 0 ? JSON.stringify(fileList) : null;
    if (!answer && !question_answers && !answerFile) {
        res.status(400).json({ code: 400, message: '作答内容不能为空' });
        return;
    }
    await db_1.default.execute({
        sql: `INSERT INTO exam_scores (exam_id, student_id, answer, answer_file, submitted_at)
          VALUES (?, ?, ?, ?, datetime('now','localtime'))
          ON CONFLICT(exam_id, student_id) DO UPDATE SET answer=excluded.answer, answer_file=excluded.answer_file, submitted_at=excluded.submitted_at`,
        args: [exam_id, req.user.id, answer || null, answerFile]
    });
    if (question_answers && Array.isArray(question_answers)) {
        for (const qa of question_answers) {
            if (qa.question_id && qa.answer) {
                await db_1.default.execute({
                    sql: `INSERT INTO exam_answers (exam_id, question_id, student_id, answer, answer_file, submitted_at)
                VALUES (?, ?, ?, ?, ?, datetime('now','localtime'))
                ON CONFLICT(exam_id, question_id, student_id) DO UPDATE SET answer=excluded.answer, answer_file=excluded.answer_file, submitted_at=excluded.submitted_at`,
                    args: [exam_id, qa.question_id, req.user.id, qa.answer, qa.answer_file || null]
                });
            }
        }
    }
    // 通知老师有新作答
    const teachers = (await db_1.default.execute({ sql: 'SELECT id as teacher_id FROM users WHERE id = ?', args: [exam.created_by] })).rows;
    const student = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    for (const t of teachers) {
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type, related_id) VALUES (?, ?, ?, ?, ?)', args: [t.teacher_id, '学生已提交作答', `学生「${student?.real_name}」已提交「${exam.title}」的作答`, 'system', exam_id] });
    }
    res.json({ code: 200, message: '作答提交成功，提交后不可修改' });
};
exports.submitAnswer = submitAnswer;
const getExamQuestions = async (req, res) => {
    const { id } = req.params;
    const exam = (await db_1.default.execute({ sql: "SELECT * FROM exams WHERE id = ? AND status = 'active'", args: [id] })).rows[0];
    if (!exam) {
        res.status(404).json({ code: 404, message: '测验不存在' });
        return;
    }
    const questions = await db_1.default.execute({
        sql: 'SELECT id, exam_id, question_type, title, options, score, sort_order FROM exam_questions WHERE exam_id = ? ORDER BY sort_order',
        args: [id]
    });
    const parsedQuestions = questions.rows.map((q) => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : null
    }));
    const existingAnswers = await db_1.default.execute({
        sql: 'SELECT question_id, answer, answer_file FROM exam_answers WHERE exam_id = ? AND student_id = ?',
        args: [id, req.user.id]
    });
    const existingScore = (await db_1.default.execute({
        sql: 'SELECT submitted_at FROM exam_scores WHERE exam_id = ? AND student_id = ?',
        args: [id, req.user.id]
    })).rows[0];
    res.json({
        code: 200,
        data: {
            questions: parsedQuestions,
            myAnswers: existingAnswers.rows,
            alreadySubmitted: !!existingScore?.submitted_at,
            attachments: exam.attachments ? JSON.parse(exam.attachments) : []
        }
    });
};
exports.getExamQuestions = getExamQuestions;
// ===== 学业预警计算 =====
async function calcWarning(student_id, class_id) {
    if (!class_id)
        return;
    // 1. 出勤率（打卡任务完成率）
    const totalDays = (await db_1.default.execute({ sql: "SELECT COUNT(DISTINCT date) as c FROM daily_checkins WHERE date >= date('now','-30 days','localtime')" })).rows[0];
    const checkedDays = (await db_1.default.execute({ sql: 'SELECT COUNT(DISTINCT date) as c FROM daily_checkins WHERE student_id = ? AND date >= date(\'now\',\'-30 days\',\'localtime\')', args: [student_id] })).rows[0];
    const attendanceRate = totalDays.c > 0 ? checkedDays.c / totalDays.c : 1;
    // 2. 作业提交率
    const totalAssignments = (await db_1.default.execute({ sql: "SELECT COUNT(*) as c FROM assignments WHERE class_id = ? AND status = 'active'", args: [class_id] })).rows[0];
    const submittedAssignments = (await db_1.default.execute({ sql: 'SELECT COUNT(*) as c FROM assignment_submissions WHERE student_id = ? AND assignment_id IN (SELECT id FROM assignments WHERE class_id = ?)', args: [student_id, class_id] })).rows[0];
    const submissionRate = totalAssignments.c > 0 ? submittedAssignments.c / totalAssignments.c : 1;
    // 3. 平均成绩（测验）
    const scoreResult = (await db_1.default.execute({ sql: 'SELECT AVG(CAST(es.score AS REAL) / e.total_score * 100) as avg FROM exam_scores es JOIN exams e ON es.exam_id = e.id WHERE es.student_id = ? AND e.class_id = ? AND es.score IS NOT NULL', args: [student_id, class_id] })).rows[0];
    const avgScore = scoreResult.avg !== null ? scoreResult.avg : null;
    // 4. 计算风险指数（0-100，越高越危险）
    // 权重：出勤40% + 提交40% + 成绩20%
    const attendanceRisk = (1 - attendanceRate) * 40;
    const submissionRisk = (1 - submissionRate) * 40;
    const scoreRisk = avgScore !== null ? Math.max(0, (60 - avgScore) / 60 * 20) : 0;
    const riskScore = Math.min(100, attendanceRisk + submissionRisk + scoreRisk);
    // 5. 预警等级
    let level = 'normal';
    if (riskScore >= 70)
        level = 'high';
    else if (riskScore >= 40)
        level = 'medium';
    else if (riskScore >= 20)
        level = 'low';
    const detail = JSON.stringify({
        attendance_rate: Math.round(attendanceRate * 100),
        submission_rate: Math.round(submissionRate * 100),
        avg_score: avgScore !== null ? Math.round(avgScore) : null,
        risk_score: Math.round(riskScore),
    });
    // 更新或插入预警记录
    await db_1.default.execute({
        sql: `INSERT INTO academic_warnings (student_id, class_id, risk_score, attendance_rate, submission_rate, avg_score, level, detail)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(student_id, class_id) DO UPDATE SET
            risk_score=excluded.risk_score,
            attendance_rate=excluded.attendance_rate,
            submission_rate=excluded.submission_rate,
            avg_score=excluded.avg_score,
            level=excluded.level,
            detail=excluded.detail,
            created_at=datetime('now','localtime')`,
        args: [student_id, class_id, riskScore, attendanceRate, submissionRate, avgScore, level, detail]
    });
    // 如果是中高风险，推送通知给学生和老师
    if (level === 'medium' || level === 'high') {
        const levelText = level === 'high' ? '⚠️ 高风险' : '⚡ 中等风险';
        const msg = `学业预警 ${levelText}：出勤率${Math.round(attendanceRate * 100)}%，作业提交率${Math.round(submissionRate * 100)}%${avgScore !== null ? `，平均成绩${Math.round(avgScore)}分` : ''}`;
        // 通知学生
        await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)', args: [student_id, '学业预警提醒', msg, 'system'] });
        // 通知班级老师
        const teachers = (await db_1.default.execute({ sql: 'SELECT teacher_id FROM class_teachers WHERE class_id = ?', args: [class_id] })).rows;
        const studentInfo = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [student_id] })).rows[0];
        for (const t of teachers) {
            await db_1.default.execute({ sql: 'INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)', args: [t.teacher_id, '学生学业预警', `学生「${studentInfo?.real_name}」${msg}`, 'system'] });
        }
    }
}
// 获取学业预警列表
const getWarnings = async (req, res) => {
    let result;
    if (req.user.role === 'student') {
        result = await db_1.default.execute({ sql: 'SELECT aw.*, c.name as class_name FROM academic_warnings aw LEFT JOIN classes c ON aw.class_id = c.id WHERE aw.student_id = ? ORDER BY aw.created_at DESC', args: [req.user.id] });
    }
    else {
        const { class_id } = req.query;
        const args = [];
        let where = 'WHERE 1=1';
        if (class_id) {
            where += ' AND aw.class_id = ?';
            args.push(class_id);
        }
        result = await db_1.default.execute({ sql: `SELECT aw.*, u.real_name, u.username, c.name as class_name FROM academic_warnings aw JOIN users u ON aw.student_id = u.id LEFT JOIN classes c ON aw.class_id = c.id ${where} ORDER BY aw.risk_score DESC`, args });
    }
    res.json({ code: 200, data: result.rows });
};
exports.getWarnings = getWarnings;
// 手动触发班级预警计算
const triggerClassWarning = async (req, res) => {
    const { class_id } = req.params;
    const students = (await db_1.default.execute({ sql: 'SELECT student_id FROM class_students WHERE class_id = ?', args: [class_id] })).rows;
    for (const s of students)
        await calcWarning(s.student_id, Number(class_id));
    res.json({ code: 200, message: `已为 ${students.length} 名学生计算学业预警` });
};
exports.triggerClassWarning = triggerClassWarning;
const exportGradeExcel = async (req, res) => {
    let students = [];
    if (req.user?.direction) {
        students = (await db_1.default.execute({
            sql: `SELECT u.id, u.real_name, u.username FROM users u WHERE u.direction = ? AND u.role = 'student' AND u.status = 'active' ORDER BY u.real_name`,
            args: [req.user.direction]
        })).rows;
    }
    else {
        students = (await db_1.default.execute({
            sql: `SELECT id, real_name, username FROM users WHERE role = 'student' AND status = 'active' ORDER BY real_name`,
            args: []
        })).rows;
    }
    const studentIds = students.map((s) => s.id);
    if (studentIds.length === 0) {
        res.status(404).json({ code: 404, message: '没有学生数据' });
        return;
    }
    const placeholders = studentIds.map(() => '?').join(',');
    const exams = (await db_1.default.execute({
        sql: `SELECT e.id, e.title, e.total_score FROM exams e ORDER BY e.created_at DESC`,
        args: []
    })).rows;
    const scores = (await db_1.default.execute({
        sql: `SELECT es.exam_id, es.student_id, es.score, es.feedback, es.is_locked
          FROM exam_scores es
          WHERE es.student_id IN (${placeholders})`,
        args: [...studentIds]
    })).rows;
    const scoreMap = new Map();
    for (const s of scores) {
        scoreMap.set(`${s.student_id}_${s.exam_id}`, s);
    }
    const workbook = new exceljs_1.default.Workbook();
    const sheet = workbook.addWorksheet('成绩单');
    const headers = ['姓名', '学号'];
    for (const e of exams) {
        headers.push(`${e.title}(${e.total_score}分)`);
    }
    headers.push('平均分', '已考科次数', '总评');
    sheet.columns = headers.map(h => ({ header: h, width: 18 }));
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    for (const student of students) {
        const row = [student.real_name, student.username];
        let totalScore = 0;
        let examCount = 0;
        let totalMaxScore = 0;
        for (const e of exams) {
            const s = scoreMap.get(`${student.id}_${e.id}`);
            if (s && s.score !== null && s.score !== undefined) {
                row.push(s.score);
                totalScore += Number(s.score);
                totalMaxScore += e.total_score;
                examCount++;
            }
            else {
                row.push('-');
            }
        }
        const avg = examCount > 0 ? Math.round(totalScore / examCount) : '-';
        const overallRate = totalMaxScore > 0 ? Math.round(totalScore / totalMaxScore * 100) + '%' : '-';
        row.push(avg, examCount, overallRate);
        sheet.addRow(row);
    }
    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1)
            return;
        row.eachCell((cell) => {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            if (typeof cell.value === 'number' && cell.value < 60) {
                cell.font = { color: { argb: 'FFFF0000' }, bold: true };
            }
        });
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="grades.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
};
exports.exportGradeExcel = exportGradeExcel;
