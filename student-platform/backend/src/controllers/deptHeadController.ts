import { Response } from 'express';
import db from '../database/db';
import { AuthRequest } from '../middleware/auth';

// 获取本系学生列表
export const getDepartmentStudents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;
    if (!departmentId) {
      res.status(400).json({ success: false, message: '未分配院系' });
      return;
    }

    const { page = 1, pageSize = 20, keyword = '', status = '', direction = '' } = req.query;
    
    let query = `
      SELECT u.*,
        (SELECT c.name FROM class_students cs JOIN classes c ON cs.class_id = c.id WHERE cs.student_id = u.id LIMIT 1) as class_name
      FROM users u
      WHERE u.role = 'student' AND u.department_id = ?
    `;
    const params: any[] = [departmentId];

    if (keyword) {
      query += " AND (u.username LIKE ? OR u.real_name LIKE ?)";
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (status) {
      query += " AND u.status = ?";
      params.push(status);
    }
    if (direction) {
      query += " AND u.direction = ?";
      params.push(direction);
    }

    query += " ORDER BY u.created_at DESC LIMIT ? OFFSET ?";
    params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));

    const result = await db.execute(query, params);
    const students = result.rows || [];

    const countResult = await db.execute(
      `SELECT COUNT(*) as total FROM users WHERE role = 'student' AND department_id = ?`,
      [departmentId]
    );
    const total = (countResult.rows?.[0] as any)?.total || 0;

    res.json({ success: true, data: { list: students, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取学生列表失败' });
  }
};

// 获取学生详情
export const getStudentDetail = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const departmentId = req.user?.department_id;

    const result = await db.execute(
      `SELECT u.*,
        (SELECT c.name FROM class_students cs JOIN classes c ON cs.class_id = c.id WHERE cs.student_id = u.id LIMIT 1) as class_name
       FROM users u
       WHERE u.id = ? AND u.role = 'student' AND u.department_id = ?`,
      [id, departmentId]
    );

    const student = result.rows?.[0];
    if (!student) {
      res.status(404).json({ success: false, message: '学生不存在' });
      return;
    }

    res.json({ success: true, data: student });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取学生详情失败' });
  }
};

// 更新学生信息
export const updateStudentInfo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { real_name, phone, email, direction, status } = req.body;
    const departmentId = req.user?.department_id;

    const updates: string[] = [];
    const params: any[] = [];

    if (real_name) {
      updates.push("real_name = ?");
      params.push(real_name);
    }
    if (phone) {
      updates.push("phone = ?");
      params.push(phone);
    }
    if (email) {
      updates.push("email = ?");
      params.push(email);
    }
    if (direction) {
      updates.push("direction = ?");
      params.push(direction);
    }
    if (status) {
      updates.push("status = ?");
      params.push(status);
    }

    if (updates.length === 0) {
      res.status(400).json({ success: false, message: '没有需要更新的字段' });
      return;
    }

    params.push(id, departmentId);

    await db.execute(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ? AND department_id = ?`,
      params
    );

    res.json({ success: true, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新失败' });
  }
};

// 删除学生
export const deleteStudent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const departmentId = req.user?.department_id;

    await db.execute(
      `DELETE FROM users WHERE id = ? AND role = 'student' AND department_id = ?`,
      [id, departmentId]
    );

    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除失败' });
  }
};

// 创建学生异动申请
export const createStudentChange = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { student_id, change_type, reason, target_department_id, target_school_id } = req.body;
    const departmentId = req.user?.department_id;
    const createdBy = req.user?.id;

    await db.execute(
      `INSERT INTO student_changes 
       (student_id, change_type, reason, target_department_id, target_school_id, department_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [student_id, change_type, reason, target_department_id || null, target_school_id || null, departmentId, createdBy]
    );

    res.json({ success: true, message: '申请已提交' });
  } catch (error) {
    res.status(500).json({ success: false, message: '提交失败' });
  }
};

