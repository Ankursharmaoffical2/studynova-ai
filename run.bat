@echo off
cd /d "%~dp0"
title StudyNova AI - Production Assistant
echo ===================================================================
echo   Starting StudyNova AI (React + Real LLM Backend Server)
echo ===================================================================

echo [1/3] Checking Local Ollama LLM...
where ollama >nul 2>nul
if %ERRORLEVEL%==0 (
  tasklist /FI "IMAGENAME eq ollama.exe" 2>nul | find /I "ollama.exe" >nul
  if errorlevel 1 (
    echo       Starting Ollama service...
    start /B "" ollama serve
  ) else (
    echo       Ollama is already running.
  )
) else (
  echo       Ollama not installed yet. Run setup-ollama.bat or add a cloud key in AI Engine.
)

echo [2/3] Starting backend AI server on http://localhost:3001...
start /B "" node server/index.js

timeout /t 2 /nobreak >nul
echo [3/3] Starting Vite React frontend on http://localhost:3000...
start "" http://localhost:3000
call pnpm run dev
if errorlevel 1 (
  echo pnpm failed, trying npm run dev...
  call npm run dev
)
