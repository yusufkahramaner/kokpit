param(
  [ValidateSet('en', 'tr', '')]
  [string]$Lang = '',
  [switch]$InstallCli,
  [switch]$SkipPrompts
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$pluginDataDir = Join-Path $env:USERPROFILE ".gemini\antigravity\plugin_data\quota-cockpit"
$pluginDataFile = Join-Path $pluginDataDir "accounts.json"
$installPluginScript = Join-Path $PSScriptRoot "install-plugin.ps1"

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Kokpit — Antigravity Plugin Installer" -ForegroundColor Cyan
Write-Host "  Nagdos Teknoloji · Yusuf KAHRAMANER" -ForegroundColor DarkGray
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

$selectedLang = if ($Lang) { $Lang.ToLower() } else { "" }
if (-not $selectedLang -and -not $SkipPrompts) {
  Write-Host "Select UI language / Arayuz dilini secin:" -ForegroundColor White
  Write-Host "  [1] English (Default)" -ForegroundColor White
  Write-Host "  [2] Turkce" -ForegroundColor White
  $langAns = Read-Host "Choice / Secim [1]"
  if ($langAns -match '^(2|tr|turkce|turkish)$') {
    $selectedLang = 'tr'
  } else {
    $selectedLang = 'en'
  }
  Write-Host ""
}
$explicitLangChosen = [bool]$selectedLang
if (-not $selectedLang) { $selectedLang = 'en' }

$isTr = ($selectedLang -eq 'tr')

# 1. Node.js check
Write-Host ($(if ($isTr) { "[1/4] Node.js kontrol ediliyor..." } else { "[1/4] Checking Node.js..." })) -ForegroundColor Yellow
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  throw $(if ($isTr) { "Node.js 20+ bulunamadi. Lutfen https://nodejs.org adresinden Node.js LTS kurup tekrar deneyin." } else { "Node.js 20+ not found. Please install Node.js LTS from https://nodejs.org and try again." })
}
$nodeVersionRaw = (& node -v).Trim()
$nodeMajor = [int](($nodeVersionRaw -replace '^v', '').Split('.')[0])
if ($nodeMajor -lt 20) {
  throw $(if ($isTr) { "Node.js 20 veya uzeri gereklidir (mevcut: $nodeVersionRaw)." } else { "Node.js 20 or higher is required (found: $nodeVersionRaw)." })
}
Write-Host ($(if ($isTr) { "  OK: Node.js $nodeVersionRaw bulundu ($($nodeCmd.Source))." } else { "  OK: Found Node.js $nodeVersionRaw ($($nodeCmd.Source))." })) -ForegroundColor Green

# 2. Antigravity CLI (agy) check
Write-Host ($(if ($isTr) { "[2/4] Antigravity CLI (agy) kontrol ediliyor..." } else { "[2/4] Checking Antigravity CLI (agy)..." })) -ForegroundColor Yellow
$agyFound = $null
$agyCmd = Get-Command agy -ErrorAction SilentlyContinue
if ($agyCmd) {
  $agyFound = $agyCmd.Source
} else {
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA "agy\bin\agy.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\antigravity\bin\agy.cmd")
  )
  foreach ($candidate in $candidates) {
    if (Test-Path $candidate) {
      $agyFound = $candidate
      break
    }
  }
}

if ($agyFound) {
  Write-Host ($(if ($isTr) { "  OK: agy CLI bulundu ($agyFound)." } else { "  OK: Found agy CLI ($agyFound)." })) -ForegroundColor Green
} else {
  $shouldInstallAgy = $InstallCli.IsPresent
  if (-not $shouldInstallAgy -and -not $SkipPrompts) {
    $promptCli = if ($isTr) { "  agy CLI bulunamadi. Resmi kurulum betigi ile simdi kurulsun mu? [E/h]" } else { "  agy CLI not found. Install it now via the official installer? [Y/n]" }
    $ans = Read-Host $promptCli
    if ([string]::IsNullOrWhiteSpace($ans) -or $ans -match '^(e|evet|y|yes)$') {
      $shouldInstallAgy = $true
    }
  }
  if ($shouldInstallAgy) {
    Write-Host ($(if ($isTr) { "  agy CLI indiriliyor ve kuruluyor..." } else { "  Downloading and installing agy CLI..." })) -ForegroundColor Cyan
    Invoke-RestMethod "https://antigravity.google/cli/install.ps1" | Invoke-Expression
  } else {
    Write-Host ($(if ($isTr) { "  UYARI: agy CLI kurulu degil. Canli kota cekmek icin agy CLI gereklidir." } else { "  WARNING: agy CLI is not installed. Live quota tracking requires agy CLI." })) -ForegroundColor DarkYellow
  }
}

