param([string]$Plan = 'workflow/plan.json', [string]$State = 'workflow/state.json')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$pythonExe = (Get-Command python.exe).Source
$runnerArguments = @('-X', 'utf8', 'orchestrator/run.py', '--resume', '--plan', $Plan, '--state', $State)
$process = Start-Process -FilePath $pythonExe -ArgumentList $runnerArguments -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'logs/scheduler.stdout.jsonl') -RedirectStandardError (Join-Path $PSScriptRoot 'logs/scheduler.stderr.txt') -PassThru
Write-Host "独立调度器已启动，PID $($process.Id)。状态：$State"
