#!/usr/bin/env bash
set -euo pipefail

LANG_CHOICE=""
SKIP_PROMPTS=0

for arg in "$@"; do
  case "$arg" in
    --lang=en|--lang=EN) LANG_CHOICE="en" ;;
    --lang=tr|--lang=TR) LANG_CHOICE="tr" ;;
    --yes|-y) SKIP_PROMPTS=1 ;;
  esac
done

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_SRC="$REPO_ROOT/plugin"
PLUGIN_DST="$HOME/.gemini/config/plugins/quota-cockpit"
PLUGIN_DATA_DIR="$HOME/.gemini/antigravity/plugin_data/quota-cockpit"
PLUGIN_DATA_FILE="$PLUGIN_DATA_DIR/accounts.json"

echo ""
echo "=================================================="
echo "  Kokpit — Antigravity Plugin Installer (macOS / Linux)"
echo "  Nagdos Teknoloji · Yusuf KAHRAMANER"
echo "=================================================="
echo ""

EXPLICIT_LANG=0
if [ -n "$LANG_CHOICE" ]; then
  EXPLICIT_LANG=1
elif [ "$SKIP_PROMPTS" -eq 0 ]; then
  echo "Select UI language / Arayuz dilini secin:"
  echo "  [1] English (Default)"
  echo "  [2] Turkce"
  printf "Choice / Secim [1]: "
  read -r ans_lang
  case "${ans_lang:-1}" in
    2|tr|TR|turkce|turkish) LANG_CHOICE="tr"; EXPLICIT_LANG=1 ;;
    *) LANG_CHOICE="en"; EXPLICIT_LANG=1 ;;
  esac
  echo ""
else
  LANG_CHOICE="en"
fi

IS_TR=0
[ "$LANG_CHOICE" = "tr" ] && IS_TR=1

say() {
  if [ "$IS_TR" -eq 1 ]; then echo "$2"; else echo "$1"; fi
}

# 1. Node.js check
say "[1/4] Checking Node.js..." "[1/4] Node.js kontrol ediliyor..."
NODE_BIN="$(command -v node || true)"
if [ -z "$NODE_BIN" ] && [ -x "/opt/homebrew/bin/node" ]; then
  NODE_BIN="/opt/homebrew/bin/node"
elif [ -z "$NODE_BIN" ] && [ -x "/usr/local/bin/node" ]; then
  NODE_BIN="/usr/local/bin/node"
fi

if [ -z "$NODE_BIN" ]; then
  say "ERROR: Node.js 20+ not found. Install via Homebrew (brew install node) or https://nodejs.org" \
      "HATA: Node.js 20+ bulunamadi. Homebrew (brew install node) veya https://nodejs.org ile kurun."
  exit 1
fi

NODE_VER="$("$NODE_BIN" -v)"
NODE_MAJOR="${NODE_VER#v}"
NODE_MAJOR="${NODE_MAJOR%%.*}"
if [ "$NODE_MAJOR" -lt 20 ]; then
  say "ERROR: Node.js 20+ is required (found: $NODE_VER)." \
      "HATA: Node.js 20 veya uzeri gereklidir (mevcut: $NODE_VER)."
  exit 1
fi
say "  OK: Found Node.js $NODE_VER ($NODE_BIN)" "  OK: Node.js $NODE_VER bulundu ($NODE_BIN)"

# 2. Antigravity CLI (agy) check
say "[2/4] Checking Antigravity CLI (agy)..." "[2/4] Antigravity CLI (agy) kontrol ediliyor..."
AGY_BIN="$(command -v agy || true)"
if [ -z "$AGY_BIN" ] && [ -x "$HOME/.local/bin/agy" ]; then
  AGY_BIN="$HOME/.local/bin/agy"
fi

if [ -n "$AGY_BIN" ]; then
  say "  OK: Found agy CLI ($AGY_BIN)" "  OK: agy CLI bulundu ($AGY_BIN)"
else
  if [ "$SKIP_PROMPTS" -eq 0 ]; then
    if [ "$IS_TR" -eq 1 ]; then
      printf "  agy CLI bulunamadi. Resmi kurulum betigi ile simdi kurulsun mu? [E/h]: "
    else
      printf "  agy CLI not found. Install it now via official installer? [Y/n]: "
    fi
    read -r ans_cli
    if [ -z "${ans_cli:-}" ] || echo "$ans_cli" | grep -qiE '^(e|evet|y|yes)$'; then
      curl -fsSL https://antigravity.google/cli/install.sh | bash || true
    fi
  else
    say "  WARNING: agy CLI not found. Install it for live quota tracking." \
        "  UYARI: agy CLI kurulu degil. Canli kota takibi icin agy CLI kurmalisiniz."
  fi
fi

# 3. Prepare clean plugin store
say "[3/4] Preparing plugin data store..." "[3/4] Eklenti veri deposu hazirlaniyor..."
mkdir -p "$PLUGIN_DATA_DIR"
if [ -f "$PLUGIN_DATA_FILE" ]; then
  if [ "$EXPLICIT_LANG" -eq 1 ]; then
    "$NODE_BIN" -e "
      const fs = require('fs');
      const p = process.argv[1];
      const d = JSON.parse(fs.readFileSync(p, 'utf8'));
      d.settings = { ...(d.settings || {}), lang: process.argv[2] };
      fs.writeFileSync(p, JSON.stringify(d, null, 2));
    " "$PLUGIN_DATA_FILE" "$LANG_CHOICE"
  fi
  say "  OK: Preserved existing accounts ($PLUGIN_DATA_FILE)" \
      "  OK: Mevcut hesap verisi korundu ($PLUGIN_DATA_FILE)"
