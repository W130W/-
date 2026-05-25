"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
app.use((0, cors_1.default)({ origin: '*', credentials: true }));
app.use(express_1.default.json());
app.get('/health', (req, res) => {
    console.log('[DEBUG] Health check received');
    res.json({ status: 'ok' });
});
app.get('/api/test', (req, res) => {
    res.json({ code: 200, message: 'Test successful' });
});
const server = app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`🚀 后端启动成功: http://localhost:${PORT}`);
});
setInterval(() => {
    console.log('[KEEPALIVE] Server is still running at', new Date().toLocaleTimeString());
}, 5000);
console.log('[DEBUG] Event loop active');
