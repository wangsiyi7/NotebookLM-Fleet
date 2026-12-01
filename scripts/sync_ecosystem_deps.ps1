<#
.SYNOPSIS
  Install sibling ecosystem packages (NotebookLM-Unified-API & Colab-Cloud-Relay)
  editably into NotebookLM-Fleet's .venv for unified single-source-of-truth development.
#>
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$ParentRoot = Split-Path -Parent $RepoRoot
$VenvPy = Join-Path $RepoRoot ".venv\Scripts\python.exe"
$UvExe = (Get-Command uv -ErrorAction SilentlyContinue).Source

foreach ($pkg in @("NotebookLM-Unified-API", "Colab-Cloud-Relay")) {
    $pkgPath = Join-Path $ParentRoot $pkg
    if (-not (Test-Path $pkgPath)) {
        Write-Host "[SKIP] 未找到同级仓库: $pkgPath"
        continue
    }
    Write-Host "[INSTALL] 绑定上游生态包: $pkg ($pkgPath)"
    if ($UvExe) {
        & $UvExe pip install --python $VenvPy --no-deps -e $pkgPath
    } else {
        & $VenvPy -m pip install --no-deps -e $pkgPath
    }
}
Write-Host "[OK] 生态包依赖收敛完成"
