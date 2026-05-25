"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWarningDistribution = exports.getGradeDistribution = exports.getAttendanceTrend = exports.getDashboardStats = exports.getDepartmentAcademicOverview = exports.getStudentRankingByDirection = exports.getDirectionRanking = exports.getAcademicStatsByDirection = void 0;
const db_1 = __importDefault(require("../database/db"));
// 按方向统计学业数据
const getAcademicStatsByDirection = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        // 从 zones 表获取所有方向（全局定义的方向）
        const zones = await db_1.default.execute(`
      SELECT id, name, slug 
      FROM zones 
      ORDER BY id ASC
    `);
        const directionList = (zones.rows || []).map((row) => ({
            slug: row.slug,
            name: row.name
        }));
        // 如果没有方向，直接返回空数组
        if (directionList.length === 0) {
            res.json({ success: true, data: [] });
            return;
        }
        // 按方向统计平均分、及格率、挂科率（只统计本院系的学生）
        const directionStats = await db_1.default.execute(`
      SELECT 
        u.direction,
        COUNT(DISTINCT u.id) as student_count,
        AVG(es.score) as avg_score,
        SUM(CASE WHEN es.score >= 60 THEN 1 ELSE 0 END) as passed_count,
        SUM(CASE WHEN es.score < 60 THEN 1 ELSE 0 END) as failed_count,
        COUNT(es.id) as total_scores
      FROM users u
      LEFT JOIN exam_scores es ON u.id = es.student_id
      WHERE u.role = 'student' AND u.department_id = ? AND u.direction IS NOT NULL AND u.direction != ''
      GROUP BY u.direction
    `, [departmentId]);
        const statsMap = new Map();
        (directionStats.rows || []).forEach((row) => {
            const total = row.total_scores || 0;
            const passed = row.passed_count || 0;
            const failed = row.failed_count || 0;
            statsMap.set(row.direction, {
                direction: row.direction,
                student_count: row.student_count,
                avg_score: row.avg_score ? parseFloat(row.avg_score.toFixed(2)) : 0,
                gpa: row.avg_score ? parseFloat(((row.avg_score / 100) * 4).toFixed(2)) : 0,
                pass_rate: total > 0 ? parseFloat(((passed / total) * 100).toFixed(2)) : 0,
                fail_rate: total > 0 ? parseFloat(((failed / total) * 100).toFixed(2)) : 0,
                passed_count: passed,
                failed_count: failed,
            });
        });
        // 确保所有方向都被包含，即使没有学生或成绩记录
        const stats = directionList.map(directionInfo => {
            const direction = directionInfo.slug;
            if (statsMap.has(direction)) {
                return statsMap.get(direction);
            }
            return {
                direction,
                student_count: 0,
                avg_score: 0,
                gpa: 0,
                pass_rate: 0,
                fail_rate: 0,
                passed_count: 0,
                failed_count: 0,
            };
        });
        res.json({ success: true, data: stats });
    }
    catch (error) {
        console.error('获取方向统计失败:', error);
        res.status(500).json({ success: false, message: '获取统计数据失败' });
    }
};
exports.getAcademicStatsByDirection = getAcademicStatsByDirection;
// 获取方向排名
const getDirectionRanking = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        // 从 zones 表获取所有方向（全局定义的方向）
        const zones = await db_1.default.execute(`
      SELECT id, name, slug 
      FROM zones 
      ORDER BY id ASC
    `);
        const directionList = (zones.rows || []).map((row) => row.slug);
        if (directionList.length === 0) {
            res.json({ success: true, data: [] });
            return;
        }
        // 按方向排名（按平均分降序）
        const ranking = await db_1.default.execute(`
      SELECT 
        u.direction,
        COUNT(DISTINCT u.id) as student_count,
        AVG(es.score) as avg_score,
        SUM(CASE WHEN es.score >= 60 THEN 1 ELSE 0 END) as passed_count,
        COUNT(es.id) as total_scores
      FROM users u
      LEFT JOIN exam_scores es ON u.id = es.student_id
      WHERE u.role = 'student' AND u.department_id = ? AND u.direction IS NOT NULL AND u.direction != ''
      GROUP BY u.direction
      ORDER BY avg_score DESC
    `, [departmentId]);
        const rankingMap = new Map();
        (ranking.rows || []).forEach((row) => {
            rankingMap.set(row.direction, row);
        });
        // 确保所有方向都被包含，即使没有成绩记录
        const result = directionList.map((direction, index) => {
            const row = rankingMap.get(direction);
            if (row) {
                const total = row.total_scores || 0;
                const passed = row.passed_count || 0;
                return {
                    rank: index + 1,
                    direction: row.direction,
                    student_count: row.student_count,
                    avg_score: row.avg_score ? parseFloat(row.avg_score.toFixed(2)) : 0,
                    gpa: row.avg_score ? parseFloat(((row.avg_score / 100) * 4).toFixed(2)) : 0,
                    pass_rate: total > 0 ? parseFloat(((passed / total) * 100).toFixed(2)) : 0,
                };
            }
            return {
                rank: index + 1,
                direction,
                student_count: 0,
                avg_score: 0,
                gpa: 0,
                pass_rate: 0,
            };
        });
        res.json({ success: true, data: result });
    }
    catch (error) {
        console.error('获取方向排名失败:', error);
        res.status(500).json({ success: false, message: '获取排名失败' });
    }
};
exports.getDirectionRanking = getDirectionRanking;
// 获取各方向学生详细成绩排名
const getStudentRankingByDirection = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const { direction = '', page = 1, pageSize = 20 } = req.query;
        let query = `
      SELECT 
        u.id,
        u.username as student_id,
        u.real_name,
        u.direction,
        AVG(es.score) as avg_score
      FROM users u
      LEFT JOIN exam_scores es ON u.id = es.student_id
      WHERE u.role = 'student' AND u.department_id = ?
    `;
        const params = [departmentId];
        if (direction) {
            query += " AND u.direction = ?";
            params.push(direction);
        }
        query += " GROUP BY u.id, u.username, u.real_name, u.direction ORDER BY avg_score DESC LIMIT ? OFFSET ?";
        params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));
        const result = await db_1.default.execute(query, params);
        const students = (result.rows || []).map((row, index) => ({
            rank: (Number(page) - 1) * Number(pageSize) + index + 1,
            id: row.id,
            student_id: row.student_id,
            real_name: row.real_name,
            direction: row.direction,
            avg_score: row.avg_score ? parseFloat(row.avg_score.toFixed(2)) : 0,
            gpa: row.avg_score ? parseFloat(((row.avg_score / 100) * 4).toFixed(2)) : 0,
        }));
        // 获取总数
        const countQuery = `
      SELECT COUNT(DISTINCT u.id) as total 
      FROM users u
      LEFT JOIN exam_scores es ON u.id = es.student_id
      WHERE u.role = 'student' AND u.department_id = ? ${direction ? 'AND u.direction = ?' : ''}
    `;
        const countParams = direction ? [departmentId, direction] : [departmentId];
        const countResult = await db_1.default.execute(countQuery, countParams);
        const total = countResult.rows?.[0]?.total || 0;
        res.json({ success: true, data: { list: students, total } });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取学生排名失败' });
    }
};
exports.getStudentRankingByDirection = getStudentRankingByDirection;
// 获取本系总体统计概览
const getDepartmentAcademicOverview = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        // 总体统计
        const overview = await db_1.default.execute(`
      SELECT 
        COUNT(DISTINCT u.id) as total_students,
        AVG(es.score) as overall_avg_score,
        SUM(CASE WHEN es.score >= 60 THEN 1 ELSE 0 END) as total_passed,
        SUM(CASE WHEN es.score < 60 THEN 1 ELSE 0 END) as total_failed,
        COUNT(es.id) as total_exam_records,
        COUNT(DISTINCT es.exam_id) as total_exams
      FROM users u
      LEFT JOIN exam_scores es ON u.id = es.student_id
      WHERE u.role = 'student' AND u.department_id = ?
    `, [departmentId]);
        const data = overview.rows?.[0] || {};
        const totalRecords = data.total_exam_records || 0;
        const result = {
            total_students: data.total_students || 0,
            total_exams: data.total_exams || 0,
            total_exam_records: totalRecords,
            overall_avg_score: data.overall_avg_score ? parseFloat(data.overall_avg_score.toFixed(2)) : 0,
            overall_gpa: data.overall_avg_score ? parseFloat(((data.overall_avg_score / 100) * 4).toFixed(2)) : 0,
            overall_pass_rate: totalRecords > 0 ? parseFloat(((data.total_passed || 0) / totalRecords * 100).toFixed(2)) : 0,
            overall_fail_rate: totalRecords > 0 ? parseFloat(((data.total_failed || 0) / totalRecords * 100).toFixed(2)) : 0,
        };
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取统计概览失败' });
    }
};
exports.getDepartmentAcademicOverview = getDepartmentAcademicOverview;
// 获取系主任首页仪表盘统计数据
const getDashboardStats = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const totalStudents = (await db_1.default.execute(`SELECT COUNT(*) as count FROM users WHERE role = 'student' AND department_id = ?`, [departmentId])).rows[0];
        const todayCheckins = (await db_1.default.execute(`SELECT COUNT(DISTINCT dc.student_id) as count
       FROM daily_checkins dc
       JOIN users u ON dc.student_id = u.id
       WHERE u.department_id = ? AND dc.date = date('now','localtime')`, [departmentId])).rows[0];
        const monthCheckins = (await db_1.default.execute(`SELECT COUNT(DISTINCT dc.student_id) as count
       FROM daily_checkins dc
       JOIN users u ON dc.student_id = u.id
       WHERE u.department_id = ? AND dc.date >= date('now','-30 days','localtime')`, [departmentId])).rows[0];
        const absenceWarnings = (await db_1.default.execute(`SELECT COUNT(*) as count FROM roll_call_records rcr
       JOIN users u ON rcr.student_id = u.id
       WHERE u.department_id = ? AND rcr.status = 'absent'
       AND rcr.created_at >= datetime('now','-30 days','localtime')`, [departmentId])).rows[0];
        const avgScore = (await db_1.default.execute(`SELECT AVG(es.score) as avg_score
       FROM exam_scores es
       JOIN users u ON es.student_id = u.id
       WHERE u.department_id = ?`, [departmentId])).rows[0];
        const passRate = (await db_1.default.execute(`SELECT
        SUM(CASE WHEN es.score >= 60 THEN 1 ELSE 0 END) as passed,
        COUNT(es.id) as total
       FROM exam_scores es
       JOIN users u ON es.student_id = u.id
       WHERE u.department_id = ?`, [departmentId])).rows[0];
        const pendingGrades = (await db_1.default.execute(`SELECT COUNT(*) as count
       FROM assignment_submissions sub
       JOIN assignments a ON sub.assignment_id = a.id
       JOIN users u ON a.created_by = u.id
       WHERE u.department_id = ? AND sub.score IS NULL`, [departmentId])).rows[0];
        res.json({
            success: true,
            data: {
                total_students: totalStudents?.count || 0,
                today_checkins: todayCheckins?.count || 0,
                month_checkins: monthCheckins?.count || 0,
                absence_warnings: absenceWarnings?.count || 0,
                avg_score: avgScore?.avg_score ? parseFloat(avgScore.avg_score.toFixed(2)) : 0,
                pass_rate: passRate?.total > 0 ? parseFloat(((passRate.passed || 0) / passRate.total * 100).toFixed(2)) : 0,
                pending_grades: pendingGrades?.count || 0,
            }
        });
    }
    catch (error) {
        console.error('获取仪表盘统计失败:', error);
        res.status(500).json({ success: false, message: '获取仪表盘统计失败' });
    }
};
exports.getDashboardStats = getDashboardStats;
// 获取考勤趋势数据（近30天）
const getAttendanceTrend = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const dailyStats = await db_1.default.execute(`SELECT dc.date, COUNT(DISTINCT dc.student_id) as checkin_count
       FROM daily_checkins dc
       JOIN users u ON dc.student_id = u.id
       WHERE u.department_id = ? AND dc.date >= date('now','-30 days','localtime')
       GROUP BY dc.date
       ORDER BY dc.date ASC`, [departmentId]);
        const totalStudents = (await db_1.default.execute(`SELECT COUNT(*) as count FROM users WHERE role = 'student' AND department_id = ? AND status = 'active'`, [departmentId])).rows[0];
        const result = (dailyStats.rows || []).map((row) => ({
            date: row.date,
            checkin_count: row.checkin_count,
            checkin_rate: totalStudents?.count > 0 ? parseFloat((row.checkin_count / totalStudents.count * 100).toFixed(2)) : 0
        }));
        res.json({ success: true, data: result });
    }
    catch (error) {
        console.error('获取考勤趋势失败:', error);
        res.status(500).json({ success: false, message: '获取考勤趋势失败' });
    }
};
exports.getAttendanceTrend = getAttendanceTrend;
// 获取成绩分布数据
const getGradeDistribution = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const distribution = await db_1.default.execute(`SELECT
        SUM(CASE WHEN es.score >= 90 THEN 1 ELSE 0 END) as excellent,
        SUM(CASE WHEN es.score >= 80 AND es.score < 90 THEN 1 ELSE 0 END) as good,
        SUM(CASE WHEN es.score >= 70 AND es.score < 80 THEN 1 ELSE 0 END) as medium,
        SUM(CASE WHEN es.score >= 60 AND es.score < 70 THEN 1 ELSE 0 END) as pass,
        SUM(CASE WHEN es.score < 60 THEN 1 ELSE 0 END) as fail,
        COUNT(es.id) as total
       FROM exam_scores es
       JOIN users u ON es.student_id = u.id
       WHERE u.department_id = ?`, [departmentId]);
        const data = distribution.rows[0] || {};
        const total = data.total || 0;
        res.json({
            success: true,
            data: {
                excellent: data.excellent || 0,
                good: data.good || 0,
                medium: data.medium || 0,
                pass: data.pass || 0,
                fail: data.fail || 0,
                total,
                excellent_rate: total > 0 ? parseFloat(((data.excellent || 0) / total * 100).toFixed(2)) : 0,
                good_rate: total > 0 ? parseFloat(((data.good || 0) / total * 100).toFixed(2)) : 0,
                medium_rate: total > 0 ? parseFloat(((data.medium || 0) / total * 100).toFixed(2)) : 0,
                pass_rate: total > 0 ? parseFloat(((data.pass || 0) / total * 100).toFixed(2)) : 0,
                fail_rate: total > 0 ? parseFloat(((data.fail || 0) / total * 100).toFixed(2)) : 0,
            }
        });
    }
    catch (error) {
        console.error('获取成绩分布失败:', error);
        res.status(500).json({ success: false, message: '获取成绩分布失败' });
    }
};
exports.getGradeDistribution = getGradeDistribution;
// 获取预警分布数据
const getWarningDistribution = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const warningByType = await db_1.default.execute(`SELECT
        '考勤预警' as type,
        COUNT(DISTINCT rcr.student_id) as count
       FROM roll_call_records rcr
       JOIN users u ON rcr.student_id = u.id
       WHERE u.department_id = ? AND rcr.status = 'absent'
       AND rcr.created_at >= datetime('now','-30 days','localtime')
       UNION ALL
       SELECT
        '成绩预警' as type,
        COUNT(DISTINCT es.student_id) as count
       FROM exam_scores es
       JOIN users u ON es.student_id = u.id
       WHERE u.department_id = ? AND es.score < 60`, [departmentId, departmentId]);
        const warningByStudent = await db_1.default.execute(`SELECT u.id, u.real_name, u.username,
        (SELECT COUNT(*) FROM roll_call_records rcr WHERE rcr.student_id = u.id AND rcr.status = 'absent' AND rcr.created_at >= datetime('now','-30 days','localtime')) as absent_count,
        (SELECT COUNT(*) FROM exam_scores es WHERE es.student_id = u.id AND es.score < 60) as fail_count
       FROM users u
       WHERE u.role = 'student' AND u.department_id = ?`, [departmentId]);
        const criticalStudents = (warningByStudent.rows || []).filter((row) => row.absent_count >= 3 || row.fail_count >= 1).map((row) => ({
            id: row.id,
            real_name: row.real_name,
            username: row.username,
            absent_count: row.absent_count,
            fail_count: row.fail_count,
            warning_level: row.absent_count >= 5 || row.fail_count >= 2 ? '严重' : '一般'
        }));
        res.json({
            success: true,
            data: {
                by_type: warningByType.rows || [],
                critical_count: criticalStudents.length,
                critical_students: criticalStudents.slice(0, 10)
            }
        });
    }
    catch (error) {
        console.error('获取预警分布失败:', error);
        res.status(500).json({ success: false, message: '获取预警分布失败' });
    }
};
exports.getWarningDistribution = getWarningDistribution;
