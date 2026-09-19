@echo off
setlocal
pushd "%~dp0"
if errorlevel 1 goto :failed

if exist ".venv\Scripts\python.exe" goto :dependencies
python --version >nul 2>nul
if errorlevel 1 (
  echo Python was not found. Install Python 3.13 and enable Add Python to PATH.
  goto :failed
)
echo [1/3] Creating Python environment...
python -m venv ".venv"
if errorlevel 1 (
  echo Failed to create the Python environment.
  goto :failed
)

:dependencies
echo Python environment:
".venv\Scripts\python.exe" --version
".venv\Scripts\python.exe" -c "import sys, struct; sys.exit(0 if (3, 10) <= sys.version_info[:2] <= (3, 14) and struct.calcsize('P') == 8 else 1)"
if errorlevel 1 (
  echo Requires 64-bit Python 3.10-3.14. Python 3.13 is recommended.
  echo Install a supported Python, rename local-asr\.venv, then retry.
  goto :failed
)
echo [2/3] Installing ASR dependencies...
".venv\Scripts\python.exe" -m pip install --only-binary=:all: -r "requirements.txt"
if errorlevel 1 (
  echo Failed to install ASR binary packages. See the pip error above.
  echo Check your package mirror and network. No C/C++ compiler is required.
  goto :failed
)

echo [3/3] Downloading and verifying the ASR model...
".venv\Scripts\python.exe" "download_model.py"
if errorlevel 1 (
  echo Failed to download or verify the ASR model. Check your network and retry.
  goto :failed
)
echo.
echo ASR setup complete. Run start-dev.bat in the project root to start.
popd
pause
exit /b 0

:failed
popd
pause
exit /b 1
