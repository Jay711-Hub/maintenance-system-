@echo off
REM 设备维保管理系统 — 数据备份脚本
REM 用法: 双击运行或命令行执行 backup.bat

set BACKUP_DIR=backups
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

set TIMESTAMP=%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set TIMESTAMP=%TIMESTAMP: =0%

copy /Y "pb\pb_data\data.db" "%BACKUP_DIR%\data_%TIMESTAMP%.db" >nul

if %errorlevel% equ 0 (
    echo [OK] 备份成功: %BACKUP_DIR%\data_%TIMESTAMP%.db
) else (
    echo [FAIL] 备份失败，请检查 PocketBase 是否在运行
)

pause
