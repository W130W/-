"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = __importDefault(require("./database/db"));
const init_1 = require("./database/init");
const index_1 = __importDefault(require("./routes/index"));
const examController_1 = require("./controllers/examController");
dotenv_1.default.config();
process.on('uncaughtException', (err) => {
    console.error('[UNCAUGHT EXCEPTION]', err);
    console.error('[UNCAUGHT EXCEPTION] Stack:', err.stack);
    process.exit(1);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('[UNHANDLED REJECTION]', reason);
    console.error('[UNHANDLED REJECTION] Stack:', reason?.stack);
    console.error('[UNHANDLED REJECTION] Promise:', promise);
});
process.on('SIGINT', () => {
    console.error('[SIGINT] Received SIGINT signal, shutting down...');
    process.exit(0);
});
process.on('SIGTERM', () => {
    console.error('[SIGTERM] Received SIGTERM signal, shutting down...');
    process.exit(0);
});
BigInt.prototype.toJSON = function () {
    return Number(this);
};
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
const uploadDir = path_1.default.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');
if (!fs_1.default.existsSync(uploadDir))
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
console.log('[DEBUG] Starting database initialization...');
(0, init_1.initDatabase)().then(async () => {
    console.log('[DEBUG] Database initialization completed');
    app.use((0, cors_1.default)({ origin: '*', credentials: true }));
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    app.use('/uploads', express_1.default.static(uploadDir));
    app.get('/api/download/:filename', (req, res) => {
        const filename = req.params.filename;
        const filepath = path_1.default.join(uploadDir, filename);
        if (!fs_1.default.existsSync(filepath)) {
            res.status(404).json({ code: 404, message: '文件不存在' });
            return;
        }
        res.download(filepath, filename);
    });
    app.use((req, res, next) => {
        console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.path}`);
        next();
    });
    console.log('[DEBUG] Setting up routes...');
    app.use('/api', index_1.default);
    console.log('[DEBUG] Routes setup completed');
    app.get('/health', (req, res) => {
        console.log('[DEBUG] Health check received');
        res.json({ status: 'ok' });
    });
    app.use((req, res) => {
        console.log(`[DEBUG] 404 - ${req.method} ${req.path}`);
        res.status(404).json({ code: 404, message: '接口不存在' });
    });
    app.use((err, req, res, next) => {
        console.error('全局错误:', err);
        if (err.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({ code: 400, message: '文件大小超出限制' });
            return;
        }
        res.status(500).json({ code: 500, message: err.message || '服务器内部错误' });
    });
    console.log('[DEBUG] Starting server...');
    const server = app.listen(Number(PORT), '127.0.0.1', () => {
        console.log(`🚀 后端启动成功: http://localhost:${PORT}`);
        console.log(`📡 API地址: http://localhost:${PORT}/api`);
        console.log('[DEBUG] Server is running, keeping process alive...');
        // 在服务器启动后添加 keepAlive 代码
        setupKeepAlive();
    });
    // 将服务器对象保存到全局，防止被垃圾回收
    global.serverInstance = server;
    server.on('error', (err) => {
        console.error('[SERVER ERROR]', err);
    });
    server.on('close', () => {
        console.error('[SERVER CLOSED] Server has been closed unexpectedly');
    });
    scheduleWarningTask();
}).catch((err) => {
    console.error('[FATAL ERROR] Database initialization failed:', err);
    process.exit(1);
});
function setupKeepAlive() {
    console.log('[DEBUG] Setting up keep-alive mechanisms...');
    // 保持进程活跃（防止在某些终端环境中自动退出）
    process.stdin.resume();
    process.stdin.on('data', () => { });
    // 强制保持事件循环活跃（使用递归 setTimeout）
    function keepAliveLoop() {
        setTimeout(keepAliveLoop, 50);
    }
    keepAliveLoop();
    console.log('[DEBUG] Keep-alive mechanisms setup completed');
}
async function runDailyWarning() {
    try {
        console.log('[定时任务] 开始计算学业预警...');
        const classes = (await db_1.default.execute('SELECT id FROM classes')).rows;
        let count = 0;
        for (const cls of classes) {
            const students = (await db_1.default.execute({ sql: 'SELECT student_id FROM class_students WHERE class_id = ?', args: [cls.id] })).rows;
            for (const s of students) {
                await (0, examController_1.calcWarning)(s.student_id, cls.id);
                count++;
            }
        }
        console.log(`[定时任务] 学业预警计算完成，共处理 ${count} 条记录`);
    }
    catch (e) {
        console.error('[定时任务] 学业预警计算失败:', e);
    }
}
function scheduleWarningTask() {
    function msUntilNext2AM() {
        const now = new Date();
        const next = new Date(now);
        next.setHours(2, 0, 0, 0);
        if (next <= now)
            next.setDate(next.getDate() + 1);
        return next.getTime() - now.getTime();
    }
    setTimeout(() => {
        runDailyWarning();
        setInterval(runDailyWarning, 24 * 60 * 60 * 1000);
    }, msUntilNext2AM());
    console.log(`[定时任务] 学业预警已调度，下次执行时间: ${new Date(Date.now() + msUntilNext2AM()).toLocaleString('zh-CN')}`);
}
setInterval(() => {
    console.log('[KEEPALIVE] Server is still running at', new Date().toLocaleTimeString());
}, 5000);
process.on('exit', (code) => {
    console.error(`[PROCESS EXIT] Process exiting with code: ${code}`);
    console.error(`[PROCESS EXIT] Node.js version: ${process.version}`);
    console.error(`[PROCESS EXIT] Event loop active: ${require('events').eventLoopUtilization ? 'Yes' : 'No'}`);
    console.trace('[PROCESS EXIT] Stack trace');
});
// 检测事件循环是否为空
setInterval(() => {
    const util = require('util');
    if (util.eventLoopUtilization) {
        const elu = util.eventLoopUtilization();
        console.log(`[EVENT LOOP] Idle: ${elu.idle.toFixed(2)}, Active: ${elu.active.toFixed(2)}`);
    }
}, 3000);
console.log('[DEBUG] Event loop active, process should not exit');
