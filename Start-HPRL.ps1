$ErrorActionPreference = 'Stop'
$projectDirectory = $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $projectDirectory 'dist/index.html'))) {
    Write-Host 'Missing dist/index.html. Run npm run build during preparation.' -ForegroundColor Red
    exit 1
}
$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if ($pythonCommand) {
    & $pythonCommand.Source (Join-Path $projectDirectory 'scripts/serve.py') --open
} else {
    $pythonLauncher = Get-Command py -ErrorAction SilentlyContinue
    if (-not $pythonLauncher) {
        Write-Host 'Python 3 is required for the local offline server.' -ForegroundColor Red
        exit 1
    }
    & $pythonLauncher.Source -3 (Join-Path $projectDirectory 'scripts/serve.py') --open
}
exit $LASTEXITCODE