// 获取异动申请列表
export const getStudentChanges = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;
    const { page = 1, pageSize = 20, status = '', change_type = '' } = req.query;

    let query = `
      SELECT sc.*, u.real_name as student_name, d.name as target_dept_name, s.name as target_school_name
      FROM student_changes sc
      JOIN users u ON sc.student_id = u.id
      LEFT JOIN departments d ON sc.target_department_id = d.id
      LEFT JOIN schools s ON sc.target_school_id = s.id
      WHERE sc.department_id = ?
    `;
    const params: any[] = [departmentId];

    if (status) {
      query += " AND sc.status = ?";
      params.push(status);
    }
    if (change_type) {
      query += " AND sc.change_type = ?";
      params.push(change_type);
    }

    query += " ORDER BY sc.created_at DESC LIMIT ? OFFSET ?";
    params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));

    const result = await db.execute(query, params);
    const changes = result.rows || [];

    const countResult = await db.execute(
      `SELECT COUNT(*) as total FROM student_changes WHERE department_id = ?`,
      [departmentId]
    );
    const total = (countResult.rows?.[0] as any)?.total || 0;

    res.json({ success: true, data: { list: changes, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取申请列表失败' });
  }
};

// 审核异动申请
export const approveStudentChange = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { approved, comment } = req.body;
    const approvedBy = req.user?.id;
    const departmentId = req.user?.department_id;

    const result = await db.execute(
      `SELECT * FROM student_changes WHERE id = ? AND department_id = ?`,
      [id, departmentId]
    );
    const change = result.rows?.[0] as any;
    if (!change) {
      res.status(404).json({ success: false, message: '申请不存在' });
      return;
    }

    if (change.status !== 'pending') {
      res.status(400).json({ success: false, message: '申请已处理' });
      return;
    }

    const newStatus = approved ? 'approved' : 'rejected';
    
    await db.execute(
      `UPDATE student_changes 
       SET status = ?, approved_by = ?, approved_at = datetime('now','localtime'), comment = ? 
       WHERE id = ?`,
      [newStatus, approvedBy, comment || null, id]
    );

    // 如果批准退学，更新学生状态
    if (approved && change.change_type === 'withdraw') {
      await db.execute(
        `UPDATE users SET status = 'withdrawn' WHERE id = ?`,
        [change.student_id]
      );
    }

    // 如果批准休学，更新学生状态
    if (approved && change.change_type === 'suspension') {
      await db.execute(
        `UPDATE users SET status = 'suspended' WHERE id = ?`,
        [change.student_id]
      );
    }

    // 如果批准复学，更新学生状态
    if (approved && change.change_type === 'resume') {
      await db.execute(
        `UPDATE users SET status = 'active' WHERE id = ?`,
        [change.student_id]
      );
    }

    // 如果批准转专业，更新学生院系
    if (approved && change.change_type === 'major_change' && change.target_department_id) {
      await db.execute(
        `UPDATE users SET department_id = ? WHERE id = ?`,
        [change.target_department_id, change.student_id]
      );
    }

    res.json({ success: true, message: approved ? '已批准' : '已拒绝' });
  } catch (error) {
    res.status(500).json({ success: false, message: '审核失败' });
  }
};

