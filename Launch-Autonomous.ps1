param([string]$Plan = 'workflow/plan.json', [string]$State = 'workflow/state.json', [switch]$RecoverResources)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$pythonExe = (Get-Command python.exe).Source
$runnerArguments = @('-X', 'utf8', 'orchestrator/run.py', '--resume', '--plan', $Plan, '--state', $State)
if ($RecoverResources) { $runnerArguments += '--recover-resources' }
$process = Start-Process -FilePath $pythonExe -ArgumentList $runnerArguments -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'logs/scheduler.stdout.jsonl') -RedirectStandardError (Join-Path $PSScriptRoot 'logs/scheduler.stderr.txt') -PassThru
Start-Sleep -Milliseconds 700
$process.Refresh()
if ($process.HasExited) { throw '调度器未保持运行。请查看 logs/scheduler.stderr.txt；可能已有调度器持有锁。' }
Write-Host "独立调度器已启动，PID $($process.Id)。状态：$State"
