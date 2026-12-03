$ErrorActionPreference = 'Stop'
$projectDirectory = $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $projectDirectory 'dist/index.html'))) {
    Write-Host 'Missing dist/index.html. Run npm run build during preparation.' -ForegroundColor Red
    exit 1
}

function Test-SupportedPython {
    param(
        [string] $Executable,
        [string[]] $LauncherArguments = @()
    )

    try {
        $ErrorActionPreference = 'SilentlyContinue'
        $result = & $Executable @LauncherArguments -c 'import sys; print(int(sys.version_info >= (3, 9)))' 2>$null
        return ($LASTEXITCODE -eq 0 -and $result -contains '1')
    } catch {
        return $false
    }
}

$pythonCommand = Get-Command python -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$launcherArguments = @()
if (-not $pythonCommand -or -not (Test-SupportedPython -Executable $pythonCommand.Source)) {
    $pythonCommand = Get-Command py -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    $launcherArguments = @('-3')
    if (-not $pythonCommand -or -not (Test-SupportedPython -Executable $pythonCommand.Source -LauncherArguments $launcherArguments)) {
        Write-Host "Python 3.9 or later is required for the local offline server. Neither 'python' nor 'py -3' provided a supported interpreter." -ForegroundColor Red
        exit 1
    }
}

& $pythonCommand.Source @launcherArguments (Join-Path $projectDirectory 'scripts/serve.py') --open
exit $LASTEXITCODE