// 创建奖惩记录
export const createStudentAward = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { student_id, award_type, title, description, points } = req.body;
    const departmentId = req.user?.department_id;
    const createdBy = req.user?.id;

    await db.execute(
      `INSERT INTO student_awards 
       (student_id, award_type, title, description, points, department_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [student_id, award_type, title, description || null, points || 0, departmentId, createdBy]
    );

    res.json({ success: true, message: '奖惩记录已添加' });
  } catch (error) {
    res.status(500).json({ success: false, message: '添加失败' });
  }
};

// 获取奖惩记录列表
export const getStudentAwards = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;
    const { page = 1, pageSize = 20, award_type = '' } = req.query;

    let query = `
      SELECT sa.*, u.real_name as student_name
      FROM student_awards sa
      JOIN users u ON sa.student_id = u.id
      WHERE sa.department_id = ?
    `;
    const params: any[] = [departmentId];

    if (award_type) {
      query += " AND sa.award_type = ?";
      params.push(award_type);
    }

    query += " ORDER BY sa.created_at DESC LIMIT ? OFFSET ?";
    params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));

    const result = await db.execute(query, params);
    const awards = result.rows || [];

    const countResult = await db.execute(
      `SELECT COUNT(*) as total FROM student_awards WHERE department_id = ?`,
      [departmentId]
    );
    const total = (countResult.rows?.[0] as any)?.total || 0;

    res.json({ success: true, data: { list: awards, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取奖惩记录失败' });
  }
};

// 删除奖惩记录
export const deleteStudentAward = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const departmentId = req.user?.department_id;

    await db.execute(
      `DELETE FROM student_awards WHERE id = ? AND department_id = ?`,
      [id, departmentId]
    );

    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除失败' });
  }
};

// 获取学籍统计
export const getStudentStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;

    // 总人数
    const totalResult = await db.execute(
      `SELECT COUNT(*) as total FROM users WHERE role = 'student' AND department_id = ?`,
      [departmentId]
    );
    const total = (totalResult.rows?.[0] as any)?.total || 0;

    // 在册人数
    const activeResult = await db.execute(
      `SELECT COUNT(*) as count FROM users WHERE role = 'student' AND department_id = ? AND status = 'active'`,
      [departmentId]
    );
    const active_count = (activeResult.rows?.[0] as any)?.count || 0;

    // 休学人数
    const suspendedResult = await db.execute(
      `SELECT COUNT(*) as count FROM users WHERE role = 'student' AND department_id = ? AND status = 'suspended'`,
      [departmentId]
    );
    const suspended_count = (suspendedResult.rows?.[0] as any)?.count || 0;

    // 退学人数
    const withdrawnResult = await db.execute(
      `SELECT COUNT(*) as count FROM users WHERE role = 'student' AND department_id = ? AND status = 'withdrawn'`,
      [departmentId]
    );
    const withdrawn_count = (withdrawnResult.rows?.[0] as any)?.count || 0;

    // 报到率 (假设注册人数为总人数，在册人数/总人数)
    const enrollment_rate = total > 0 ? `${((active_count + suspended_count) / total * 100).toFixed(1)}%` : '0%';

    // 流失率 (退学人数/总人数)
    const dropout_rate = total > 0 ? `${(withdrawn_count / total * 100).toFixed(1)}%` : '0%';

    // 按班级统计
    const classStatsResult = await db.execute(
      `SELECT c.name as class_name, COUNT(cs.student_id) as count
       FROM classes c
       LEFT JOIN class_students cs ON c.id = cs.class_id
       LEFT JOIN users u ON cs.student_id = u.id AND u.role = 'student' AND u.department_id = ?
       WHERE c.department_id = ?
       GROUP BY c.id, c.name
       ORDER BY count DESC`,
      [departmentId, departmentId]
    );
    const class_stats = classStatsResult.rows || [];

    // 按方向统计
    const directionStatsResult = await db.execute(
      `SELECT direction, COUNT(id) as count
       FROM users
       WHERE role = 'student' AND department_id = ?
       GROUP BY direction
       ORDER BY count DESC`,
      [departmentId]
    );
    const direction_stats = directionStatsResult.rows || [];

    // 老师统计
    const teacherTotalResult = await db.execute(
      `SELECT COUNT(*) as total FROM users WHERE role = 'teacher' AND department_id = ?`,
      [departmentId]
    );
    const teacher_total = (teacherTotalResult.rows?.[0] as any)?.total || 0;

    // 老师在各班统计（通过班级关联的老师）
    const teacherClassStatsResult = await db.execute(
      `SELECT c.name as class_name, COUNT(DISTINCT ct.teacher_id) as count
       FROM classes c
       LEFT JOIN class_teachers ct ON c.id = ct.class_id
       WHERE c.department_id = ?
       GROUP BY c.id, c.name
       ORDER BY count DESC`,
      [departmentId]
    );
    const teacher_class_stats = teacherClassStatsResult.rows || [];

    res.json({
      success: true,
      data: {
        total,
        active_count,
        suspended_count,
        withdrawn_count,
        enrollment_rate,
        dropout_rate,
        class_stats,
        direction_stats,
        teacher_total,
        teacher_class_stats,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取统计数据失败' });
  }
};

// 获取本院系老师列表
export const getDepartmentTeachers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;
    if (!departmentId) {
      res.status(400).json({ success: false, message: '未分配院系' });
      return;
    }

    const { page = 1, pageSize = 20, keyword = '', status = '' } = req.query;
    
    let query = `
      SELECT u.*, d.name as department_name
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.role = 'teacher' AND u.department_id = ?
    `;
    const params: any[] = [departmentId];

    if (keyword) {
      query += " AND (u.username LIKE ? OR u.real_name LIKE ?)";
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (status) {
      query += " AND u.status = ?";
      params.push(status);
    }

    query += " ORDER BY u.created_at DESC LIMIT ? OFFSET ?";
    params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));

    const result = await db.execute(query, params);
    const teachers = result.rows || [];

    const countResult = await db.execute(
      `SELECT COUNT(*) as total FROM users WHERE role = 'teacher' AND department_id = ?`,
      [departmentId]
    );
    const total = (countResult.rows?.[0] as any)?.total || 0;

    res.json({ success: true, data: { list: teachers, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取老师列表失败' });
  }
};

// 更新老师信息
export const updateTeacherInfo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { real_name, phone, email, direction, status } = req.body;
    const departmentId = req.user?.department_id;

    const updates: string[] = [];
    const params: any[] = [];

    if (real_name) {
      updates.push("real_name = ?");
      params.push(real_name);
    }
    if (phone) {
      updates.push("phone = ?");
      params.push(phone);
    }
    if (email) {
      updates.push("email = ?");
      params.push(email);
    }
    if (direction) {
      updates.push("direction = ?");
      params.push(direction);
    }
    if (status) {
      updates.push("status = ?");
      params.push(status);
    }

    if (updates.length === 0) {
      res.status(400).json({ success: false, message: '没有需要更新的字段' });
      return;
    }

    params.push(id);
    params.push(departmentId);

    await db.execute({
      sql: `UPDATE users SET ${updates.join(', ')} WHERE id = ? AND department_id = ? AND role = 'teacher'`,
      args: params
    });

    res.json({ success: true, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新失败' });
  }
};

// 删除老师
export const deleteTeacher = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const departmentId = req.user?.department_id;

    await db.execute({
      sql: `DELETE FROM users WHERE id = ? AND department_id = ? AND role = 'teacher'`,
      args: [id, departmentId]
    });

    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除失败' });
  }
};

// 获取学生测验成绩平均分排名
export const getStudentExamScoreRanking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;
    const { page = 1, pageSize = 20 } = req.query;

    const query = `
      SELECT 
        u.id as student_id,
        u.username,
        u.real_name as student_name,
        u.direction,
        COUNT(DISTINCT es.exam_id) as exam_count,
        AVG(CAST(es.score AS REAL) / e.total_score * 100) as avg_score
      FROM users u
      LEFT JOIN exam_scores es ON u.id = es.student_id AND es.score IS NOT NULL
      LEFT JOIN exams e ON es.exam_id = e.id
      WHERE u.role = 'student' AND u.department_id = ?
      GROUP BY u.id, u.username, u.real_name, u.direction
      HAVING COUNT(DISTINCT es.exam_id) > 0
      ORDER BY avg_score DESC, exam_count DESC
      LIMIT ? OFFSET ?
    `;

    const result = await db.execute(query, [departmentId, Number(pageSize), (Number(page) - 1) * Number(pageSize)]);
    const rankings = result.rows || [];

    const countResult = await db.execute(
      `SELECT COUNT(DISTINCT u.id) as total
       FROM users u
       JOIN exam_scores es ON u.id = es.student_id AND es.score IS NOT NULL
       WHERE u.role = 'student' AND u.department_id = ?`,
      [departmentId]
    );
    const total = (countResult.rows?.[0] as any)?.total || 0;

    res.json({ success: true, data: { list: rankings, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取成绩排名失败' });
  }
};

// 获取班级列表
export const getClasses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;
    const { page = 1, pageSize = 1000 } = req.query;

    const result = await db.execute(
      `SELECT id, name FROM classes WHERE department_id = ? ORDER BY name LIMIT ? OFFSET ?`,
      [departmentId, Number(pageSize), (Number(page) - 1) * Number(pageSize)]
    );

    const classes = result.rows || [];
    res.json({ success: true, data: { list: classes, total: classes.length } });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取班级列表失败' });
  }
};

// 获取本院系公告通知列表
export const getDepartmentNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;

    const result = await db.execute(
      `SELECT * FROM dept_notifications 
       WHERE department_id = ? 
       ORDER BY created_at DESC`,
      [departmentId]
    );

    res.json({ success: true, data: result.rows || [] });
  } catch (error) {
    console.error('获取公告列表失败:', error);
    res.status(500).json({ success: false, message: '获取公告列表失败' });
  }
};

// 创建公告通知
export const createDepartmentNotification = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const departmentId = req.user?.department_id;
    const { title, content, type = 'teaching', target_audience = 'all' } = req.body;

    if (!title || !content) {
      res.status(400).json({ success: false, message: '请填写标题和内容' });
      return;
    }

    await db.execute(
      `INSERT INTO dept_notifications 
       (department_id, title, content, type, target_audience, status, created_by)
       VALUES (?, ?, ?, ?, ?, 'published', ?)`,
      [departmentId, title, content, type, target_audience, req.user?.id]
    );

    res.json({ success: true, message: '发布成功' });
  } catch (error) {
    console.error('创建公告失败:', error);
    res.status(500).json({ success: false, message: '发布失败' });
  }
};

// 更新公告通知
export const updateDepartmentNotification = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const departmentId = req.user?.department_id;
    const { title, content, type, target_audience } = req.body;

    const updates: string[] = [];
    const params: any[] = [];

    if (title) {
      updates.push("title = ?");
      params.push(title);
    }
    if (content) {
      updates.push("content = ?");
      params.push(content);
    }
    if (type) {
      updates.push("type = ?");
      params.push(type);
    }
    if (target_audience) {
      updates.push("target_audience = ?");
      params.push(target_audience);
    }

    if (updates.length === 0) {
      res.status(400).json({ success: false, message: '没有需要更新的字段' });
      return;
    }

    params.push(id, departmentId);

    await db.execute(
      `UPDATE dept_notifications 
       SET ${updates.join(', ')}, updated_at = datetime('now','localtime')
       WHERE id = ? AND department_id = ?`,
      params
    );

    res.json({ success: true, message: '更新成功' });
  } catch (error) {
    console.error('更新公告失败:', error);
    res.status(500).json({ success: false, message: '更新失败' });
  }
};

// 更新公告状态
export const updateNotificationStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const departmentId = req.user?.department_id;
    const { status } = req.body;

    await db.execute(
      `UPDATE dept_notifications 
       SET status = ?
       WHERE id = ? AND department_id = ?`,
      [status, id, departmentId]
    );

    res.json({ success: true, message: '状态更新成功' });
  } catch (error) {
    console.error('更新公告状态失败:', error);
    res.status(500).json({ success: false, message: '更新失败' });
  }
};

// 删除公告通知
export const deleteDepartmentNotification = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const departmentId = req.user?.department_id;

    await db.execute(
      `DELETE FROM dept_notifications 
       WHERE id = ? AND department_id = ?`,
      [id, departmentId]
    );

    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('删除公告失败:', error);
    res.status(500).json({ success: false, message: '删除失败' });
  }
};
