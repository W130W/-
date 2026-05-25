"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteZone = exports.createZone = exports.deleteMaterial = exports.updateMaterial = exports.syncProgress = exports.getMaterialDetail = exports.getAllMaterials = exports.getMyMaterials = exports.getMaterials = exports.createMaterial = exports.getMyZones = exports.toggleZone = exports.getZones = void 0;
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const db_1 = __importDefault(require("../database/db"));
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
const getZones = async (req, res) => {
    try {
        console.log('[LEARNING] 开始获取学习专区列表');
        const { school_id, department_id } = req.query;
        let baseSql = 'SELECT * FROM zones';
        let baseArgs = [];
        // 管理员和系主任按院系过滤，学生和老师只能查看自己方向的专区
        if (department_id) {
            baseSql += ' WHERE department_id = ?';
            baseArgs.push(Number(department_id));
        }
        else if (req.user && req.user.direction && ['student', 'teacher'].includes(req.user.role)) {
            baseSql += ' WHERE slug = ?';
            baseArgs.push(req.user.direction);
        }
        baseSql += ' ORDER BY id ASC';
        console.log(`[LEARNING] 查询SQL: ${baseSql}, 参数: ${JSON.stringify(baseArgs)}`);
        const r = await db_1.default.execute({ sql: baseSql, args: baseArgs });
        const rows = r.rows;
        console.log(`[LEARNING] 查询到 ${rows.length} 个专区`);
        if (rows.length === 0) {
            res.json({ code: 200, data: rows });
            console.log('[LEARNING] 响应已发送');
            return;
        }
        // 获取用户所在的院系ID（用于强制过滤）
        const userDeptId = req.user?.department_id;
        const filterDeptId = department_id ? Number(department_id) : userDeptId;
        // 一次性获取所有方向的学生统计，避免 N+1 查询
        const zoneSlugs = rows.map((z) => z.slug);
        const placeholders = zoneSlugs.map(() => '?').join(',');
        let countSql = `
      SELECT u.direction, COUNT(*) as c 
      FROM users u 
      WHERE u.direction IN (${placeholders}) 
        AND u.status = 'active' 
        AND u.role = 'student'
    `;
        const countArgs = [...zoneSlugs];
        if (filterDeptId) {
            countSql += ' AND u.department_id = ?';
            countArgs.push(filterDeptId);
        }
        else if (school_id) {
            countSql += ' AND u.school_id = ?';
            countArgs.push(Number(school_id));
        }
        countSql += ' GROUP BY u.direction';
        const countResult = await db_1.default.execute({ sql: countSql, args: countArgs });
        const countMap = {};
        for (const row of countResult.rows) {
            countMap[row.direction] = row.c;
        }
        // 填充学生统计
        for (const z of rows) {
            z.student_count = countMap[z.slug] || 0;
        }
        res.json({ code: 200, data: rows });
        console.log('[LEARNING] 响应已发送');
    }
    catch (err) {
        console.error('[LEARNING ERROR]', err);
        res.status(500).json({ code: 500, message: '服务器错误' });
    }
};
exports.getZones = getZones;
const toggleZone = async (req, res) => {
    const { zone_id } = req.body;
    if (!zone_id) {
        res.status(400).json({ code: 400, message: '专区ID不能为空' });
        return;
    }
    const existing = await db_1.default.execute({ sql: 'SELECT id FROM student_zones WHERE student_id = ? AND zone_id = ?', args: [req.user.id, zone_id] });
    if (existing.rows.length > 0) {
        await db_1.default.execute({ sql: 'DELETE FROM student_zones WHERE student_id = ? AND zone_id = ?', args: [req.user.id, zone_id] });
        res.json({ code: 200, message: '已取消选择该专区' });
    }
    else {
        await db_1.default.execute({ sql: 'INSERT INTO student_zones (student_id, zone_id) VALUES (?, ?)', args: [req.user.id, zone_id] });
        res.json({ code: 200, message: '已加入该专区' });
    }
};
exports.toggleZone = toggleZone;
const getMyZones = async (req, res) => {
    const r = await db_1.default.execute({ sql: 'SELECT z.* FROM zones z JOIN student_zones sz ON z.id = sz.zone_id WHERE sz.student_id = ?', args: [req.user.id] });
    res.json({ code: 200, data: r.rows });
};
exports.getMyZones = getMyZones;
const createMaterial = async (req, res) => {
    const { zone_id, title, description, type, required_duration } = req.body;
    let { content } = req.body;
    if (!zone_id || !title || !type) {
        res.status(400).json({ code: 400, message: '专区、标题、类型均为必填项' });
        return;
    }
    if (!['video', 'pdf', 'article', 'link', 'image', 'file'].includes(type)) {
        res.status(400).json({ code: 400, message: '无效的资料类型' });
        return;
    }
    // 图片/文件/视频类型：优先使用上传的文件
    const files = req.files;
    const uploadedFile = files?.['image']?.[0] || files?.['file']?.[0] || req.file;
    let storedFilename = null;
    if ((type === 'image' || type === 'file' || type === 'video') && uploadedFile) {
        storedFilename = getStoredFilename(uploadedFile);
        content = `/uploads/${storedFilename}`;
    }
    if (!content) {
        res.status(400).json({ code: 400, message: '内容不能为空，请填写链接或上传文件' });
        return;
    }
    const file_path = storedFilename ? `/uploads/${storedFilename}` : null;
    const result = await db_1.default.execute({
        sql: 'INSERT INTO learning_materials (zone_id, title, description, type, content, file_path, required_duration, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        args: [zone_id, title, description || null, type, content, file_path, required_duration || 0, req.user.id]
    });
    res.status(201).json({ code: 201, message: '学习资料发布成功', data: { id: Number(result.lastInsertRowid) } });
};
exports.createMaterial = createMaterial;
const getMaterials = async (req, res) => {
    const { zone_id } = req.params;
    const { page = 1, pageSize = 12, keyword = '', type = '' } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);
    // 非管理员：校验该专区是否属于用户的方向
    if (req.user.role !== 'admin' && req.user.direction) {
        const zone = (await db_1.default.execute({ sql: 'SELECT slug FROM zones WHERE id = ?', args: [zone_id] })).rows[0];
        if (zone && zone.slug !== req.user.direction) {
            res.status(403).json({ code: 403, message: '只能查看本方向的学习资料' });
            return;
        }
    }
    let where = 'WHERE lm.zone_id = ?';
    const args = [zone_id];
    if (keyword) {
        where += ' AND (lm.title LIKE ? OR lm.description LIKE ?)';
        args.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (type) {
        where += ' AND lm.type = ?';
        args.push(type);
    }
    const countResult = await db_1.default.execute({ sql: `SELECT COUNT(*) as c FROM learning_materials lm ${where}`, args });
    const total = countResult.rows[0].c;
    let listResult;
    if (req.user.role === 'student') {
        listResult = await db_1.default.execute({ sql: `SELECT lm.*, u.real_name as teacher_name, u.role as creator_role, COALESCE(lp.duration_seconds,0) as my_duration, COALESCE(lp.is_completed,0) as is_completed FROM learning_materials lm JOIN users u ON lm.created_by = u.id LEFT JOIN learning_progress lp ON lm.id = lp.material_id AND lp.student_id = ? ${where} ORDER BY lm.created_at DESC LIMIT ? OFFSET ?`, args: [req.user.id, ...args, Number(pageSize), offset] });
    }
    else {
        listResult = await db_1.default.execute({ sql: `SELECT lm.*, u.real_name as teacher_name, u.role as creator_role, (SELECT COUNT(*) FROM learning_progress lp WHERE lp.material_id = lm.id AND lp.is_completed = 1) as completed_count FROM learning_materials lm JOIN users u ON lm.created_by = u.id ${where} ORDER BY lm.created_at DESC LIMIT ? OFFSET ?`, args: [...args, Number(pageSize), offset] });
    }
    res.json({ code: 200, data: { list: listResult.rows, total, page: Number(page), pageSize: Number(pageSize) } });
};
exports.getMaterials = getMaterials;
// 学生获取已加入专区的资料
const getMyMaterials = async (req, res) => {
    const { page = 1, pageSize = 12, keyword = '', type = '' } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);
    const userId = req.user.id;
    let where = '';
    const args = [userId];
    if (keyword) {
        where += ' AND (lm.title LIKE ? OR lm.description LIKE ?)';
        args.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (type) {
        where += ' AND lm.type = ?';
        args.push(type);
    }
    // 获取学生已加入的专区ID
    const myZonesResult = await db_1.default.execute({
        sql: 'SELECT zone_id FROM user_zones WHERE user_id = ?',
        args: [userId]
    });
    const myZoneIds = myZonesResult.rows.map(z => z.zone_id);
    if (myZoneIds.length === 0) {
        res.json({ code: 200, data: { list: [], total: 0, page: Number(page), pageSize: Number(pageSize) } });
        return;
    }
    const zonePlaceholders = myZoneIds.map(() => '?').join(',');
    args.push(...myZoneIds);
    const countSql = `SELECT COUNT(*) as c FROM learning_materials lm WHERE lm.zone_id IN (${zonePlaceholders})${where}`;
    const countArgs = [...myZoneIds, ...args.slice(1)];
    const countResult = await db_1.default.execute({ sql: countSql, args: countArgs });
    const total = countResult.rows[0].c;
    const listSql = `SELECT lm.*, u.real_name as teacher_name, u.role as creator_role, COALESCE(lp.duration_seconds,0) as my_duration, COALESCE(lp.is_completed,0) as is_completed 
                   FROM learning_materials lm 
                   JOIN users u ON lm.created_by = u.id 
                   LEFT JOIN learning_progress lp ON lm.id = lp.material_id AND lp.student_id = ? 
                   WHERE lm.zone_id IN (${zonePlaceholders})${where} 
                   ORDER BY lm.created_at DESC 
                   LIMIT ? OFFSET ?`;
    const queryArgs = [];
    if (keyword)
        queryArgs.push(`%${keyword}%`, `%${keyword}%`);
    if (type)
        queryArgs.push(type);
    const listArgs = [userId, ...myZoneIds, ...queryArgs, Number(pageSize), offset];
    const listResult = await db_1.default.execute({ sql: listSql, args: listArgs });
    res.json({ code: 200, data: { list: listResult.rows, total, page: Number(page), pageSize: Number(pageSize) } });
};
exports.getMyMaterials = getMyMaterials;
// 管理员获取所有资料
const getAllMaterials = async (req, res) => {
    const { page = 1, pageSize = 12, keyword = '', type = '' } = req.query;
    const offset = (Number(page) - 1) * Number(pageSize);
    let where = '';
    const args = [];
    if (keyword) {
        where += 'WHERE (lm.title LIKE ? OR lm.description LIKE ?)';
        args.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (type) {
        where += keyword ? ' AND' : 'WHERE';
        where += ' lm.type = ?';
        args.push(type);
    }
    const countSql = `SELECT COUNT(*) as c FROM learning_materials lm ${where}`;
    const countResult = await db_1.default.execute({ sql: countSql, args });
    const total = countResult.rows[0].c;
    const listSql = `SELECT lm.*, u.real_name as teacher_name, u.role as creator_role, z.name as zone_name,
                   (SELECT COUNT(*) FROM learning_progress lp WHERE lp.material_id = lm.id AND lp.is_completed = 1) as completed_count 
                   FROM learning_materials lm 
                   JOIN users u ON lm.created_by = u.id 
                   JOIN zones z ON lm.zone_id = z.id 
                   ${where} 
                   ORDER BY lm.created_at DESC 
                   LIMIT ? OFFSET ?`;
    const listArgs = [...args, Number(pageSize), offset];
    const listResult = await db_1.default.execute({ sql: listSql, args: listArgs });
    res.json({ code: 200, data: { list: listResult.rows, total, page: Number(page), pageSize: Number(pageSize) } });
};
exports.getAllMaterials = getAllMaterials;
const getMaterialDetail = async (req, res) => {
    const result = await db_1.default.execute({ sql: 'SELECT lm.*, u.real_name as teacher_name, u.role as creator_role, z.name as zone_name FROM learning_materials lm JOIN users u ON lm.created_by = u.id JOIN zones z ON lm.zone_id = z.id WHERE lm.id = ?', args: [req.params.id] });
    if (result.rows.length === 0) {
        res.status(404).json({ code: 404, message: '资料不存在' });
        return;
    }
    let progress = null;
    if (req.user.role === 'student') {
        const pr = await db_1.default.execute({ sql: 'SELECT * FROM learning_progress WHERE material_id = ? AND student_id = ?', args: [req.params.id, req.user.id] });
        progress = pr.rows[0] || null;
    }
    res.json({ code: 200, data: { ...result.rows[0], progress } });
};
exports.getMaterialDetail = getMaterialDetail;
const syncProgress = async (req, res) => {
    const { material_id, duration_seconds } = req.body;
    if (!material_id || duration_seconds === undefined) {
        res.status(400).json({ code: 400, message: '资料ID和学习时长不能为空' });
        return;
    }
    const matResult = await db_1.default.execute({ sql: 'SELECT required_duration FROM learning_materials WHERE id = ?', args: [material_id] });
    if (matResult.rows.length === 0) {
        res.status(404).json({ code: 404, message: '资料不存在' });
        return;
    }
    const required = matResult.rows[0].required_duration;
    const existing = await db_1.default.execute({ sql: 'SELECT duration_seconds FROM learning_progress WHERE material_id = ? AND student_id = ?', args: [material_id, req.user.id] });
    if (existing.rows.length > 0 && duration_seconds <= existing.rows[0].duration_seconds) {
        res.json({ code: 200, message: '进度已是最新', data: { duration_seconds: existing.rows[0].duration_seconds } });
        return;
    }
    const isCompleted = required > 0 ? (duration_seconds >= required ? 1 : 0) : 0;
    await db_1.default.execute({ sql: 'INSERT INTO learning_progress (material_id, student_id, duration_seconds, is_completed) VALUES (?, ?, ?, ?) ON CONFLICT(material_id, student_id) DO UPDATE SET duration_seconds = excluded.duration_seconds, is_completed = excluded.is_completed', args: [material_id, req.user.id, duration_seconds, isCompleted] });
    res.json({ code: 200, message: '进度同步成功', data: { duration_seconds, is_completed: isCompleted, required_duration: required } });
};
exports.syncProgress = syncProgress;
const updateMaterial = async (req, res) => {
    const { title, description, content, required_duration } = req.body;
    await db_1.default.execute({ sql: 'UPDATE learning_materials SET title = ?, description = ?, content = ?, required_duration = ? WHERE id = ?', args: [title, description || null, content, required_duration || 0, req.params.id] });
    res.json({ code: 200, message: '资料更新成功' });
};
exports.updateMaterial = updateMaterial;
const deleteMaterial = async (req, res) => {
    await db_1.default.execute({ sql: 'DELETE FROM learning_materials WHERE id = ?', args: [req.params.id] });
    res.json({ code: 200, message: '资料删除成功' });
};
exports.deleteMaterial = deleteMaterial;
// ==================== 方向（Zone）管理 ====================
// 管理员：创建方向
const createZone = async (req, res) => {
    const { name, slug, description, department_id } = req.body;
    if (!name?.trim() || !slug?.trim()) {
        res.status(400).json({ code: 400, message: '方向名称和标识不能为空' });
        return;
    }
    // slug 只允许字母、数字、连字符
    if (!/^[a-z0-9-]+$/.test(slug.trim())) {
        res.status(400).json({ code: 400, message: '标识只能包含小写字母、数字和连字符' });
        return;
    }
    try {
        const result = await db_1.default.execute({
            sql: 'INSERT INTO zones (name, slug, description, department_id) VALUES (?, ?, ?, ?)',
            args: [name.trim(), slug.trim(), description?.trim() || null, department_id || null]
        });
        res.status(201).json({ code: 201, message: '方向创建成功', data: { id: Number(result.lastInsertRowid) } });
    }
    catch (e) {
        if (e.message?.includes('UNIQUE')) {
            res.status(409).json({ code: 409, message: '方向名称或标识已存在' });
            return;
        }
        throw e;
    }
};
exports.createZone = createZone;
// 管理员：删除方向
const deleteZone = async (req, res) => {
    const { id } = req.params;
    const matCount = (await db_1.default.execute({ sql: 'SELECT COUNT(*) as c FROM learning_materials WHERE zone_id = ?', args: [id] })).rows[0];
    if (matCount.c > 0) {
        res.status(400).json({ code: 400, message: `该方向下还有 ${matCount.c} 个学习资料，请先删除资料` });
        return;
    }
    await db_1.default.execute({ sql: 'DELETE FROM student_zones WHERE zone_id = ?', args: [id] });
    await db_1.default.execute({ sql: 'DELETE FROM zones WHERE id = ?', args: [id] });
    res.json({ code: 200, message: '删除成功' });
};
exports.deleteZone = deleteZone;
