"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.askAI = void 0;
const db_1 = __importDefault(require("../database/db"));
const API_KEY = () => process.env.AI_API_KEY || 'sk-961d8e291e1549a995d0faa90a83efe5';
const API_URL = () => process.env.AI_API_URL || 'https://api.deepseek.com/v1/chat/completions';
const MODEL = () => process.env.AI_MODEL || 'deepseek-v4-flash';
// 调用 DeepSeek API（支持多轮对话历史）
async function callDeepSeek(messages, timeoutMs = 30000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const resp = await fetch(API_URL(), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY()}`,
            },
            body: JSON.stringify({
                model: MODEL(),
                messages,
                max_tokens: 1200,
                temperature: 0.7,
            }),
            signal: controller.signal,
        });
        if (!resp.ok) {
            const errText = await resp.text().catch(() => '');
            throw new Error(`DeepSeek API 返回 ${resp.status}: ${errText.slice(0, 200)}`);
        }
        const json = await resp.json();
        return json.choices?.[0]?.message?.content?.trim() || '抱歉，AI 暂时无法回答';
    }
    finally {
        clearTimeout(timer);
    }
}
// 根据资料构建上下文描述
async function buildMaterialContext(material_id) {
    if (!material_id)
        return '';
    const row = (await db_1.default.execute({
        sql: 'SELECT title, content, type, description FROM learning_materials WHERE id = ?',
        args: [material_id]
    })).rows[0];
    if (!row)
        return '';
    const typeMap = {
        video: '视频资料', pdf: 'PDF文档', article: '图文文章',
        image: '图片资料', link: '外部链接', file: '文件资料',
    };
    const typeName = typeMap[row.type] || '学习资料';
    let ctx = `当前学习资料：《${row.title}》（${typeName}）`;
    if (row.description)
        ctx += `\n资料简介：${row.description}`;
    if (row.type === 'article') {
        // 文章：提取纯文本，最多 2000 字
        const text = row.content
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 2000);
        if (text)
            ctx += `\n\n文章内容摘要：\n${text}`;
    }
    else if (row.type === 'link' || row.type === 'video') {
        ctx += `\n资料链接：${row.content}`;
    }
    return ctx;
}
// AI 学习助手 - 支持多轮对话
const askAI = async (req, res) => {
    const { material_id, question, history } = req.body;
    if (!question?.trim()) {
        res.status(400).json({ code: 400, message: '问题不能为空' });
        return;
    }
    // 构建资料上下文
    const materialCtx = await buildMaterialContext(material_id);
    const systemPrompt = materialCtx
        ? `你是「学不会」平台的 AI 学习助手小智。请基于以下学习资料内容回答学生的问题，回答要简洁清晰、通俗易懂，适合学生理解。如果问题超出资料范围，可以结合自身知识补充回答。\n\n${materialCtx}`
        : '你是「学不会」平台的 AI 学习助手小智，帮助学生解答学习中遇到的各类问题。回答要简洁清晰、通俗易懂，适合学生理解。';
    // 构建消息列表（系统提示 + 历史对话 + 当前问题）
    const messages = [
        { role: 'system', content: systemPrompt },
    ];
    // 加入历史对话（最多保留最近 6 轮，避免 token 超限）
    if (Array.isArray(history) && history.length > 0) {
        const recent = history.slice(-12); // 最多 12 条（6轮）
        for (const msg of recent) {
            if (msg.role === 'user' || msg.role === 'assistant') {
                messages.push({ role: msg.role, content: String(msg.content) });
            }
        }
    }
    messages.push({ role: 'user', content: question.trim() });
    try {
        const answer = await callDeepSeek(messages);
        res.json({ code: 200, data: { answer, is_mock: false } });
    }
    catch (e) {
        console.error('[AI] 请求失败:', e.message);
        if (e.name === 'AbortError') {
            res.status(504).json({ code: 504, message: 'AI 响应超时，请稍后重试' });
        }
        else {
            res.status(500).json({ code: 500, message: 'AI 服务暂时不可用，请稍后重试' });
        }
    }
};
exports.askAI = askAI;
