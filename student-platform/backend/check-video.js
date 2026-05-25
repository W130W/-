const fs = require('fs');

const filepath = 'c:/Users/jg/Desktop/学生管理平台_备份_20260427_0903/学生管理平台/学生管理平台/student-platform/backend/uploads/2aaa0d6eb327867e437c867cae233cb4.mp4';

const buffer = Buffer.alloc(20);
const fd = fs.openSync(filepath, 'r');
fs.readSync(fd, buffer, 0, 20, 0);
fs.closeSync(fd);

console.log('文件头部 (hex):', buffer.toString('hex'));
console.log('文件头部 (bytes):', [...buffer].map(b => b.toString(16).padStart(2, '0')).join(' '));

// ftyp box: 66 74 79 70 (hex)
const expected = [0x66, 0x74, 0x79, 0x70];
console.log('\n预期 ftyp:', expected.map(b => b.toString(16).padStart(2, '0')).join(' '));
console.log('实际前4字节:', buffer.slice(4, 8).toString('hex'));

const isValidMP4 = buffer.slice(4, 8).toString('hex') === '66747970';
console.log('\nMP4 头部验证:', isValidMP4 ? '✅ 有效 MP4 文件' : '❌ 可能损坏的 MP4 文件');