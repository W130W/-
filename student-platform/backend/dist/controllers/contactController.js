"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshGroupCode = exports.dissolveGroup = exports.leaveGroup = exports.sendMessage = exports.getMessages = exports.getGroupDetail = exports.getMyGroups = exports.joinGroup = exports.createGroup = exports.getContacts = void 0;
const db_1 = __importDefault(require("../database/db"));
// ==================== 通讯录 ====================
// 获取通讯录（所有老师和学生，按角色分组）
const getContacts = async (req, res) => {
    const { keyword } = req.query;
    let where = "WHERE role IN ('student','teacher') AND status = 'active'";
    const args = [];
    if (keyword) {
        where += ' AND (real_name LIKE ? OR username LIKE ?)';
        args.push(`%${keyword}%`, `%${keyword}%`);
    }
    const result = await db_1.default.execute({
        sql: `SELECT id, username, real_name, role, created_at FROM users ${where} ORDER BY role DESC, real_name ASC`,
        args
    });
    // 按角色分组
    const teachers = result.rows.filter((u) => u.role === 'teacher');
    const students = result.rows.filter((u) => u.role === 'student');
    res.json({ code: 200, data: { teachers, students, total: result.rows.length } });
};
exports.getContacts = getContacts;
// ==================== 群聊 ====================
function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++)
        code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}
