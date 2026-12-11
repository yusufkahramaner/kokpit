param(
  [ValidateSet('en', 'tr', '')]
  [string]$Lang = '',
  [switch]$Force,
  [switch]$RemoveData,
  [switch]$KeepData
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$pluginDst = Join-Path $env:USERPROFILE ".gemini\config\plugins\quota-cockpit"
$pluginDataDir = Join-Path $env:USERPROFILE ".gemini\antigravity\plugin_data\quota-cockpit"
$pluginDataFile = Join-Path $pluginDataDir "accounts.json"

$selectedLang = if ($Lang) { $Lang.ToLower() } else { "" }
if (-not $selectedLang -and (Test-Path $pluginDataFile)) {
  try {
    $d = [System.IO.File]::ReadAllText($pluginDataFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    if ($d.settings.lang -eq 'tr' -or $d.settings.lang -eq 'en') {
      $selectedLang = $d.settings.lang
    }
  } catch {}
}
if (-not $selectedLang) { $selectedLang = 'en' }
$isTr = ($selectedLang -eq 'tr')

function Stop-KokpitPluginProcesses {
  $count = 0
  try {
    $procs = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue
    foreach ($p in $procs) {
      if ([string]$p.CommandLine -match 'quota-cockpit[\\/]+mcp-server\.mjs') {
        $procObj = Get-Process -Id $p.ProcessId -ErrorAction SilentlyContinue
        Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
        if ($procObj) {
          $procObj.WaitForExit(2000) | Out-Null
        }
        $count++
      }
    }
  } catch {}
  return $count
}

function Remove-DirectoryWithRetry([string]$targetPath) {
  for ($attempt = 1; $attempt -le 4; $attempt++) {
    if (-not (Test-Path $targetPath)) { return $true }
    try {
      Stop-KokpitPluginProcesses | Out-Null
      Remove-Item $targetPath -Recurse -Force -ErrorAction Stop
      return $true
    } catch {
      Start-Sleep -Milliseconds (400 * $attempt)
    }
  }
  return (-not (Test-Path $targetPath))
}

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ($(if ($isTr) { "  Kokpit — Tek Tikla Kaldirma Sihirbazi" } else { "  Kokpit — Antigravity Plugin Uninstaller" })) -ForegroundColor Cyan
Write-Host "  Nagdos Teknoloji · Yusuf KAHRAMANER" -ForegroundColor DarkGray
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

if (-not $Force) {
  $promptConfirm = if ($isTr) { "Kokpit eklentisi sistemden kaldirilsin mi? [E/h]" } else { "Uninstall Kokpit plugin from this system? [Y/n]" }
  $confirm = Read-Host $promptConfirm
  if (-not ([string]::IsNullOrWhiteSpace($confirm) -or $confirm -match '^(e|evet|y|yes)$')) {
    Write-Host ($(if ($isTr) { "Islem iptal edildi." } else { "Cancelled." })) -ForegroundColor DarkYellow
    exit 0
  }
}

# 1. Stop running plugin processes
Write-Host ($(if ($isTr) { "[1/3] Calisan Kokpit eklenti surecleri kontrol ediliyor..." } else { "[1/3] Stopping running Kokpit plugin processes..." })) -ForegroundColor Yellow
$stoppedCount = Stop-KokpitPluginProcesses
if ($stoppedCount -gt 0) {
  Write-Host ($(if ($isTr) { "  OK: $stoppedCount eklenti sureci durduruldu." } else { "  OK: Stopped $stoppedCount plugin process(es)." })) -ForegroundColor Green
} else {
  Write-Host ($(if ($isTr) { "  Bilgi: Calisan eklenti sureci bulunamadi." } else { "  Info: No running plugin process found." })) -ForegroundColor DarkGray
}

# 2. Remove Antigravity MCP App plugin directory (handle file lock if Antigravity is open)
Write-Host ($(if ($isTr) { "[2/3] Antigravity eklentisi kaldiriliyor..." } else { "[2/3] Removing Antigravity plugin..." })) -ForegroundColor Yellow
if (Test-Path $pluginDst) {
  $removed = Remove-DirectoryWithRetry $pluginDst
  if (-not $removed) {
    $agyProcs = Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue
    if ($agyProcs -and -not $Force) {
      Write-Host ($(if ($isTr) { "  UYARI: Antigravity su an acik oldugu icin eklenti klasoru kilitli." } else { "  WARNING: Antigravity is currently running and locking the plugin folder." })) -ForegroundColor DarkYellow
      $promptClose = if ($isTr) { "  Kaldirma islemini tamamlamak icin Antigravity kapatilsin mi? [E/h]" } else { "  Close Antigravity now to finish uninstall? [Y/n]" }
      $ansClose = Read-Host $promptClose
      if ([string]::IsNullOrWhiteSpace($ansClose) -or $ansClose -match '^(e|evet|y|yes)$') {
        $agyProcs | Stop-Process -Force -ErrorAction SilentlyContinue
        Get-Process -Name "language_server*" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
        $removed = Remove-DirectoryWithRetry $pluginDst
      }
    }
  }
  if (-not $removed) {
    throw $(if ($isTr) { "Eklenti klasoru baska bir islem tarafindan kullaniliyor ($pluginDst). Lutfen Antigravity uygulamasini kapatip Uninstall.bat'i tekrar calistirin." } else { "Plugin folder is locked by another process ($pluginDst). Close Antigravity and run Uninstall.bat again." })
  }
  Write-Host ($(if ($isTr) { "  OK: Eklenti kaldirildi ($pluginDst)." } else { "  OK: Plugin removed ($pluginDst)." })) -ForegroundColor Green
} else {
  Write-Host ($(if ($isTr) { "  Bilgi: Kurulu eklenti klasoru bulunamadi." } else { "  Info: Plugin directory not found." })) -ForegroundColor DarkGray
}

# 3. Optional saved account data cleanup
Write-Host ($(if ($isTr) { "[3/3] Eklenti verileri kontrol ediliyor..." } else { "[3/3] Checking saved account data..." })) -ForegroundColor Yellow
if (Test-Path $pluginDataFile) {
  $shouldDeleteData = $RemoveData.IsPresent
  if (-not $shouldDeleteData -and -not $KeepData -and -not $Force) {
    $promptData = if ($isTr) { "  Kayitli hesap verileriniz de tamamen silinsin mi? (Sifirdan temiz kurulum icin E yazin) [e/H]" } else { "  Delete saved account data as well? (Type Y for a clean reset) [y/N]" }
    $ansData = Read-Host $promptData
    if ($ansData -match '^(e|evet|y|yes)$') {
      $shouldDeleteData = $true
    }
  }
  if ($shouldDeleteData) {
    Remove-Item $pluginDataDir -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host ($(if ($isTr) { "  OK: Eklenti verileri silindi ($pluginDataDir)." } else { "  OK: Plugin data deleted ($pluginDataDir)." })) -ForegroundColor Green
  } else {
    Write-Host ($(if ($isTr) { "  Korundu: Hesap verileri saklandi ($pluginDataFile)." } else { "  Kept: Saved accounts preserved ($pluginDataFile)." })) -ForegroundColor DarkGray
  }
} else {
  Write-Host ($(if ($isTr) { "  Bilgi: Silinecek hesap verisi bulunamadi." } else { "  Info: No saved data found." })) -ForegroundColor DarkGray
}

Write-Host ""
Write-Host ($(if ($isTr) { "Kokpit sistemden basariyla kaldirildi!" } else { "Kokpit has been uninstalled!" })) -ForegroundColor Green
Write-Host ($(if ($isTr) { "  - Antigravity'yi yeniden baslatabilirsiniz." } else { "  - You can now restart Antigravity." })) -ForegroundColor White
Write-Host ""
