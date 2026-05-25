@echo off
echo Starting backend server...
npm run build
node dist/app.js
pause