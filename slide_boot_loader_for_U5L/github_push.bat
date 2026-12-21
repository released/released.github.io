@echo off
call "%~dp0..\github_push.bat" %*
exit /b %errorlevel%
