"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePassword = exports.updateProfile = exports.getProfile = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = __importDefault(require("../database/db"));
// JWT 密钥 - 固定值确保签发和验证一致
const JWT_SECRET = process.env.JWT_SECRET || 'xuebuhui_jwt_secret_2024_fixed';
const register = async (req, res) => {
    const { username, password, real_name, phone, school_id, department_id, direction } = req.body;
    if (!username || !password || !real_name) {
        res.status(400).json({ code: 400, message: '姓名、学号、密码均为必填项' });
        return;
    }
    if (username.length < 3 || username.length > 50) {
        res.status(400).json({ code: 400, message: '学号长度需在3-50字符之间' });
        return;
    }
    if (password.length < 6) {
        res.status(400).json({ code: 400, message: '密码长度不能少于6位' });
        return;
    }
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
        res.status(400).json({ code: 400, message: '手机号格式不正确' });
        return;
    }
    // 从数据库动态校验方向（不再硬编码）
    if (direction) {
        const zoneCheck = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [direction] })).rows;
        if (zoneCheck.length === 0) {
            res.status(400).json({ code: 400, message: '无效的学习方向' });
            return;
        }
    }
    try {
        const existing = await db_1.default.execute({ sql: 'SELECT id FROM users WHERE username = ?', args: [username] });
        if (existing.rows.length > 0) {
            res.status(409).json({ code: 409, message: '该学号已注册，请直接登录' });
            return;
        }
        const hashed = bcryptjs_1.default.hashSync(password, 10);
        const result = await db_1.default.execute({
            sql: 'INSERT INTO users (username, password, real_name, role, phone, school_id, department_id, direction) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            args: [username, hashed, real_name, 'student', phone || null, school_id || null, department_id || null, direction || null]
        });
        const newUserId = Number(result.lastInsertRowid);
        // 选了方向：加入对应专区（学生和老师都需要，老师也要能看到该方向的资料）
        if (direction) {
            const zone = (await db_1.default.execute({ sql: 'SELECT id FROM zones WHERE slug = ?', args: [direction] })).rows[0];
            if (zone) {
                await db_1.default.execute({
                    sql: 'INSERT OR IGNORE INTO user_zones (user_id, zone_id) VALUES (?, ?)',
                    args: [newUserId, zone.id]
                });
            }
        }
        res.status(201).json({ code: 201, message: '注册成功', data: { id: newUserId } });
    }
    catch (e) {
        res.status(500).json({ code: 500, message: e.message || '服务器错误' });
    }
};
exports.register = register;
const login = async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
        return;
    }
    try {
        const result = await db_1.default.execute({ sql: 'SELECT * FROM users WHERE username = ?', args: [username] });
        if (result.rows.length === 0) {
            res.status(401).json({ code: 401, message: '用户名或密码错误' });
            return;
        }
        const user = result.rows[0];
        if (user.status === 'disabled') {
            res.status(403).json({ code: 403, message: '账号已被禁用，请联系管理员' });
            return;
        }
        if (!bcryptjs_1.default.compareSync(password, user.password)) {
            res.status(401).json({ code: 401, message: '用户名或密码错误' });
            return;
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, username: user.username, role: user.role, real_name: user.real_name }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ code: 200, message: '登录成功', data: { token, user: { id: user.id, username: user.username, real_name: user.real_name, role: user.role, department_id: user.department_id, gender: user.gender, phone: user.phone } } });
    }
    catch (e) {
        res.status(500).json({ code: 500, message: e.message || '服务器错误' });
    }
};
exports.login = login;
const getProfile = async (req, res) => {
    const result = await db_1.default.execute({ sql: 'SELECT id, username, real_name, role, status, avatar, phone, gender, direction, school_id, department_id, created_at FROM users WHERE id = ?', args: [req.user.id] });
    if (result.rows.length === 0) {
        res.status(404).json({ code: 404, message: '用户不存在' });
        return;
    }
    const user = result.rows[0];
    if (user.school_id) {
        const s = (await db_1.default.execute({ sql: 'SELECT name FROM schools WHERE id = ?', args: [user.school_id] })).rows[0];
        user.school_name = s?.name || null;
    }
    if (user.department_id) {
        const d = (await db_1.default.execute({ sql: 'SELECT name FROM departments WHERE id = ?', args: [user.department_id] })).rows[0];
        user.department_name = d?.name || null;
    }
    res.json({ code: 200, data: user });
};
exports.getProfile = getProfile;
const updateProfile = async (req, res) => {
    const { real_name, gender, phone } = req.body;
    console.log(`[UPDATE PROFILE] 用户ID: ${req.user.id}, 收到数据:`, { real_name, gender, phone });
    if (!real_name?.trim()) {
        res.status(400).json({ code: 400, message: '姓名不能为空' });
        return;
    }
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
        res.status(400).json({ code: 400, message: '手机号格式不正确' });
        return;
    }
    if (gender && !['male', 'female'].includes(gender)) {
        res.status(400).json({ code: 400, message: '性别格式不正确' });
        return;
    }
    const currentUserResult = await db_1.default.execute({ sql: 'SELECT gender FROM users WHERE id = ?', args: [req.user.id] });
    const currentGender = currentUserResult.rows[0]?.gender;
    console.log(`[UPDATE PROFILE] 当前性别: ${currentGender}`);
    // 只有当前已有性别且尝试修改为不同性别时才拒绝
    if (currentGender && gender && currentGender !== gender) {
        res.status(400).json({ code: 400, message: '性别填写后不可修改，如需修改请联系管理员' });
        return;
    }
    // 确定要更新的性别值：如果提供了新性别且当前为空，使用新性别；否则使用当前性别
    const newGender = (gender && !currentGender) ? gender : currentGender;
    console.log(`[UPDATE PROFILE] newGender: ${newGender}, phone: ${phone}`);
    console.log(`[UPDATE PROFILE] 执行SQL: UPDATE users SET real_name = ?, gender = ?, phone = ? WHERE id = ?`);
    console.log(`[UPDATE PROFILE] 参数: [${real_name.trim()}, ${newGender || null}, ${phone || null}, ${req.user.id}]`);
    await db_1.default.execute({
        sql: 'UPDATE users SET real_name = ?, gender = ?, phone = ? WHERE id = ?',
        args: [real_name.trim(), newGender || null, phone || null, req.user.id]
    });
    // 验证更新结果
    const updatedResult = await db_1.default.execute({ sql: 'SELECT real_name, gender, phone FROM users WHERE id = ?', args: [req.user.id] });
    const updatedUser = updatedResult.rows[0];
    console.log(`[UPDATE PROFILE] 更新后数据:`, updatedUser);
    res.json({ code: 200, message: '资料更新成功' });
};
exports.updateProfile = updateProfile;
const changePassword = async (req, res) => {
    const { old_password, new_password } = req.body;
    if (!old_password || !new_password) {
        res.status(400).json({ code: 400, message: '旧密码和新密码不能为空' });
        return;
    }
    if (new_password.length < 6) {
        res.status(400).json({ code: 400, message: '新密码长度不能少于6位' });
        return;
    }
    const result = await db_1.default.execute({ sql: 'SELECT password FROM users WHERE id = ?', args: [req.user.id] });
    const user = result.rows[0];
    if (!bcryptjs_1.default.compareSync(old_password, user.password)) {
        res.status(400).json({ code: 400, message: '旧密码不正确' });
        return;
    }
    await db_1.default.execute({ sql: 'UPDATE users SET password = ? WHERE id = ?', args: [bcryptjs_1.default.hashSync(new_password, 10), req.user.id] });
    res.json({ code: 200, message: '密码修改成功，请重新登录' });
};
exports.changePassword = changePassword;