# 3. Prepare clean plugin store & save selected language
Write-Host ($(if ($isTr) { "[3/4] Eklenti veri deposu hazirlaniyor..." } else { "[3/4] Preparing plugin data store..." })) -ForegroundColor Yellow
if (-not (Test-Path $pluginDataDir)) {
  New-Item -ItemType Directory -Force -Path $pluginDataDir | Out-Null
}
if (Test-Path $pluginDataFile) {
  if ($explicitLangChosen) {
    try {
      $existing = [System.IO.File]::ReadAllText($pluginDataFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
      if (-not $existing.settings) { $existing | Add-Member -NotePropertyName settings -NotePropertyValue @{} -Force }
      $existing.settings.lang = $selectedLang
      $jsonOut = $existing | ConvertTo-Json -Depth 8
      [System.IO.File]::WriteAllText($pluginDataFile, $jsonOut, (New-Object System.Text.UTF8Encoding($false)))
    } catch {}
  }
  Write-Host ($(if ($isTr) { "  OK: Mevcut hesap verisi korundu ($pluginDataFile)." } else { "  OK: Preserved existing accounts ($pluginDataFile)." })) -ForegroundColor Green
} else {
  $initialStore = @{
    settings = @{
      lang = $selectedLang
      activeAccountId = ""
      notificationsEnabled = $false
      autoSyncAgy = $true
    }
    accounts = @()
  } | ConvertTo-Json -Depth 4
  [System.IO.File]::WriteAllText($pluginDataFile, $initialStore, (New-Object System.Text.UTF8Encoding($false)))
  Write-Host ($(if ($isTr) { "  OK: Temiz baslangic hazir (dil: $selectedLang)." } else { "  OK: Clean store initialized (lang: $selectedLang)." })) -ForegroundColor Green
}

# 4. Build & install Antigravity MCP App plugin
Write-Host ($(if ($isTr) { "[4/4] Antigravity MCP App eklentisi kuruluyor..." } else { "[4/4] Installing Antigravity MCP App plugin..." })) -ForegroundColor Yellow
if (-not (Test-Path $installPluginScript)) {
  throw "install-plugin.ps1 not found: $installPluginScript"
}
& $installPluginScript -Lang $selectedLang

Write-Host ""
Write-Host ($(if ($isTr) { "Kurulum tamamlandi!" } else { "Installation complete!" })) -ForegroundColor Green
Write-Host ($(if ($isTr) { "  - Acilis yeri : Antigravity sol kenar cubugu -> 'Kokpit' ve sag panel '+' menusu" } else { "  - Open from  : Antigravity left sidebar -> 'Kokpit' or side pane '+' menu" })) -ForegroundColor White

$agyAppRunning = Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue
if ($agyAppRunning) {
  Write-Host ""
  if ($isTr) {
    Write-Host "ONEMLI: Antigravity su an acik gorunuyor." -ForegroundColor Yellow
    Write-Host "Sol menude 'Kokpit' girisinin gorunmesi icin Antigravity'yi tamamen kapatip yeniden acin" -ForegroundColor Yellow
    Write-Host "(veya Eklentiler/Plugins sayfasindan 'Kokpit'i kapatip yeniden aktif edin)." -ForegroundColor Yellow
  } else {
    Write-Host "IMPORTANT: Antigravity is currently running." -ForegroundColor Yellow
    Write-Host "Restart Antigravity (or toggle 'Kokpit' off/on in Plugins) so it mounts in the left sidebar." -ForegroundColor Yellow
  }
  if (-not $SkipPrompts) {
    $promptRestart = if ($isTr) { "  Antigravity simdi otomatik kapatilip yeniden acilsin mi? [e/H]" } else { "  Restart Antigravity automatically now? [y/N]" }
    $ansRestart = Read-Host $promptRestart
    if ($ansRestart -match '^(e|evet|y|yes)$') {
      $exePath = ($agyAppRunning | Select-Object -First 1 -ExpandProperty Path -ErrorAction SilentlyContinue)
      $agyAppRunning | Stop-Process -Force -ErrorAction SilentlyContinue
      Start-Sleep -Seconds 2
      if ($exePath -and (Test-Path $exePath)) {
        Start-Process -FilePath $exePath
        Write-Host ($(if ($isTr) { "  OK: Antigravity yeniden baslatildi." } else { "  OK: Antigravity restarted." })) -ForegroundColor Green
      }
    }
  }
}
Write-Host ""
