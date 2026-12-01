<#
.SYNOPSIS
  Zero-touch watchdog for NotebookLM-Fleet: checks http://127.0.0.1:<Port>/api/health
  and silently relaunches uvicorn via pythonw.exe in the interactive WinSta0\Default
  session if the daemon is down (e.g., after sleep/crash/manual kill).
#>
param(
    [int]$Port = 8765
)

$ErrorActionPreference = "SilentlyContinue"
$HealthUrl = "http://127.0.0.1:$Port/api/health"

try {
    $resp = Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 3
    if ($resp -and $resp.status -eq "ok") {
        exit 0
    }
} catch {
    # Daemon not responding; proceed to launch cleanly.
}

$RepoRoot = Split-Path -Parent $PSScriptRoot
$PythonW = Join-Path $RepoRoot ".venv\Scripts\pythonw.exe"
if (-not (Test-Path $PythonW)) {
    $PythonW = Join-Path $RepoRoot ".venv\Scripts\python.exe"
}
if (-not (Test-Path $PythonW)) {
    exit 1
}

Start-Process -FilePath $PythonW `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "$Port" `
    -WorkingDirectory $RepoRoot `
    -WindowStyle Hidden

Start-Sleep -Seconds 3
try {
    $check = Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 4
    if ($check -and $check.status -eq "ok") {
        exit 0
    }
} catch {
    exit 1
}
exit 0
