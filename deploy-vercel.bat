@echo off
cd /d "%~dp0"
echo Running tests and production build...
call npm.cmd test
if errorlevel 1 exit /b 1
call npm.cmd run build
if errorlevel 1 exit /b 1
echo Deploying NUTRO LK to Vercel production...
call npx.cmd --yes vercel deploy --prod --yes
