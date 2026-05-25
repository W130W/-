"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.previewReport = exports.generateClassAnalysis = exports.getMyWeekStats = exports.regenerateAI = exports.getStudentList = exports.getReportDetail = exports.getReports = exports.submitReport = void 0;
const db_1 = __importDefault(require("../database/db"));
// 调用 DeepSeek 生成完整周报
async function generateFullReport(params) {
    const apiKey = process.env.AI_API_KEY || 'sk-961d8e291e1549a995d0faa90a83efe5';
    const apiUrl = process.env.AI_API_URL || 'https://api.deepseek.com/v1/chat/completions';
    const model = process.env.AI_MODEL || 'deepseek-v4-flash';
    const fallback = {
        html: buildFallbackHtml(params),
        score: 0,
        summary: 'AI 服务暂时不可用，已显示原始内容',
    };
    if (!apiKey)
        return fallback;
    const systemPrompt = `你是学习导师，将学生的学习记录整理成简洁美观的周报 HTML。

要求：
- 只返回 HTML 片段，不要 html/head/body 标签
- 使用这些 CSS 类：.wr-section .wr-section-title .wr-card .wr-tip .wr-warn .wr-success .wr-table .wr-highlight
- 语言积极，给出具体建议
- 控制在 800 字以内，简洁有力

必须包含（每节简短）：
1. 📚 本周学习内容（整理要点，2-3条）
2. 🔍 问题与建议（针对问题给出1-2条具体建议，无问题则跳过）
3. 🎯 下周计划（优化建议，2-3条）
4. 💡 导师寄语（1-2句鼓励）

最后一行：<!--JSON: {"summary": "一句话总结"} -->`;
    const userPrompt = `学生姓名：${params.studentName}
周报时间：${params.weekStart} 至 ${params.weekEnd}

【本周学习内容】
${params.contentLearned}

【遇到的问题】
${params.contentProblems || '本周学习顺利，未遇到明显问题'}

【下周学习计划】
${params.contentPlan || '继续深入学习，巩固本周知识'}`;
    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                temperature: 0.8,
                max_tokens: 1200,
            }),
        });
        if (!response.ok) {
            console.error('DeepSeek API error:', response.status, await response.text());
            return fallback;
        }
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';
        // 提取 JSON 元数据
        let score = 0;
        let summary = '本周学习情况良好';
        const jsonMatch = content.match(/<!--JSON:\s*({.*?})\s*-->/s);
        if (jsonMatch) {
            try {
                const meta = JSON.parse(jsonMatch[1]);
                summary = meta.summary || summary;
            }
            catch { }
        }
        // 去掉 JSON 注释，保留 HTML
        const html = content.replace(/<!--JSON:.*?-->/s, '').trim();
        return { html: html || buildFallbackHtml(params), score, summary };
    }
    catch (e) {
        console.error('DeepSeek 调用失败:', e);
        return fallback;
    }
}
// 降级：用原始内容构建基础 HTML
function buildFallbackHtml(params) {
    return `
<div class="wr-section">
  <div class="wr-section-title">📚 本周学习内容</div>
  <div class="wr-card">
    <p style="white-space:pre-wrap;line-height:1.8">${params.contentLearned}</p>
  </div>
</div>
${params.contentProblems ? `
<div class="wr-section">
  <div class="wr-section-title">🔍 遇到的问题</div>
  <div class="wr-warn">
    <p style="white-space:pre-wrap;line-height:1.8">${params.contentProblems}</p>
  </div>
</div>` : ''}
${params.contentPlan ? `
<div class="wr-section">
  <div class="wr-section-title">🎯 下周计划</div>
  <div class="wr-tip">
    <p style="white-space:pre-wrap;line-height:1.8">${params.contentPlan}</p>
  </div>
</div>` : ''}`;
}
// 获取本周的开始和结束日期（周一到周日）
function getCurrentWeekRange() {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const fmt = (d) => d.toISOString().split('T')[0];
    return { start: fmt(monday), end: fmt(sunday) };
}
// 学生提交周报
const submitReport = async (req, res) => {
    const { content_learned, content_problems, content_plan, week_start, week_end } = req.body;
    if (!content_learned?.trim()) {
        res.status(400).json({ code: 400, message: '本周学习内容不能为空' });
        return;
    }
    const weekRange = week_start && week_end
        ? { start: week_start, end: week_end }
        : getCurrentWeekRange();
    // 检查本周是否已提交
    const existing = (await db_1.default.execute({
        sql: 'SELECT id FROM weekly_reports WHERE student_id = ? AND week_start = ?',
        args: [req.user.id, weekRange.start]
    })).rows[0];
    if (existing) {
        res.status(409).json({ code: 409, message: '本周已提交过周报，如需修改请联系老师' });
        return;
    }
    // 先插入记录（状态 pending）
    const result = await db_1.default.execute({
        sql: `INSERT INTO weekly_reports (student_id, week_start, week_end, content_learned, content_problems, content_plan, status)
          VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        args: [req.user.id, weekRange.start, weekRange.end,
            content_learned.trim(), content_problems?.trim() || null, content_plan?.trim() || null]
    });
    const reportId = Number(result.lastInsertRowid);
    // 立即返回，后台异步生成
    res.status(201).json({
        code: 201,
        message: '周报提交成功！DeepSeek 正在思考生成精美周报，约需 10-30 秒...',
        data: { id: reportId }
    });
    // 后台生成完整周报
    const student = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    try {
        const { html, score, summary } = await generateFullReport({
            studentName: student?.real_name || '同学',
            weekStart: weekRange.start,
            weekEnd: weekRange.end,
            contentLearned: content_learned.trim(),
            contentProblems: content_problems?.trim() || '',
            contentPlan: content_plan?.trim() || '',
        });
        await db_1.default.execute({
            sql: `UPDATE weekly_reports SET
              ai_review = ?,
              ai_score = ?,
              status = 'reviewed',
              updated_at = datetime('now','localtime')
            WHERE id = ?`,
            args: [JSON.stringify({ html, summary, score }), score, reportId]
        });
        console.log(`[周报] ID=${reportId} AI生成完成，评分=${score}`);
    }
    catch (e) {
        console.error('[周报] AI生成失败:', e);
        // 降级：保存原始内容
        const fallbackHtml = buildFallbackHtml({
            studentName: student?.real_name || '同学',
            weekStart: weekRange.start,
            weekEnd: weekRange.end,
            contentLearned: content_learned.trim(),
            contentProblems: content_problems?.trim() || '',
            contentPlan: content_plan?.trim() || '',
        });
        await db_1.default.execute({
            sql: `UPDATE weekly_reports SET ai_review = ?, status = 'reviewed', updated_at = datetime('now','localtime') WHERE id = ?`,
            args: [JSON.stringify({ html: fallbackHtml, summary: '已保存原始内容', score: 0 }), reportId]
        });
    }
};
exports.submitReport = submitReport;
// 获取周报列表
const getReports = async (req, res) => {
    const { student_id, page = 1, pageSize = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);
    let sql = '';
    const args = [];
    if (req.user.role === 'student') {
        sql = `SELECT wr.*, u.real_name as student_name FROM weekly_reports wr
           JOIN users u ON wr.student_id = u.id WHERE wr.student_id = ?
           ORDER BY wr.week_start DESC LIMIT ? OFFSET ?`;
        args.push(req.user.id, Number(pageSize), offset);
    }
    else if (student_id) {
        sql = `SELECT wr.*, u.real_name as student_name, u.username FROM weekly_reports wr
           JOIN users u ON wr.student_id = u.id WHERE wr.student_id = ?
           ORDER BY wr.week_start DESC LIMIT ? OFFSET ?`;
        args.push(student_id, Number(pageSize), offset);
    }
    else {
        sql = `SELECT wr.*, u.real_name as student_name, u.username FROM weekly_reports wr
           JOIN users u ON wr.student_id = u.id
           ORDER BY wr.created_at DESC LIMIT ? OFFSET ?`;
        args.push(Number(pageSize), offset);
    }
    const countSql = sql.replace(/SELECT.*?FROM/, 'SELECT COUNT(*) as c FROM')
        .replace(/ORDER BY.*$/, '').replace(/LIMIT.*$/, '');
    const countArgs = args.slice(0, args.length - 2);
    const [listResult, countResult] = await Promise.all([
        db_1.default.execute({ sql, args }),
        db_1.default.execute({ sql: countSql, args: countArgs }),
    ]);
    res.json({
        code: 200,
        data: {
            list: listResult.rows,
            total: countResult.rows[0]?.c || 0,
            page: Number(page),
            pageSize: Number(pageSize),
        }
    });
};
exports.getReports = getReports;
// 获取周报详情
const getReportDetail = async (req, res) => {
    const { id } = req.params;
    const report = (await db_1.default.execute({
        sql: `SELECT wr.*, u.real_name as student_name, u.username
          FROM weekly_reports wr JOIN users u ON wr.student_id = u.id WHERE wr.id = ?`,
        args: [id]
    })).rows[0];
    if (!report) {
        res.status(404).json({ code: 404, message: '周报不存在' });
        return;
    }
    if (req.user.role === 'student' && report.student_id !== req.user.id) {
        res.status(403).json({ code: 403, message: '无权查看' });
        return;
    }
    res.json({ code: 200, data: report });
};
exports.getReportDetail = getReportDetail;
// 获取提交过周报的学生列表
const getStudentList = async (req, res) => {
    const result = await db_1.default.execute({
        sql: `SELECT DISTINCT u.id, u.real_name, u.username FROM users u
          JOIN weekly_reports wr ON u.id = wr.student_id ORDER BY u.real_name`,
        args: []
    });
    res.json({ code: 200, data: result.rows });
};
exports.getStudentList = getStudentList;
// 重新生成 AI 周报
const regenerateAI = async (req, res) => {
    const { id } = req.params;
    const report = (await db_1.default.execute({ sql: 'SELECT * FROM weekly_reports WHERE id = ?', args: [id] })).rows[0];
    if (!report) {
        res.status(404).json({ code: 404, message: '周报不存在' });
        return;
    }
    // 学生只能重新生成自己的周报
    if (req.user.role === 'student' && report.student_id !== req.user.id) {
        res.status(403).json({ code: 403, message: '无权操作他人周报' });
        return;
    }
    // 重置为 pending
    await db_1.default.execute({
        sql: "UPDATE weekly_reports SET status = 'pending', updated_at = datetime('now','localtime') WHERE id = ?",
        args: [id]
    });
    res.json({ code: 200, message: 'DeepSeek 正在重新生成周报，约需 10-30 秒...' });
    const student = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [report.student_id] })).rows[0];
    try {
        const { html, score, summary } = await generateFullReport({
            studentName: student?.real_name || '同学',
            weekStart: report.week_start,
            weekEnd: report.week_end,
            contentLearned: report.content_learned,
            contentProblems: report.content_problems || '',
            contentPlan: report.content_plan || '',
        });
        await db_1.default.execute({
            sql: `UPDATE weekly_reports SET ai_review = ?, ai_score = ?, status = 'reviewed', updated_at = datetime('now','localtime') WHERE id = ?`,
            args: [JSON.stringify({ html, summary, score }), score, id]
        });
    }
    catch (e) {
        console.error('[周报] 重新生成失败:', e);
    }
};
exports.regenerateAI = regenerateAI;
// 获取学生本周学习统计数据（用于周报自动填充）
const getMyWeekStats = async (req, res) => {
    const studentId = req.user.id;
    // 本周时间范围
    const { start, end } = getCurrentWeekRange();
    const weekStartDt = `${start} 00:00:00`;
    const weekEndDt = `${end} 23:59:59`;
    // 本周学习时长（秒）
    const durationResult = await db_1.default.execute({
        sql: `SELECT COALESCE(SUM(lp.duration_seconds), 0) as total_seconds
          FROM learning_progress lp
          WHERE lp.student_id = ?
            AND lp.created_at >= ? AND lp.created_at <= ?`,
        args: [studentId, weekStartDt, weekEndDt]
    });
    const totalSeconds = Number(durationResult.rows[0]?.total_seconds || 0);
    // 本周完成资料数
    const completedResult = await db_1.default.execute({
        sql: `SELECT COUNT(*) as count FROM learning_progress
          WHERE student_id = ? AND is_completed = 1
            AND created_at >= ? AND created_at <= ?`,
        args: [studentId, weekStartDt, weekEndDt]
    });
    const completedCount = Number(completedResult.rows[0]?.count || 0);
    // 本周打卡次数
    const checkinResult = await db_1.default.execute({
        sql: `SELECT COUNT(*) as count FROM daily_checkins
          WHERE student_id = ?
            AND date >= ? AND date <= ?`,
        args: [studentId, weekStartDt.slice(0, 10), weekEndDt.slice(0, 10)]
    });
    const checkinCount = Number(checkinResult.rows[0]?.count || 0);
    // 本周提交作业数
    const assignmentResult = await db_1.default.execute({
        sql: `SELECT COUNT(*) as count FROM assignment_submissions
          WHERE student_id = ?
            AND submitted_at >= ? AND submitted_at <= ?`,
        args: [studentId, weekStartDt, weekEndDt]
    });
    const assignmentCount = Number(assignmentResult.rows[0]?.count || 0);
    // 已加入的专区
    const zonesResult = await db_1.default.execute({
        sql: `SELECT z.name FROM zones z
          JOIN student_zones sz ON z.id = sz.zone_id
          WHERE sz.student_id = ?`,
        args: [studentId]
    });
    const zones = zonesResult.rows.map((r) => r.name);
    // 格式化时长
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const durationText = hours > 0 ? `${hours}小时${minutes}分钟` : `${minutes}分钟`;
    res.json({
        code: 200,
        data: {
            week_start: start,
            week_end: end,
            total_seconds: totalSeconds,
            duration_text: durationText,
            completed_materials: completedCount,
            checkin_count: checkinCount,
            assignment_count: assignmentCount,
            zones,
        }
    });
};
exports.getMyWeekStats = getMyWeekStats;
// 老师端：调用 DeepSeek 生成班级学习情况分析
const generateClassAnalysis = async (req, res) => {
    const { week_start, week_end, class_id } = req.body;
    // 获取该周期内的所有周报
    let sql = `SELECT wr.*, u.real_name as student_name, u.username
             FROM weekly_reports wr JOIN users u ON wr.student_id = u.id
             WHERE wr.week_start = ? AND wr.student_id > 0`;
    const args = [week_start || getCurrentWeekRange().start];
    if (class_id) {
        sql += ` AND wr.student_id IN (SELECT student_id FROM class_students WHERE class_id = ?)`;
        args.push(class_id);
    }
    sql += ' ORDER BY wr.ai_score DESC';
    const reports = (await db_1.default.execute({ sql, args })).rows;
    if (reports.length === 0) {
        res.json({ code: 200, data: { html: '<div class="wr-tip" style="padding:20px;text-align:center">本周暂无学生提交周报</div>', summary: '暂无数据' } });
        return;
    }
    // 构建分析 prompt
    const reportSummaries = reports.map((r) => {
        const review = r.ai_review ? (() => { try {
            return JSON.parse(r.ai_review);
        }
        catch {
            return null;
        } })() : null;
        return `学生：${r.student_name}（${r.username}）
摘要：${review?.summary || r.content_learned?.substring(0, 80) || '无'}`;
    }).join('\n\n');
    const prompt = `以下是本周（${week_start}）${reports.length} 名学生的学习周报汇总：

${reportSummaries}

请生成一份简洁的班级学习情况分析报告（500字以内），包含：
1. 整体学习情况概述
2. 学习数据统计表（学生姓名、主要学习内容）
3. 共同问题与建议
4. 需要关注的学生

用 HTML 格式返回，使用 .wr-section .wr-section-title .wr-card .wr-table .wr-tip .wr-warn .wr-success 等 CSS 类。
最后一行：<!--JSON: {"summary": "一句话总结"} -->`;
    try {
        const apiKey = process.env.AI_API_KEY || 'sk-961d8e291e1549a995d0faa90a83efe5';
        const apiUrl = process.env.AI_API_URL || 'https://api.deepseek.com/v1/chat/completions';
        const model = process.env.AI_MODEL || 'deepseek-v4-flash';
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model,
                messages: [
                    { role: 'system', content: '你是专业的教育数据分析师，生成简洁清晰的班级学习分析报告。' },
                    { role: 'user', content: prompt }
                ],
                temperature: 0.7,
                max_tokens: 1500,
            }),
        });
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';
        const jsonMatch = content.match(/<!--JSON:\s*({.*?})\s*-->/s);
        let summary = '班级分析完成';
        if (jsonMatch) {
            try {
                summary = JSON.parse(jsonMatch[1]).summary || summary;
            }
            catch { }
        }
        const html = content.replace(/<!--JSON:.*?-->/s, '').trim();
        res.json({ code: 200, data: { html: html || '<div class="wr-tip">分析生成失败</div>', summary } });
    }
    catch (e) {
        console.error('[班级分析] 生成失败:', e);
        res.status(500).json({ code: 500, message: 'AI 分析失败，请稍后重试' });
    }
};
exports.generateClassAnalysis = generateClassAnalysis;
// 预览周报（不保存，直接调用 AI 生成）
const previewReport = async (req, res) => {
    const { content_learned, content_problems, content_plan, week_start, week_end } = req.body;
    if (!content_learned?.trim()) {
        res.status(400).json({ code: 400, message: '学习内容不能为空' });
        return;
    }
    const student = (await db_1.default.execute({ sql: 'SELECT real_name FROM users WHERE id = ?', args: [req.user.id] })).rows[0];
    const weekRange = week_start && week_end ? { start: week_start, end: week_end } : getCurrentWeekRange();
    try {
        const { html, score, summary } = await generateFullReport({
            studentName: student?.real_name || '同学',
            weekStart: weekRange.start,
            weekEnd: weekRange.end,
            contentLearned: content_learned.trim(),
            contentProblems: content_problems?.trim() || '',
            contentPlan: content_plan?.trim() || '',
        });
        res.json({ code: 200, data: { html, score, summary } });
    }
    catch (e) {
        console.error('[预览] 生成失败:', e);
        res.status(500).json({ code: 500, message: 'AI 生成失败，请稍后重试' });
    }
};
exports.previewReport = previewReport;
