param([switch]$Remove)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$startup = [Environment]::GetFolderPath('Startup')
$path = Join-Path $startup 'Zeta Quest Gemini.lnk'
$shell = New-Object -ComObject WScript.Shell
$link = $shell.CreateShortcut($path)
$label = 'Zeta Quest Gemini local server'
if ((Test-Path -LiteralPath $path) -and $link.Description -ne $label) {
    throw "Another shortcut already exists at $path"
}
if ($Remove) {
    if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path }
    Write-Output 'Login startup disabled. The current server exits at sign-out.'
    return
}

Set-Location -LiteralPath $root
$node = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
& $node -e "const fs=require('node:fs'); if(+process.versions.node.split('.')[0]<24)process.exit(1); if(!fs.existsSync('.env') || !require('node:util').parseEnv(fs.readFileSync('.env','utf8')).GEMINI_API_KEY?.trim())process.exit(1)"
if ($LASTEXITCODE) { throw 'Install Node.js 24 and set GEMINI_API_KEY in .env first.' }
if (!(Test-Path -LiteralPath 'dist/zeta-quest/manifest.json')) {
    & "$PSScriptRoot\package.ps1"
}

# Store paths only. The server reads .env and rotates the pairing file on bind.
$server = Join-Path $PSScriptRoot 'gemini.cjs'
$link.TargetPath = "$PSHOME\powershell.exe"
$link.WorkingDirectory = $root
$link.Description = $label
$link.Arguments = "-NoProfile -NonInteractive -WindowStyle Hidden -Command `"& '$($node.Replace("'","''"))' '$($server.Replace("'","''"))'`""
$link.Save()

function Test-ZetaListener {
    return [bool]([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() |
        Where-Object { $_.Port -eq 17841 -and $_.Address.ToString() -eq '127.0.0.1' })
}
if (!(Test-ZetaListener)) {
    Start-Process -FilePath $link.TargetPath -ArgumentList $link.Arguments -WorkingDirectory $root -WindowStyle Hidden
    for ($i = 0; $i -lt 30 -and !(Test-ZetaListener); $i++) { Start-Sleep -Milliseconds 250 }
}
if (!(Test-ZetaListener) -or !(Test-Path -LiteralPath 'dist/zeta-quest/local-pair.json')) {
    throw 'Login startup registered but server unavailable. Check port 17841 and run scripts\start-gemini.cmd for diagnostics.'
}
Write-Output "Login startup registered. Load this folder in Chrome: $root\dist\zeta-quest"
