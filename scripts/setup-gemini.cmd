@echo off
setlocal
choice /c IRX /m "Zeta Quest Gemini server at Windows login: [I] Install and start, [R] Remove startup, [X] Exit"
if errorlevel 3 exit /b
if errorlevel 2 (
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0gemini-startup.ps1" -Remove
) else (
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0gemini-startup.ps1"
)
pause
