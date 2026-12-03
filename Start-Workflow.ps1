$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
python -X utf8 orchestrator/run.py --resume @args
if ($LASTEXITCODE -ne 0) { Write-Host '工作流已保存状态。详情见 workflow/state.json 和 logs。' }
