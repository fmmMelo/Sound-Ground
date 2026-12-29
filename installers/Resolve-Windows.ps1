$ErrorActionPreference = "Stop"
$root = Join-Path $env:ProgramData "Blackmagic Design\DaVinci Resolve\Support"
$plugin = "com.soundground.panel"
$src = Join-Path $PSScriptRoot $plugin
$base = Join-Path $root "Workflow Integration Plugins"
$dest = Join-Path $base $plugin
if (Test-Path $dest) { throw "Installation exists. Back up and move $dest before updating." }
$modules = @(Get-ChildItem -Path (Join-Path $root "Developer") -Recurse -File -Filter WorkflowIntegration.node)
if ($modules.Count -ne 1) { throw "Expected one WorkflowIntegration.node in Resolve Developer. See README for manual installation." }
if (-not (Test-Path (Join-Path $src "manifest.xml"))) { throw "Extract the entire package first." }
New-Item -ItemType Directory -Force -Path $base | Out-Null
Copy-Item -Recurse -LiteralPath $src -Destination $dest
Copy-Item -LiteralPath $modules[0].FullName -Destination $dest
Write-Host "Restart Resolve Studio. Open Workspace > Workflow Integrations > Sound Ground."
