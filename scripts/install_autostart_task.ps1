<#
.SYNOPSIS
  Install or remove a native Windows Scheduled Task ("NotebookLM-Fleet-Daemon")
  that launches NotebookLM-Fleet at user logon inside the interactive WinSta0\Default
  desktop (completely independent of IDE/Antigravity restarts and immune to Win32
  isolated-desktop popup invisibility).

.EXAMPLE
  .\scripts\install_autostart_task.ps1
  .\scripts\install_autostart_task.ps1 -Uninstall
#>
param(
    [int]$Port = 8765,
    [switch]$Uninstall,
    [switch]$StartNow
)

$ErrorActionPreference = "Stop"
$TaskName = "NotebookLM-Fleet-Daemon"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$PythonW = Join-Path $RepoRoot ".venv\Scripts\pythonw.exe"
if (-not (Test-Path $PythonW)) {
    $PythonW = Join-Path $RepoRoot ".venv\Scripts\python.exe"
}
if (-not (Test-Path $PythonW)) {
    throw "未找到虚拟环境 Python: $PythonW ，请先在项目目录执行 uv sync"
}

if ($Uninstall) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
    Write-Host "[OK] 已移除开机自启计划任务: $TaskName"
    exit 0
}

$ArgsStr = "-m uvicorn app.main:app --host 127.0.0.1 --port $Port"
$Action = New-ScheduledTaskAction -Execute $PythonW -Argument $ArgsStr -WorkingDirectory $RepoRoot
$Trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$Principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
$Settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Days 0) `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1)

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $Action `
    -Trigger $Trigger `
    -Principal $Principal `
    -Settings $Settings `
    -Description "NotebookLM-Fleet local control center & proactive session keepalive daemon (WinSta0\Default)" `
    -Force | Out-Null

Write-Host "[OK] 已注册原生 Windows 登录自启任务: $TaskName"
Write-Host "     执行程序: $PythonW $ArgsStr"
Write-Host "     工作目录: $RepoRoot"

if ($StartNow) {
    Start-ScheduledTask -TaskName $TaskName
    Write-Host "[OK] 已触发后台立即启动，请访问 http://127.0.0.1:$Port"
}
