$ErrorActionPreference = "Stop"

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$releaseDir = [System.IO.Path]::GetFullPath((Join-Path $root "release"))
$stageDir = [System.IO.Path]::GetFullPath((Join-Path $releaseDir "stage"))

if (-not $releaseDir.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Release directory must remain inside the project workspace."
}

$package = Get-Content -Raw (Join-Path $root "package.json") | ConvertFrom-Json
$version = $package.version

if (Test-Path -LiteralPath $releaseDir) {
    Remove-Item -LiteralPath $releaseDir -Recurse -Force
}

New-Item -ItemType Directory -Path $releaseDir | Out-Null

Push-Location $root
try {
    npm run build
    npx streamdeck pack com.jesses.youtubedial.sdPlugin --output release --force --no-update-check

    $pluginInstaller = Get-ChildItem -LiteralPath $releaseDir -Filter "*.streamDeckPlugin" | Select-Object -First 1
    if (-not $pluginInstaller) {
        throw "Stream Deck installer was not created."
    }

    $extensionZip = Join-Path $releaseDir "youtube-dial-chrome-extension-v$version.zip"
    Compress-Archive -Path (Join-Path $root "dist\chrome-extension\*") -DestinationPath $extensionZip

    New-Item -ItemType Directory -Path $stageDir | Out-Null
    Copy-Item -LiteralPath $pluginInstaller.FullName -Destination $stageDir
    Copy-Item -LiteralPath (Join-Path $root "dist\chrome-extension") -Destination $stageDir -Recurse
    Copy-Item -LiteralPath (Join-Path $root "INSTALL.md") -Destination $stageDir
    Copy-Item -LiteralPath (Join-Path $root "LICENSE") -Destination $stageDir

    $bundleZip = Join-Path $releaseDir "youtube-dial-v$version-windows.zip"
    Compress-Archive -Path (Join-Path $stageDir "*") -DestinationPath $bundleZip

    Remove-Item -LiteralPath $stageDir -Recurse -Force
    Get-ChildItem -LiteralPath $releaseDir | Select-Object Name, Length
}
finally {
    Pop-Location
}
