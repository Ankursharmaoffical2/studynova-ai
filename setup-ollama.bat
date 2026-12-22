@echo off
cd /d "%~dp0"
title StudyNova AI - Local Ollama LLM Setup
echo ===================================================================
echo   StudyNova AI - 1-Click Local LLM Setup (Ollama + llama3.2)
echo   No API key required!
echo ===================================================================
echo.

where ollama >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [1/3] Ollama not found. Installing Ollama via winget...
  winget install --id Ollama.Ollama --accept-source-agreements --accept-package-agreements
  if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Automatic install failed. Please install Ollama manually from:
    echo   https://ollama.com/download/windows
    echo Then run this script again.
    pause
    exit /b 1
  )
  echo       Ollama installed! Please close and re-open this script if "ollama" is not found yet.
) else (
  echo [1/3] Ollama is already installed.
)

echo.
echo [2/3] Downloading local model "llama3.2" (~2 GB, one-time download)...
ollama pull llama3.2
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo Could not pull llama3.2. Make sure the Ollama app is running, then retry.
  pause
  exit /b 1
)

echo.
echo [3/3] Installed models:
ollama list
echo.
echo ===================================================================
echo   DONE! StudyNova AI (.env) is already configured for Ollama:
echo     AI_PROVIDER=ollama
echo     AI_MODEL=llama3.2
echo     AI_BASE_URL=http://localhost:11434/v1
echo.
echo   Now double-click run.bat to start StudyNova AI!
echo ===================================================================
pause