else
  "$NODE_BIN" -e "
    const fs = require('fs');
    fs.writeFileSync(process.argv[1], JSON.stringify({
      settings: { lang: process.argv[2], activeAccountId: '', notificationsEnabled: false, autoSyncAgy: true },
      accounts: []
    }, null, 2));
  " "$PLUGIN_DATA_FILE" "$LANG_CHOICE"
  say "  OK: Clean store initialized (lang: $LANG_CHOICE)" \
      "  OK: Temiz baslangic hazir (dil: $LANG_CHOICE)"
fi

# 4. Build & install Antigravity MCP App plugin
say "[4/4] Installing Antigravity MCP App plugin..." "[4/4] Antigravity MCP App eklentisi kuruluyor..."
mkdir -p "$PLUGIN_DST/assets" "$PLUGIN_DST/ui-src"
cp "$PLUGIN_SRC/plugin.json" "$PLUGIN_SRC/package.json" "$PLUGIN_SRC/mcp-server.mjs" "$PLUGIN_SRC/build-ui.mjs" "$PLUGIN_DST/"
[ -f "$PLUGIN_SRC/package-lock.json" ] && cp "$PLUGIN_SRC/package-lock.json" "$PLUGIN_DST/"
cp "$PLUGIN_SRC/assets/logo.svg" "$PLUGIN_DST/assets/"
cp "$PLUGIN_SRC/ui-src/client.mjs" "$PLUGIN_DST/ui-src/"

"$NODE_BIN" -e "
  const fs = require('fs');
  const cfg = {
    mcpServers: {
      quota_cockpit: {
        command: process.argv[1],
        args: ['\${PLUGIN_ROOT}/mcp-server.mjs', '--data-dir=\${PLUGIN_DATA}']
      }
    }
  };
  fs.writeFileSync(process.argv[2], JSON.stringify(cfg, null, 2));
" "$NODE_BIN" "$PLUGIN_DST/mcp_config.json"

(
  cd "$PLUGIN_DST"
  npm install --no-audit --no-fund
  "$NODE_BIN" build-ui.mjs
)

APP_HTML="$PLUGIN_DST/dist/app.html"
if [ ! -s "$APP_HTML" ]; then
  say "ERROR: Failed to build $APP_HTML" "HATA: Eklenti arayuzu derlenemedi: $APP_HTML"
  exit 1
fi

# Smoke-check MCP server stdio handshake
SMOKE_OK="$("$NODE_BIN" -e "
  const { spawn } = require('child_process');
  const child = spawn(process.argv[1], [process.argv[2], '--data-dir=' + process.argv[3]]);
  let out = '';
  child.stdout.on('data', (c) => {
    out += c.toString();
    if (out.includes('\"id\":2')) {
      const ok = out.includes('open_quota_cockpit') && out.includes('\"global\"');
      console.log(ok ? 'OK' : 'FAIL');
      child.kill();
      process.exit(ok ? 0 : 1);
    }
  });
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'kokpit-setup',version:'1.0'}}}) + '\n');
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'}) + '\n');
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/list',params:{}}) + '\n');
  setTimeout(() => { console.log('TIMEOUT'); child.kill(); process.exit(1); }, 6000);
" "$NODE_BIN" "$PLUGIN_DST/mcp-server.mjs" "$PLUGIN_DATA_DIR")"

if [ "$SMOKE_OK" != "OK" ]; then
  say "ERROR: MCP server verification failed." "HATA: MCP sunucusu dogrulamasi basarisiz oldu."
  exit 1
fi

if [ -n "${ANTIGRAVITY_CSRF_TOKEN:-}" ]; then
  LS_ADDR="${ANTIGRAVITY_LS_ADDRESS:-localhost:5387}"
  curl -sf -H "Content-Type: application/json" \
    -H "x-codeium-csrf-token: ${ANTIGRAVITY_CSRF_TOKEN}" \
    -d '{"serverName":"quota-cockpit_quota_cockpit"}' \
    "http://${LS_ADDR}/exa.language_server_pb.LanguageServerService/RefreshMcpServers" >/dev/null || true
fi

echo ""
say "Installation complete! ($PLUGIN_DST)" "Kurulum tamamlandi! ($PLUGIN_DST)"
say "  - Open from: Antigravity left sidebar -> 'Kokpit' or side pane '+' menu" \
    "  - Acilis yeri: Antigravity sol kenar cubugu -> 'Kokpit' ve sag panel '+' menusu"

if pgrep -xi "Antigravity" >/dev/null 2>&1; then
  echo ""
  say "IMPORTANT: Antigravity is currently running. Restart Antigravity once so 'Kokpit' appears in the left sidebar." \
      "ONEMLI: Antigravity su an acik gorunuyor. Sol menude 'Kokpit'in gorunmesi icin Antigravity'yi kapatip yeniden acin."
fi
echo ""
