<#
.SYNOPSIS
  Install or remove native Windows Scheduled Tasks for hands-free NotebookLM-Fleet residency:
    1) NotebookLM-Fleet-Daemon   (AtLogOn, interactive WinSta0\Default)
    2) NotebookLM-Fleet-Watchdog (Every 15 minutes indefinitely, auto-heals after crash/sleep)

.EXAMPLE
  .\scripts\install_autostart_task.ps1 -StartNow
  .\scripts\install_autostart_task.ps1 -Uninstall
#>
param(
    [int]$Port = 8765,
    [int]$WatchdogMinutes = 15,
    [switch]$Uninstall,
    [switch]$StartNow
)

$ErrorActionPreference = "Stop"
$DaemonTask = "NotebookLM-Fleet-Daemon"
$WatchdogTask = "NotebookLM-Fleet-Watchdog"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$PythonW = Join-Path $RepoRoot ".venv\Scripts\pythonw.exe"
if (-not (Test-Path $PythonW)) {
    $PythonW = Join-Path $RepoRoot ".venv\Scripts\python.exe"
}
if (-not (Test-Path $PythonW)) {
    throw "未找到虚拟环境 Python: $PythonW ，请先在项目目录执行 uv sync"
}
$WatchdogScript = Join-Path $PSScriptRoot "ensure_fleet_daemon.ps1"

if ($Uninstall) {
    Unregister-ScheduledTask -TaskName $DaemonTask -Confirm:$false -ErrorAction SilentlyContinue
    Unregister-ScheduledTask -TaskName $WatchdogTask -Confirm:$false -ErrorAction SilentlyContinue
    Write-Host "[OK] 已移除开机自启与守护巡检任务: $DaemonTask, $WatchdogTask"
    exit 0
}

$Principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
$Settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Days 0) `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1)

# 1. Primary AtLogOn daemon task (interactive WinSta0\Default, via watchdog launcher so logs go to data/daemon_*.log)
$DaemonArgs = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$WatchdogScript`" -Port $Port"
$DaemonAction = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $DaemonArgs -WorkingDirectory $RepoRoot
$DaemonTrigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME

Register-ScheduledTask `
    -TaskName $DaemonTask `
    -Action $DaemonAction `
    -Trigger $DaemonTrigger `
    -Principal $Principal `
    -Settings $Settings `
    -Description "NotebookLM-Fleet local control center & proactive session keepalive daemon (WinSta0\Default)" `
    -Force | Out-Null

# 2. Periodic health watchdog task (auto-heals after sleep/crash)
$WdArgs = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$WatchdogScript`" -Port $Port"
$WdAction = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $WdArgs -WorkingDirectory $RepoRoot
$WdTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
    -RepetitionInterval (New-TimeSpan -Minutes ([Math]::Max(5, $WatchdogMinutes))) `
    -RepetitionDuration (New-TimeSpan -Days 3650)

Register-ScheduledTask `
    -TaskName $WatchdogTask `
    -Action $WdAction `
    -Trigger $WdTrigger `
    -Principal $Principal `
    -Settings $Settings `
    -Description "NotebookLM-Fleet 15-min health watchdog (auto-restarts daemon if stopped)" `
    -Force | Out-Null

Write-Host "[OK] 已注册双层免手动常驻任务 (WinSta0\Default):"
Write-Host "     1) $DaemonTask  -> 登录即自启 ($PythonW $DaemonArgs)"
Write-Host "     2) $WatchdogTask -> 每 $([Math]::Max(5, $WatchdogMinutes)) 分钟健康巡检自愈"

if ($StartNow) {
    & $WatchdogScript -Port $Port
    Write-Host "[OK] 守护脚本已核验/拉起服务: http://127.0.0.1:$Port"
}
