"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClasses = exports.getTeacherSchedule = exports.deleteCourse = exports.updateCourse = exports.createCourse = exports.getCourses = void 0;
const db_1 = __importDefault(require("../database/db"));
// 获取课程安排列表
const getCourses = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const { page = 1, pageSize = 20, teacher_id = '', direction = '' } = req.query;
        let query = `
      SELECT ta.*, u.real_name as teacher_name, c.name as class_name,
             lr.status as leave_status, lr.start_time as leave_start, lr.end_time as leave_end
      FROM teaching_arrangements ta
      JOIN users u ON ta.teacher_id = u.id
      JOIN classes c ON ta.class_id = c.id
      LEFT JOIN leave_requests lr ON ta.teacher_id = lr.applicant_id 
                                  AND lr.applicant_type = 'teacher' 
                                  AND lr.status = 'approved' 
                                  AND lr.return_at IS NULL
                                  AND datetime('now') BETWEEN lr.start_time AND lr.end_time
      WHERE ta.department_id = ?
    `;
        const params = [departmentId];
        if (teacher_id) {
            query += " AND ta.teacher_id = ?";
            params.push(teacher_id);
        }
        if (direction) {
            query += " AND ta.direction = ?";
            params.push(direction);
        }
        query += " ORDER BY ta.created_at DESC LIMIT ? OFFSET ?";
        params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));
        const result = await db_1.default.execute(query, params);
        const courses = result.rows || [];
        const countResult = await db_1.default.execute(`SELECT COUNT(*) as total FROM teaching_arrangements WHERE department_id = ?`, [departmentId]);
        const total = countResult.rows?.[0]?.total || 0;
        res.json({ success: true, data: { list: courses, total } });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取课程安排失败' });
    }
};
exports.getCourses = getCourses;
// 创建课程安排
const createCourse = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const { teacher_id, direction, course_name, class_id, classroom, period, schedule } = req.body;
        await db_1.default.execute(`INSERT INTO teaching_arrangements 
       (teacher_id, direction, course_name, class_id, classroom, period, schedule, department_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [teacher_id, direction, course_name, class_id, classroom || null, period || 2, schedule || null, departmentId]);
        res.json({ success: true, message: '课程安排已添加' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '添加失败' });
    }
};
exports.createCourse = createCourse;
// 更新课程安排
const updateCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const departmentId = req.user?.department_id;
        const { teacher_id, direction, course_name, class_id, classroom, period, schedule } = req.body;
        const updates = [];
        const params = [];
        if (teacher_id) {
            updates.push("teacher_id = ?");
            params.push(teacher_id);
        }
        if (direction) {
            updates.push("direction = ?");
            params.push(direction);
        }
        if (course_name) {
            updates.push("course_name = ?");
            params.push(course_name);
        }
        if (class_id) {
            updates.push("class_id = ?");
            params.push(class_id);
        }
        if (classroom !== undefined) {
            updates.push("classroom = ?");
            params.push(classroom);
        }
        if (period !== undefined) {
            updates.push("period = ?");
            params.push(period);
        }
        if (schedule !== undefined) {
            updates.push("schedule = ?");
            params.push(schedule);
        }
        if (updates.length === 0) {
            res.status(400).json({ success: false, message: '没有需要更新的字段' });
            return;
        }
        params.push(id, departmentId);
        await db_1.default.execute(`UPDATE teaching_arrangements SET ${updates.join(', ')} WHERE id = ? AND department_id = ?`, params);
        res.json({ success: true, message: '更新成功' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '更新失败' });
    }
};
exports.updateCourse = updateCourse;
// 删除课程安排
const deleteCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const departmentId = req.user?.department_id;
        await db_1.default.execute(`DELETE FROM teaching_arrangements WHERE id = ? AND department_id = ?`, [id, departmentId]);
        res.json({ success: true, message: '删除成功' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '删除失败' });
    }
};
exports.deleteCourse = deleteCourse;
// 获取教师课表
const getTeacherSchedule = async (req, res) => {
    try {
        const { teacherId } = req.params;
        const departmentId = req.user?.department_id;
        const result = await db_1.default.execute(`SELECT ta.*, c.name as class_name
       FROM teaching_arrangements ta
       JOIN classes c ON ta.class_id = c.id
       WHERE ta.teacher_id = ? AND ta.department_id = ?
       ORDER BY ta.schedule`, [teacherId, departmentId]);
        const schedule = result.rows || [];
        res.json({ success: true, data: schedule });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取课表失败' });
    }
};
exports.getTeacherSchedule = getTeacherSchedule;
// 获取班级列表
const getClasses = async (req, res) => {
    try {
        const departmentId = req.user?.department_id;
        const { page = 1, pageSize = 1000 } = req.query;
        const result = await db_1.default.execute(`SELECT id, name FROM classes WHERE department_id = ? ORDER BY name LIMIT ? OFFSET ?`, [departmentId, Number(pageSize), (Number(page) - 1) * Number(pageSize)]);
        const classes = result.rows || [];
        res.json({ success: true, data: { list: classes, total: classes.length } });
    }
    catch (error) {
        res.status(500).json({ success: false, message: '获取班级列表失败' });
    }
};
exports.getClasses = getClasses;
