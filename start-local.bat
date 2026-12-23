@echo off
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies...
  call npm.cmd install
)
if not exist "public\highs\highs.wasm" (
  node scripts\copy-highs-wasm.mjs
)
echo Starting NUTRO LK at http://127.0.0.1:5173/ ...
start "" "http://127.0.0.1:5173/"
call npm.cmd run dev
