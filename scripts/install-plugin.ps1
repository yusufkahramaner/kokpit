param(
  [ValidateSet('en', 'tr')]
  [string]$Lang = 'en'
)

$ErrorActionPreference = "Stop"
$isTr = ($Lang -eq 'tr')

$repoRoot = Split-Path -Parent $PSScriptRoot
$pluginSrc = Join-Path $repoRoot "plugin"
$pluginDst = Join-Path $env:USERPROFILE ".gemini\config\plugins\quota-cockpit"

# Resolve exact node.exe path so Antigravity GUI always spawns Node reliably even if PATH is stale
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
$nodeExe = if ($nodeCmd) { $nodeCmd.Source } else { $null }
if (-not $nodeExe) {
  $candidates = @(
    (Join-Path $env:ProgramFiles "nodejs\node.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "nodejs\node.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\nodejs\node.exe")
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path $c)) { $nodeExe = $c; break }
  }
}
if (-not $nodeExe) {
  throw $(if ($isTr) { "node.exe bulunamadi. Node.js 20+ kurulu olmalidir." } else { "node.exe not found. Node.js 20+ is required." })
}

New-Item -ItemType Directory -Force -Path "$pluginDst\assets", "$pluginDst\ui-src" | Out-Null
Copy-Item "$pluginSrc\plugin.json", "$pluginSrc\package.json", "$pluginSrc\mcp-server.mjs", "$pluginSrc\build-ui.mjs" "$pluginDst\" -Force
if (Test-Path "$pluginSrc\package-lock.json") {
  Copy-Item "$pluginSrc\package-lock.json" "$pluginDst\" -Force
}
Copy-Item "$pluginSrc\assets\logo.svg" "$pluginDst\assets\" -Force
Copy-Item "$pluginSrc\ui-src\client.mjs" "$pluginDst\ui-src\" -Force

$nodeExeJson = $nodeExe -replace '\\', '/'
$mcpConfig = @{
  mcpServers = @{
    quota_cockpit = @{
      command = $nodeExeJson
      args = @('${PLUGIN_ROOT}/mcp-server.mjs', '--data-dir=${PLUGIN_DATA}')
    }
  }
} | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText((Join-Path $pluginDst "mcp_config.json"), $mcpConfig, (New-Object System.Text.UTF8Encoding($false)))

Push-Location $pluginDst
try {
  & npm install --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) {
    throw $(if ($isTr) { "npm install basarisiz oldu (cikis kodu: $LASTEXITCODE)." } else { "npm install failed (exit code: $LASTEXITCODE)." })
  }
  & $nodeExe "build-ui.mjs"
  if ($LASTEXITCODE -ne 0) {
    throw $(if ($isTr) { "build-ui.mjs derlemesi basarisiz oldu (cikis kodu: $LASTEXITCODE)." } else { "build-ui.mjs failed (exit code: $LASTEXITCODE)." })
  }
} finally {
  Pop-Location
}

$appHtmlPath = Join-Path $pluginDst "dist\app.html"
if (-not (Test-Path $appHtmlPath) -or (Get-Item $appHtmlPath).Length -lt 10240) {
  throw $(if ($isTr) { "Eklenti arayuzu derlenemedi: $appHtmlPath" } else { "Plugin UI bundle missing or empty: $appHtmlPath" })
}

# Smoke-check MCP server stdio handshake to guarantee zero startup errors
$pluginDataDir = Join-Path $env:USERPROFILE ".gemini\antigravity\plugin_data\quota-cockpit"
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $nodeExe
$psi.Arguments = "`"$(Join-Path $pluginDst 'mcp-server.mjs')`" `"--data-dir=$pluginDataDir`""
$psi.RedirectStandardInput = $true
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.UseShellExecute = $false
$psi.CreateNoWindow = $true
$proc = [System.Diagnostics.Process]::Start($psi)
try {
  $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"kokpit-setup","version":"1.0"}}}')
  $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","method":"notifications/initialized"}')
  $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}')
  $proc.StandardInput.Flush()

  $deadline = (Get-Date).AddSeconds(6)
  $toolsResp = ""
  while ((Get-Date) -lt $deadline) {
    if ($proc.HasExited) { break }
    if (-not $proc.StandardOutput.EndOfStream) {
      $line = $proc.StandardOutput.ReadLine()
      if ($line -match '"id":2') {
        $toolsResp = $line
        break
      }
    } else {
      Start-Sleep -Milliseconds 100
    }
  }
  if ($toolsResp -notmatch 'open_quota_cockpit' -or $toolsResp -notmatch '"global"') {
    $errOut = if ($proc.HasExited) { $proc.StandardError.ReadToEnd() } else { "" }
    throw $(if ($isTr) { "MCP sunucusu dogrulamasi basarisiz oldu. $errOut" } else { "MCP server verification failed. $errOut" })
  }
} finally {
  if (-not $proc.HasExited) { $proc.Kill() }
}

if ($env:ANTIGRAVITY_CSRF_TOKEN) {
  $addr = if ($env:ANTIGRAVITY_LS_ADDRESS) { $env:ANTIGRAVITY_LS_ADDRESS } else { "localhost:5387" }
  $headers = @{ "Content-Type" = "application/json"; "x-codeium-csrf-token" = $env:ANTIGRAVITY_CSRF_TOKEN }
  try {
    Invoke-RestMethod -Method Post -Uri "http://$addr/exa.language_server_pb.LanguageServerService/RefreshMcpServers" -Headers $headers -Body '{"serverName":"quota-cockpit_quota_cockpit"}' | Out-Null
    Write-Host "Antigravity MCP server refreshed (quota-cockpit_quota_cockpit)."
  } catch {
    # Ignore if Language Server is restarting
  }
}

Write-Host ($(if ($isTr) { "Kokpit eklentisi basariyla kuruldu ve dogrulandi: $pluginDst" } else { "Kokpit Antigravity plugin installed & verified at: $pluginDst" }))
