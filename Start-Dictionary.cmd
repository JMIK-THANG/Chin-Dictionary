@echo off
setlocal
cd /d "%~dp0"
node dictionary-backend/launch-letter-a.js
if errorlevel 1 pause