const GROUP_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6'];
// 创建群聊（老师/管理员）
const createGroup = async (req, res) => {
    const { name, description } = req.body;
    if (!name) {
        res.status(400).json({ code: 400, message: '群名称不能为空' });
        return;
    }
    // 生成唯一邀请码
    let invite_code = '';
    for (let i = 0; i < 10; i++) {
        const code = generateCode();
        const exists = (await db_1.default.execute({ sql: 'SELECT id FROM chat_groups WHERE invite_code = ?', args: [code] })).rows;
        if (exists.length === 0) {
            invite_code = code;
            break;
        }
    }
    const color = GROUP_COLORS[Math.floor(Math.random() * GROUP_COLORS.length)];
    const result = await db_1.default.execute({
        sql: 'INSERT INTO chat_groups (name, description, invite_code, created_by, avatar_color) VALUES (?, ?, ?, ?, ?)',
        args: [name, description || null, invite_code, req.user.id, color]
    });
    const groupId = Number(result.lastInsertRowid);
    // 创建者自动加入，角色为 owner
    await db_1.default.execute({ sql: 'INSERT INTO chat_group_members (group_id, user_id, role) VALUES (?, ?, ?)', args: [groupId, req.user.id, 'owner'] });
    res.status(201).json({ code: 201, message: '群聊创建成功', data: { id: groupId, invite_code } });
};
exports.createGroup = createGroup;
// 用邀请码加入群聊
const joinGroup = async (req, res) => {
    const { invite_code } = req.body;
    if (!invite_code) {
        res.status(400).json({ code: 400, message: '请输入邀请码' });
        return;
    }
    const group = (await db_1.default.execute({ sql: 'SELECT * FROM chat_groups WHERE invite_code = ?', args: [invite_code.toUpperCase().trim()] })).rows[0];
    if (!group) {
        res.status(404).json({ code: 404, message: '邀请码无效' });
        return;
    }
    const existing = (await db_1.default.execute({ sql: 'SELECT id FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [group.id, req.user.id] })).rows;
    if (existing.length > 0) {
        res.status(409).json({ code: 409, message: `你已在「${group.name}」群中` });
        return;
    }
    await db_1.default.execute({ sql: 'INSERT INTO chat_group_members (group_id, user_id, role) VALUES (?, ?, ?)', args: [group.id, req.user.id, 'member'] });
    // 发送入群消息
    await db_1.default.execute({
        sql: 'INSERT INTO chat_messages (group_id, user_id, content, msg_type) VALUES (?, ?, ?, ?)',
        args: [group.id, req.user.id, `${req.user.real_name} 加入了群聊`, 'text']
    });
    res.json({ code: 200, message: `成功加入「${group.name}」`, data: { group_id: group.id, group_name: group.name } });
};
exports.joinGroup = joinGroup;
// 获取我的群聊列表
const getMyGroups = async (req, res) => {
    const result = await db_1.default.execute({
        sql: `SELECT cg.*, u.real_name as creator_name,
            (SELECT COUNT(*) FROM chat_group_members WHERE group_id = cg.id) as member_count,
            (SELECT content FROM chat_messages WHERE group_id = cg.id ORDER BY created_at DESC LIMIT 1) as last_message,
            (SELECT created_at FROM chat_messages WHERE group_id = cg.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
            cgm.role as my_role
          FROM chat_groups cg
          JOIN chat_group_members cgm ON cg.id = cgm.group_id AND cgm.user_id = ?
          LEFT JOIN users u ON cg.created_by = u.id
          ORDER BY COALESCE(last_message_at, cg.created_at) DESC`,
        args: [req.user.id]
    });
    res.json({ code: 200, data: result.rows });
};
exports.getMyGroups = getMyGroups;
// 获取群聊详情（含成员列表）
const getGroupDetail = async (req, res) => {
    const { id } = req.params;
    // 检查是否是群成员
    const membership = (await db_1.default.execute({ sql: 'SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [id, req.user.id] })).rows[0];
    if (!membership) {
        res.status(403).json({ code: 403, message: '你不在该群中' });
        return;
    }
    const group = (await db_1.default.execute({ sql: 'SELECT cg.*, u.real_name as creator_name FROM chat_groups cg LEFT JOIN users u ON cg.created_by = u.id WHERE cg.id = ?', args: [id] })).rows[0];
    if (!group) {
        res.status(404).json({ code: 404, message: '群聊不存在' });
        return;
    }
    const members = await db_1.default.execute({
        sql: `SELECT cgm.role, cgm.joined_at, u.id, u.real_name, u.username, u.role as user_role
          FROM chat_group_members cgm JOIN users u ON cgm.user_id = u.id
          WHERE cgm.group_id = ? ORDER BY cgm.role DESC, cgm.joined_at ASC`,
        args: [id]
    });
    res.json({ code: 200, data: { group, members: members.rows, my_role: membership.role } });
};
exports.getGroupDetail = getGroupDetail;
// 获取群消息（分页）
const getMessages = async (req, res) => {
    const { id } = req.params;
    const { before_id, limit = 50 } = req.query;
    // 检查是否是群成员
    const membership = (await db_1.default.execute({ sql: 'SELECT id FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [id, req.user.id] })).rows;
    if (membership.length === 0) {
        res.status(403).json({ code: 403, message: '你不在该群中' });
        return;
    }
    let sql = `SELECT cm.*, u.real_name, u.username, u.role as user_role
             FROM chat_messages cm JOIN users u ON cm.user_id = u.id
             WHERE cm.group_id = ?`;
    const args = [id];
    if (before_id) {
        sql += ' AND cm.id < ?';
        args.push(before_id);
    }
    sql += ` ORDER BY cm.created_at DESC LIMIT ?`;
    args.push(Number(limit));
    const result = await db_1.default.execute({ sql, args });
    // 返回时间正序
    res.json({ code: 200, data: result.rows.reverse() });
};
exports.getMessages = getMessages;
// 发送消息
const sendMessage = async (req, res) => {
    const { id } = req.params;
    const { content, msg_type = 'text' } = req.body;
    if (!content?.trim()) {
        res.status(400).json({ code: 400, message: '消息内容不能为空' });
        return;
    }
    // 检查是否是群成员
    const membership = (await db_1.default.execute({ sql: 'SELECT id FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [id, req.user.id] })).rows;
    if (membership.length === 0) {
        res.status(403).json({ code: 403, message: '你不在该群中' });
        return;
    }
    const result = await db_1.default.execute({
        sql: 'INSERT INTO chat_messages (group_id, user_id, content, msg_type) VALUES (?, ?, ?, ?)',
        args: [id, req.user.id, content.trim(), msg_type]
    });
    const msg = (await db_1.default.execute({
        sql: 'SELECT cm.*, u.real_name, u.username, u.role as user_role FROM chat_messages cm JOIN users u ON cm.user_id = u.id WHERE cm.id = ?',
        args: [Number(result.lastInsertRowid)]
    })).rows[0];
    res.status(201).json({ code: 201, message: '发送成功', data: msg });
};
exports.sendMessage = sendMessage;
// 退出群聊
const leaveGroup = async (req, res) => {
    const { id } = req.params;
    const membership = (await db_1.default.execute({ sql: 'SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [id, req.user.id] })).rows[0];
    if (!membership) {
        res.status(404).json({ code: 404, message: '你不在该群中' });
        return;
    }
    if (membership.role === 'owner') {
        res.status(400).json({ code: 400, message: '群主不能退出，请先解散群聊' });
        return;
    }
    await db_1.default.execute({ sql: 'DELETE FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [id, req.user.id] });
    await db_1.default.execute({ sql: 'INSERT INTO chat_messages (group_id, user_id, content, msg_type) VALUES (?, ?, ?, ?)', args: [id, req.user.id, `${req.user.real_name} 退出了群聊`, 'text'] });
    res.json({ code: 200, message: '已退出群聊' });
};
exports.leaveGroup = leaveGroup;
// 解散群聊（仅群主）
const dissolveGroup = async (req, res) => {
    const { id } = req.params;
    const membership = (await db_1.default.execute({ sql: 'SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [id, req.user.id] })).rows[0];
    if (!membership || membership.role !== 'owner') {
        res.status(403).json({ code: 403, message: '只有群主可以解散群聊' });
        return;
    }
    await db_1.default.execute({ sql: 'DELETE FROM chat_messages WHERE group_id = ?', args: [id] });
    await db_1.default.execute({ sql: 'DELETE FROM chat_group_members WHERE group_id = ?', args: [id] });
    await db_1.default.execute({ sql: 'DELETE FROM chat_groups WHERE id = ?', args: [id] });
    res.json({ code: 200, message: '群聊已解散' });
};
exports.dissolveGroup = dissolveGroup;
// 刷新邀请码（群主/管理员）
const refreshGroupCode = async (req, res) => {
    const { id } = req.params;
    const membership = (await db_1.default.execute({ sql: 'SELECT role FROM chat_group_members WHERE group_id = ? AND user_id = ?', args: [id, req.user.id] })).rows[0];
    if (!membership || !['owner', 'admin'].includes(membership.role)) {
        res.status(403).json({ code: 403, message: '权限不足' });
        return;
    }
    let invite_code = '';
    for (let i = 0; i < 10; i++) {
        const code = generateCode();
        const exists = (await db_1.default.execute({ sql: 'SELECT id FROM chat_groups WHERE invite_code = ? AND id != ?', args: [code, id] })).rows;
        if (exists.length === 0) {
            invite_code = code;
            break;
        }
    }
    await db_1.default.execute({ sql: 'UPDATE chat_groups SET invite_code = ? WHERE id = ?', args: [invite_code, id] });
    res.json({ code: 200, message: '邀请码已刷新', data: { invite_code } });
};
exports.refreshGroupCode = refreshGroupCode;
