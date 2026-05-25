"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getZoneLeaves = exports.getMyLeaves = exports.studentApplyLeave = exports.addLeave = exports.getStudentMonthlyDetail = exports.unsolveAbsenceWarning = exports.solveAbsenceWarning = exports.getAbsenceWarningList = exports.getMyAbsenceWarning = exports.exportCheckinExcel = exports.getMyClasses = exports.getMonthlyCheckinStats = exports.getZoneCheckinStats = exports.getMyHistory = exports.getTodayStatus = exports.dailyCheckin = void 0;
const db_1 = __importDefault(require("../database/db"));
const exceljs_1 = __importDefault(require("exceljs"));
const MORNING_TARGET = 8;
const AFTERNOON_TARGET = 14;
const MORNING_START = 8;
const MORNING_END = 11;
const AFTERNOON_START = 14;
const AFTERNOON_END = 17;
function getToday() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function getCurrentPeriod() {
    const hour = new Date().getHours();
    if (hour >= MORNING_START && hour < MORNING_END)
        return 'morning';
    if (hour >= AFTERNOON_START && hour < AFTERNOON_END)
        return 'afternoon';
    return null;
}
function isLate(period) {
    return false;
}
const dailyCheckin = async (req, res) => {
    const { period, note } = req.body;
    const targetPeriod = period || getCurrentPeriod();
    if (!targetPeriod || (targetPeriod !== 'morning' && targetPeriod !== 'afternoon')) {
        res.status(400).json({ code: 400, message: '当前不在打卡时间段内，打卡时间为上午8:00-11:00和下午14:00-17:00' });
        return;
    }
    const today = getToday();
    const late = isLate(targetPeriod);
    const existing = (await db_1.default.execute({
        sql: 'SELECT id FROM daily_checkins WHERE student_id = ? AND date = ? AND period = ?',
        args: [req.user.id, today, targetPeriod]
    })).rows[0];
    if (existing) {
        res.status(409).json({ code: 409, message: '今日该时段已打卡，无需重复打卡' });
        return;
    }
    await db_1.default.execute({
        sql: 'INSERT INTO daily_checkins (student_id, date, period, note, is_late) VALUES (?, ?, ?, ?, ?)',
        args: [req.user.id, today, targetPeriod, note || null, late ? 1 : 0]
    });
    const periodLabel = targetPeriod === 'morning' ? '上午' : '下午';
    res.status(201).json({
        code: 201,
        message: `${periodLabel}打卡成功！`,
        data: { date: today, period: targetPeriod, is_late: false }
    });
};
exports.dailyCheckin = dailyCheckin;
const getTodayStatus = async (req, res) => {
    const today = getToday();
    const records = (await db_1.default.execute({
        sql: 'SELECT * FROM daily_checkins WHERE student_id = ? AND date = ?',
        args: [req.user.id, today]
    })).rows;
    const morning = records.find((r) => r.period === 'morning');
    const afternoon = records.find((r) => r.period === 'afternoon');
    const now = new Date();
    const hour = now.getHours();
    res.json({
        code: 200,
        data: {
            date: today,
            current_time: now.toLocaleString('zh-CN'),
            morning: {
                checked: !!morning,
                checkin_time: morning?.checkin_time || null,
                is_late: morning?.is_late || false,
                note: morning?.note || null,
                in_window: hour >= MORNING_START && hour < MORNING_END,
            },
            afternoon: {
                checked: !!afternoon,
                checkin_time: afternoon?.checkin_time || null,
                is_late: afternoon?.is_late || false,
                note: afternoon?.note || null,
                in_window: hour >= AFTERNOON_START && hour < AFTERNOON_END,
            },
        }
    });
};
exports.getTodayStatus = getTodayStatus;
const getMyHistory = async (req, res) => {
    const { days = 30 } = req.query;
    const limit = Math.min(Number(days) || 30, 90);
    const result = await db_1.default.execute({
        sql: `SELECT * FROM daily_checkins
          WHERE student_id = ?
            AND date >= date('now', '-${limit} days', 'localtime')
          ORDER BY date DESC, period ASC`,
        args: [req.user.id]
    });
    const totalCount = limit * 2;
    const checkedCount = result.rows.length;
    const rate = totalCount > 0 ? Math.round(checkedCount / totalCount * 100) : 0;
    res.json({
        code: 200,
        data: {
            records: result.rows,
            total_days: limit,
            checked_count: checkedCount,
            total_count: totalCount,
            rate,
        }
    });
};
exports.getMyHistory = getMyHistory;
const getZoneCheckinStats = async (req, res) => {
    const { date, period } = req.query;
    const targetDate = date ? String(date) : getToday();
    let students = [];
    if (req.user?.direction) {
        students = (await db_1.default.execute({
            sql: `SELECT u.id, u.real_name, u.username FROM users u
            WHERE u.direction = ? AND u.role = 'student' AND u.status = 'active'
            ORDER BY u.real_name`,
            args: [req.user.direction]
        })).rows;
    }
    else {
        students = (await db_1.default.execute({
            sql: `SELECT id, real_name, username FROM users WHERE role = 'student' AND status = 'active' ORDER BY real_name`,
            args: []
        })).rows;
    }
    const periods = period ? [String(period)] : ['morning', 'afternoon'];
    const checkinMap = new Map();
    for (const p of periods) {
        const records = (await db_1.default.execute({
            sql: `SELECT dc.* FROM daily_checkins dc
            WHERE dc.date = ? AND dc.period = ?`,
            args: [targetDate, p]
        })).rows;
        for (const r of records) {
            checkinMap.set(`${r.student_id}_${p}`, r);
        }
    }
    const studentIds = students.map((s) => s.id);
    const leaveMap = new Map();
    if (studentIds.length > 0) {
        const placeholders = studentIds.map(() => '?').join(',');
        const leaves = (await db_1.default.execute({
            sql: `SELECT * FROM checkin_leaves WHERE date = ? AND student_id IN (${placeholders}) AND status = 'approved'`,
            args: [targetDate, ...studentIds]
        })).rows;
        for (const lv of leaves) {
            if (lv.period === 'allday') {
                leaveMap.set(`${lv.student_id}_morning`, lv);
                leaveMap.set(`${lv.student_id}_afternoon`, lv);
            }
            else {
                leaveMap.set(`${lv.student_id}_${lv.period}`, lv);
            }
        }
    }
    const result = students.map((s) => {
        const periodsData = {};
        for (const p of periods) {
            const record = checkinMap.get(`${s.id}_${p}`);
            const leave = leaveMap.get(`${s.id}_${p}`);
            periodsData[p] = {
                checked: !!record,
                checkin_time: record?.checkin_time || null,
                is_late: record?.is_late || false,
                note: record?.note || null,
                is_leave: !record && !!leave,
                leave_reason: leave?.reason || null,
            };
        }
        const checkedCount = Object.values(periodsData).filter((v) => v.checked || v.is_leave).length;
        return {
            student_id: s.id,
            real_name: s.real_name,
            username: s.username,
            periods: periodsData,
            checked_count: checkedCount,
            total_count: periods.length,
        };
    });
    const morningChecked = result.filter((s) => s.periods.morning?.checked || s.periods.morning?.is_leave).length;
    const afternoonChecked = result.filter((s) => s.periods.afternoon?.checked || s.periods.afternoon?.is_leave).length;
    const totalStudents = students.length;
    res.json({
        code: 200,
        data: {
            date: targetDate,
            periods,
            students: result,
            total_students: totalStudents,
            morning_checked: morningChecked,
            afternoon_checked: afternoonChecked,
            morning_rate: totalStudents > 0 ? Math.round(morningChecked / totalStudents * 100) : 0,
            afternoon_rate: totalStudents > 0 ? Math.round(afternoonChecked / totalStudents * 100) : 0,
        }
    });
};
exports.getZoneCheckinStats = getZoneCheckinStats;
const getMonthlyCheckinStats = async (req, res) => {
    const { year, month } = req.query;
    const now = new Date();
    const y = Number(year) || now.getFullYear();
    const m = Number(month) || (now.getMonth() + 1);
    const monthStart = `${y}-${String(m).padStart(2, '0')}-01`;
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    let school_name = '';
    let department_name = '';
    let direction_name = req.user?.direction || '';
    if (req.user?.school_id) {
        const schoolRow = (await db_1.default.execute({
            sql: 'SELECT name FROM schools WHERE id = ?',
            args: [req.user.school_id]
        })).rows[0];
        school_name = schoolRow?.name || '';
    }
    if (req.user?.department_id) {
        const deptRow = (await db_1.default.execute({
            sql: 'SELECT name FROM departments WHERE id = ?',
            args: [req.user.department_id]
        })).rows[0];
        department_name = deptRow?.name || '';
    }
    let students = [];
    if (req.user?.direction) {
        students = (await db_1.default.execute({
            sql: `SELECT u.id, u.real_name, u.username FROM users u
            WHERE u.direction = ? AND u.role = 'student' AND u.status = 'active'
            ORDER BY u.real_name`,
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
        res.json({ code: 200, data: { year: y, month: m, students: [], days_in_month: 0, school_name, department_name, direction_name } });
        return;
    }
    const placeholders = studentIds.map(() => '?').join(',');
    const records = (await db_1.default.execute({
        sql: `SELECT * FROM daily_checkins
          WHERE date >= ? AND date < ?
            AND student_id IN (${placeholders})
          ORDER BY date ASC, period ASC`,
        args: [monthStart, nextMonth, ...studentIds]
    })).rows;
    const leaves = (await db_1.default.execute({
        sql: `SELECT * FROM checkin_leaves
          WHERE date >= ? AND date < ?
            AND student_id IN (${placeholders})
            AND status = 'approved'
          ORDER BY date ASC`,
        args: [monthStart, nextMonth, ...studentIds]
    })).rows;
    const recordMap = new Map();
    for (const r of records) {
        recordMap.set(`${r.student_id}_${r.date}_${r.period}`, r);
    }
    const leaveSet = new Set();
    for (const lv of leaves) {
        if (lv.period === 'allday') {
            leaveSet.add(`${lv.student_id}_${lv.date}_morning`);
            leaveSet.add(`${lv.student_id}_${lv.date}_afternoon`);
        }
        else {
            leaveSet.add(`${lv.student_id}_${lv.date}_${lv.period}`);
        }
    }
    const daysInMonth = new Date(y, m, 0).getDate();
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
        days.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    const matrix = students.map((s) => {
        let checkedCount = 0;
        let lateCount = 0;
        const dayStatus = {};
        for (const day of days) {
            const morning = recordMap.get(`${s.id}_${day}_morning`);
            const afternoon = recordMap.get(`${s.id}_${day}_afternoon`);
            const morningLeave = leaveSet.has(`${s.id}_${day}_morning`);
            const afternoonLeave = leaveSet.has(`${s.id}_${day}_afternoon`);
            const morningChecked = !!morning;
            const afternoonChecked = !!afternoon;
            if (morningChecked)
                checkedCount++;
            if (afternoonChecked)
                checkedCount++;
            if (morningLeave)
                checkedCount++;
            if (afternoonLeave)
                checkedCount++;
            if (morning?.is_late)
                lateCount++;
            if (afternoon?.is_late)
                lateCount++;
            dayStatus[day] = {
                morning: morningChecked ? 'checked' : (morningLeave ? 'leave' : 'absent'),
                afternoon: afternoonChecked ? 'checked' : (afternoonLeave ? 'leave' : 'absent'),
            };
        }
        const totalCount = daysInMonth * 2;
        return {
            student_id: s.id,
            real_name: s.real_name,
            username: s.username,
            checked_count: checkedCount,
            late_count: lateCount,
            total_count: totalCount,
            rate: totalCount > 0 ? Math.round(checkedCount / totalCount * 100) : 0,
            days: dayStatus,
        };
    });
    res.json({
        code: 200,
        data: {
            year: y,
            month: m,
            days_in_month: daysInMonth,
            days,
            students: matrix,
            school_name,
            department_name,
            direction_name,
        }
    });
};
exports.getMonthlyCheckinStats = getMonthlyCheckinStats;
const getMyClasses = async (req, res) => {
    let result;
    if (req.user.role === 'admin') {
        result = await db_1.default.execute('SELECT id, name FROM classes ORDER BY created_at DESC');
    }
    else {
        result = await db_1.default.execute({ sql: 'SELECT c.id, c.name FROM classes c JOIN class_teachers ct ON c.id = ct.class_id WHERE ct.teacher_id = ? ORDER BY c.created_at DESC', args: [req.user.id] });
    }
    res.json({ code: 200, data: result.rows });
};
exports.getMyClasses = getMyClasses;
const exportCheckinExcel = async (req, res) => {
    const { year, month } = req.query;
    const now = new Date();
    const y = Number(year) || now.getFullYear();
    const m = Number(month) || (now.getMonth() + 1);
    const monthStart = `${y}-${String(m).padStart(2, '0')}-01`;
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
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
    const checkins = (await db_1.default.execute({
        sql: `SELECT * FROM daily_checkins WHERE student_id IN (${placeholders}) AND date >= ? AND date < ?`,
        args: [...studentIds, monthStart, nextMonth]
    })).rows;
    const leaves = (await db_1.default.execute({
        sql: `SELECT * FROM checkin_leaves WHERE student_id IN (${placeholders}) AND date >= ? AND date < ? AND status = 'approved'`,
        args: [...studentIds, monthStart, nextMonth]
    })).rows;
    const checkinMap = new Map();
    for (const c of checkins) {
        checkinMap.set(`${c.student_id}_${c.date}_${c.period}`, c);
    }
    const leaveMap = new Map();
    for (const l of leaves) {
        if (l.period === 'allday') {
            leaveMap.set(`${l.student_id}_${l.date}_morning`, l);
            leaveMap.set(`${l.student_id}_${l.date}_afternoon`, l);
        }
        else {
            leaveMap.set(`${l.student_id}_${l.date}_${l.period}`, l);
        }
    }
    const daysInMonth = new Date(y, m, 0).getDate();
    const workbook = new exceljs_1.default.Workbook();
    const sheet = workbook.addWorksheet('打卡记录');
    const headers = ['姓名', '学号'];
    for (let d = 1; d <= daysInMonth; d++) {
        headers.push(`${m}月${d}日 上午`);
        headers.push(`${m}月${d}日 下午`);
    }
    headers.push('出勤次数', '缺勤次数', '请假次数', '出勤率');
    sheet.columns = headers.map(h => ({ header: h, width: 14 }));
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    for (const student of students) {
        const row = [student.real_name, student.username];
        let checkinCount = 0;
        let absentCount = 0;
        let leaveCount = 0;
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dateObj = new Date(dateStr);
            const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
            const isFuture = dateObj > new Date();
            for (const period of ['morning', 'afternoon']) {
                const key = `${student.id}_${dateStr}_${period}`;
                const record = checkinMap.get(key);
                const leave = leaveMap.get(key);
                if (isFuture) {
                    row.push('-');
                }
                else if (isWeekend) {
                    row.push('');
                }
                else if (record) {
                    row.push(record.is_late ? '迟到' : '✓');
                    checkinCount++;
                }
                else if (leave) {
                    row.push('假');
                    leaveCount++;
                }
                else {
                    row.push('✗');
                    absentCount++;
                }
            }
        }
        const totalWork = checkinCount + absentCount + leaveCount;
        const rate = totalWork > 0 ? Math.round(checkinCount / totalWork * 100) + '%' : '-';
        row.push(checkinCount, absentCount, leaveCount, rate);
        sheet.addRow(row);
    }
    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1)
            return;
        row.eachCell((cell, colNumber) => {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            if (cell.value === '✗') {
                cell.font = { color: { argb: 'FFFF0000' }, bold: true };
            }
            else if (cell.value === '迟到') {
                cell.font = { color: { argb: 'FFFF8C00' }, bold: true };
            }
            else if (cell.value === '✓') {
                cell.font = { color: { argb: 'FF008000' } };
            }
        });
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="checkin_${y}_${m}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
};
exports.exportCheckinExcel = exportCheckinExcel;
const getMyAbsenceWarning = async (req, res) => {
    const studentId = req.user.id;
    const result = await db_1.default.execute({
        sql: `SELECT date FROM daily_checkins WHERE student_id = ? AND date >= date('now', '-7 days', 'localtime') ORDER BY date DESC`,
        args: [studentId]
    });
    const checkedDates = new Set(result.rows.map(r => r.date));
    const leaveResult = await db_1.default.execute({
        sql: `SELECT date, period FROM checkin_leaves WHERE student_id = ? AND status = 'approved' AND date >= date('now', '-7 days', 'localtime')`,
        args: [studentId]
    });
    const leaveDates = new Map();
    for (const lv of leaveResult.rows) {
        const d = lv.date;
        if (!leaveDates.has(d))
            leaveDates.set(d, new Set());
        if (lv.period === 'allday') {
            leaveDates.get(d).add('morning');
            leaveDates.get(d).add('afternoon');
        }
        else {
            leaveDates.get(d).add(lv.period);
        }
    }
    const today = new Date();
    let consecutiveAbsent = 0;
    const absentDates = [];
    for (let i = 1; i <= 7; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const dayOfWeek = d.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6)
            continue;
        const hasMorning = checkedDates.has(dateStr) || leaveDates.get(dateStr)?.has('morning');
        const hasAfternoon = checkedDates.has(dateStr) || leaveDates.get(dateStr)?.has('afternoon');
        if (!hasMorning || !hasAfternoon) {
            consecutiveAbsent++;
            absentDates.push(dateStr);
        }
        else {
            break;
        }
    }
    const isWarning = consecutiveAbsent >= 3;
    res.json({
        code: 200,
        data: {
            consecutive_absent: consecutiveAbsent,
            absent_dates: absentDates,
            is_warning: isWarning,
        }
    });
};
exports.getMyAbsenceWarning = getMyAbsenceWarning;
const getAbsenceWarningList = async (req, res) => {
    let students = [];
    if (req.user?.direction) {
        students = (await db_1.default.execute({
            sql: `SELECT u.id, u.real_name, u.username, u.direction, u.phone, u.email,
             s.name as school_name, d.name as department_name,
             (SELECT c.name FROM class_students cs JOIN classes c ON cs.class_id = c.id WHERE cs.student_id = u.id LIMIT 1) as class_name 
             FROM users u 
             LEFT JOIN schools s ON u.school_id = s.id
             LEFT JOIN departments d ON u.department_id = d.id
             WHERE u.direction = ? AND u.role = 'student' AND u.status = 'active' ORDER BY u.real_name`,
            args: [req.user.direction]
        })).rows;
    }
    else {
        students = (await db_1.default.execute({
            sql: `SELECT u.id, u.real_name, u.username, u.direction, u.phone, u.email,
             s.name as school_name, d.name as department_name,
             (SELECT c.name FROM class_students cs JOIN classes c ON cs.class_id = c.id WHERE cs.student_id = u.id LIMIT 1) as class_name 
             FROM users u 
             LEFT JOIN schools s ON u.school_id = s.id
             LEFT JOIN departments d ON u.department_id = d.id
             WHERE u.role = 'student' AND u.status = 'active' ORDER BY u.real_name`,
            args: []
        })).rows;
    }
    const solvedResult = await db_1.default.execute({
        sql: `SELECT student_id, solved_at FROM absence_warning_solved WHERE solved_at >= date('now', '-7 days', 'localtime')`,
        args: []
    });
    const solvedMap = new Map();
    for (const sr of solvedResult.rows) {
        solvedMap.set(String(sr.student_id), sr.solved_at);
    }
    const warningList = [];
    for (const student of students) {
        const result = await db_1.default.execute({
            sql: `SELECT date FROM daily_checkins WHERE student_id = ? AND date >= date('now', '-7 days', 'localtime') ORDER BY date DESC`,
            args: [student.id]
        });
        const checkedDates = new Set(result.rows.map(r => r.date));
        const leaveResult = await db_1.default.execute({
            sql: `SELECT date, period FROM checkin_leaves WHERE student_id = ? AND status = 'approved' AND date >= date('now', '-7 days', 'localtime')`,
            args: [student.id]
        });
        const leaveDates = new Map();
        for (const lv of leaveResult.rows) {
            const d = lv.date;
            if (!leaveDates.has(d))
                leaveDates.set(d, new Set());
            if (lv.period === 'allday') {
                leaveDates.get(d).add('morning');
                leaveDates.get(d).add('afternoon');
            }
            else {
                leaveDates.get(d).add(lv.period);
            }
        }
        const today = new Date();
        let consecutiveAbsent = 0;
        const absentDates = [];
        for (let i = 1; i <= 7; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const dayOfWeek = d.getDay();
            if (dayOfWeek === 0 || dayOfWeek === 6)
                continue;
            const hasMorning = checkedDates.has(dateStr) || leaveDates.get(dateStr)?.has('morning');
            const hasAfternoon = checkedDates.has(dateStr) || leaveDates.get(dateStr)?.has('afternoon');
            if (!hasMorning || !hasAfternoon) {
                consecutiveAbsent++;
                absentDates.push(dateStr);
            }
            else {
                break;
            }
        }
        if (consecutiveAbsent >= 3 || solvedMap.has(String(student.id))) {
            warningList.push({
                student_id: student.id,
                real_name: student.real_name,
                username: student.username,
                direction: student.direction,
                phone: student.phone,
                email: student.email,
                school_name: student.school_name,
                department_name: student.department_name,
                consecutive_absent: consecutiveAbsent,
                absent_dates: absentDates,
                is_solved: solvedMap.has(String(student.id)),
                solved_at: solvedMap.get(String(student.id)) || null,
            });
        }
    }
    res.json({ code: 200, data: warningList });
};
exports.getAbsenceWarningList = getAbsenceWarningList;
const solveAbsenceWarning = async (req, res) => {
    try {
        const { student_id } = req.params;
        console.log('solveAbsenceWarning called with student_id:', student_id);
        console.log('req.user:', req.user);
        if (!req.user) {
            res.status(401).json({ code: 401, message: '用户未登录' });
            return;
        }
        await db_1.default.execute({
            sql: `INSERT OR REPLACE INTO absence_warning_solved (student_id, solved_by, solved_at) VALUES (?, ?, datetime('now', 'localtime'))`,
            args: [Number(student_id), req.user.id]
        });
        res.json({ code: 200, message: '缺勤预警已标记为已解决' });
    }
    catch (err) {
        console.error('solveAbsenceWarning error:', err);
        res.status(500).json({ code: 500, message: '服务器内部错误: ' + err.message });
    }
};
exports.solveAbsenceWarning = solveAbsenceWarning;
const unsolveAbsenceWarning = async (req, res) => {
    const { student_id } = req.params;
    await db_1.default.execute({
        sql: `DELETE FROM absence_warning_solved WHERE student_id = ?`,
        args: [Number(student_id)]
    });
    res.json({ code: 200, message: '已撤销解决状态' });
};
exports.unsolveAbsenceWarning = unsolveAbsenceWarning;
const getStudentMonthlyDetail = async (req, res) => {
    const { student_id } = req.params;
    const { year, month } = req.query;
    const now = new Date();
    const y = Number(year) || now.getFullYear();
    const m = Number(month) || (now.getMonth() + 1);
    const monthStart = `${y}-${String(m).padStart(2, '0')}-01`;
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    const student = (await db_1.default.execute({
        sql: 'SELECT id, username, real_name, role, school_id, department_id, direction FROM users WHERE id = ?',
        args: [Number(student_id)]
    })).rows[0];
    if (!student || student.role !== 'student') {
        res.status(404).json({ code: 404, message: '学生不存在' });
        return;
    }
    let schoolName = '', deptName = '';
    if (student.school_id) {
        const s = (await db_1.default.execute({ sql: 'SELECT name FROM schools WHERE id = ?', args: [student.school_id] })).rows[0];
        schoolName = s?.name || '';
    }
    if (student.department_id) {
        const d = (await db_1.default.execute({ sql: 'SELECT name FROM departments WHERE id = ?', args: [student.department_id] })).rows[0];
        deptName = d?.name || '';
    }
    const records = (await db_1.default.execute({
        sql: `SELECT * FROM daily_checkins WHERE student_id = ? AND date >= ? AND date < ? ORDER BY date ASC, period ASC`,
        args: [Number(student_id), monthStart, nextMonth]
    })).rows;
    const leaves = (await db_1.default.execute({
        sql: `SELECT * FROM checkin_leaves WHERE student_id = ? AND date >= ? AND date < ? AND status = 'approved' ORDER BY date ASC`,
        args: [Number(student_id), monthStart, nextMonth]
    })).rows;
    const leaveSet = new Set();
    const leaveMap = new Map();
    for (const lv of leaves) {
        if (lv.period === 'allday') {
            leaveSet.add(`${lv.date}_morning`);
            leaveSet.add(`${lv.date}_afternoon`);
        }
        else {
            leaveSet.add(`${lv.date}_${lv.period}`);
        }
        leaveMap.set(`${lv.date}_${lv.period}`, lv);
        if (lv.period === 'allday') {
            leaveMap.set(`${lv.date}_morning`, lv);
            leaveMap.set(`${lv.date}_afternoon`, lv);
        }
    }
    const daysInMonth = new Date(y, m, 0).getDate();
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
        days.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    const recordMap = new Map();
    for (const r of records) {
        recordMap.set(`${r.date}_${r.period}`, r);
    }
    let lateCount = 0, absentCount = 0, leaveCount = 0;
    const lateDates = [];
    const absentDates = [];
    const leaveDates = [];
    for (const day of days) {
        for (const period of ['morning', 'afternoon']) {
            const key = `${day}_${period}`;
            const periodLabel = period === 'morning' ? '上午' : '下午';
            const dayLabel = `${day.slice(5)} ${periodLabel}`;
            if (leaveSet.has(key)) {
                leaveCount++;
                const lv = leaveMap.get(key);
                leaveDates.push(dayLabel + (lv?.reason ? `（${lv.reason}）` : ''));
            }
            else if (recordMap.has(key)) {
                const rec = recordMap.get(key);
                if (rec.is_late) {
                    lateCount++;
                    lateDates.push(dayLabel);
                }
            }
            else {
                const today = getToday();
                if (day < today) {
                    absentCount++;
                    absentDates.push(dayLabel);
                }
            }
        }
    }
    const totalSlots = daysInMonth * 2;
    const checkedCount = records.length;
    const rate = totalSlots > 0 ? Math.round(checkedCount / totalSlots * 100) : 0;
    const rollCallAbsent = (await db_1.default.execute({
        sql: `SELECT COUNT(*) as c FROM roll_call_records rcr
          JOIN roll_calls rc ON rcr.roll_call_id = rc.id
          WHERE rcr.student_id = ? AND rcr.status = 'absent'`,
        args: [Number(student_id)]
    })).rows[0];
    const isFailed = rollCallAbsent.c >= 5;
    res.json({
        code: 200,
        data: {
            student: {
                id: student.id,
                username: student.username,
                real_name: student.real_name,
                school_name: schoolName,
                department_name: deptName,
                direction: student.direction || '',
            },
            year: y,
            month: m,
            total_slots: totalSlots,
            checked_count: checkedCount,
            late_count: lateCount,
            absent_count: absentCount,
            leave_count: leaveCount,
            rate,
            late_dates: lateDates,
            absent_dates: absentDates,
            leave_dates: leaveDates,
            is_failed: isFailed,
            total_absent_count: rollCallAbsent.c,
        }
    });
};
exports.getStudentMonthlyDetail = getStudentMonthlyDetail;
const addLeave = async (req, res) => {
    const { student_id, date, period, reason } = req.body;
    if (!student_id || !date || !period) {
        res.status(400).json({ code: 400, message: '缺少必要参数' });
        return;
    }
    if (!['morning', 'afternoon', 'allday'].includes(period)) {
        res.status(400).json({ code: 400, message: '时段参数无效' });
        return;
    }
    await db_1.default.execute({
        sql: 'INSERT INTO checkin_leaves (student_id, date, period, reason, approved_by, status) VALUES (?, ?, ?, ?, ?, ?)',
        args: [student_id, date, period, reason || null, req.user.id, 'approved']
    });
    res.status(201).json({ code: 201, message: '请假记录已添加' });
};
exports.addLeave = addLeave;
const studentApplyLeave = async (req, res) => {
    const { date, period, reason } = req.body;
    if (!date || !period) {
        res.status(400).json({ code: 400, message: '缺少必要参数' });
        return;
    }
    if (!['morning', 'afternoon', 'allday'].includes(period)) {
        res.status(400).json({ code: 400, message: '时段参数无效' });
        return;
    }
    const today = getToday();
    if (date < today) {
        res.status(400).json({ code: 400, message: '不能对过去的日期请假' });
        return;
    }
    await db_1.default.execute({
        sql: 'INSERT INTO checkin_leaves (student_id, date, period, reason, status) VALUES (?, ?, ?, ?, ?)',
        args: [req.user.id, date, period, reason || null, 'approved']
    });
    res.status(201).json({ code: 201, message: '请假申请已提交' });
};
exports.studentApplyLeave = studentApplyLeave;
const getMyLeaves = async (req, res) => {
    const { month, year } = req.query;
    const now = new Date();
    const y = Number(year) || now.getFullYear();
    const m = Number(month) || (now.getMonth() + 1);
    const monthStart = `${y}-${String(m).padStart(2, '0')}-01`;
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    const result = await db_1.default.execute({
        sql: `SELECT * FROM checkin_leaves WHERE student_id = ? AND date >= ? AND date < ? ORDER BY date ASC`,
        args: [req.user.id, monthStart, nextMonth]
    });
    res.json({ code: 200, data: result.rows });
};
exports.getMyLeaves = getMyLeaves;
const getZoneLeaves = async (req, res) => {
    const { date } = req.query;
    const targetDate = String(date) || getToday();
    let studentIds = [];
    if (req.user.direction) {
        const rows = (await db_1.default.execute({
            sql: "SELECT id FROM users WHERE direction = ? AND role = 'student' AND status = 'active'",
            args: [req.user.direction]
        })).rows;
        studentIds = rows.map((r) => r.id);
    }
    else {
        const rows = (await db_1.default.execute({
            sql: "SELECT id FROM users WHERE role = 'student' AND status = 'active'",
            args: []
        })).rows;
        studentIds = rows.map((r) => r.id);
    }
    if (studentIds.length === 0) {
        res.json({ code: 200, data: [] });
        return;
    }
    const placeholders = studentIds.map(() => '?').join(',');
    const result = await db_1.default.execute({
        sql: `SELECT cl.*, u.real_name, u.username FROM checkin_leaves cl
          JOIN users u ON cl.student_id = u.id
          WHERE cl.date = ? AND cl.student_id IN (${placeholders}) AND cl.status = 'approved'
          ORDER BY u.real_name`,
        args: [targetDate, ...studentIds]
    });
    res.json({ code: 200, data: result.rows });
};
exports.getZoneLeaves = getZoneLeaves;
