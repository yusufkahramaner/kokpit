#!/usr/bin/env bash
set -euo pipefail

LANG_CHOICE=""
FORCE=0
REMOVE_DATA=0
KEEP_DATA=0

for arg in "$@"; do
  case "$arg" in
    --lang=en|--lang=EN) LANG_CHOICE="en" ;;
    --lang=tr|--lang=TR) LANG_CHOICE="tr" ;;
    --force|-f) FORCE=1 ;;
    --remove-data) REMOVE_DATA=1 ;;
    --keep-data) KEEP_DATA=1 ;;
  esac
done

PLUGIN_DST="$HOME/.gemini/config/plugins/quota-cockpit"
PLUGIN_DATA_DIR="$HOME/.gemini/antigravity/plugin_data/quota-cockpit"
PLUGIN_DATA_FILE="$PLUGIN_DATA_DIR/accounts.json"

if [ -z "$LANG_CHOICE" ] && [ -f "$PLUGIN_DATA_FILE" ] && command -v node >/dev/null 2>&1; then
  LANG_CHOICE="$(node -e "try{const d=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));if(d?.settings?.lang==='tr')console.log('tr');}catch{}" "$PLUGIN_DATA_FILE")"
fi
[ -z "$LANG_CHOICE" ] && LANG_CHOICE="en"

IS_TR=0
[ "$LANG_CHOICE" = "tr" ] && IS_TR=1

say() {
  if [ "$IS_TR" -eq 1 ]; then echo "$2"; else echo "$1"; fi
}

echo ""
echo "=================================================="
say "  Kokpit — Antigravity Plugin Uninstaller" "  Kokpit — Tek Tikla Kaldirma Sihirbazi"
echo "  Nagdos Teknoloji · Yusuf KAHRAMANER"
echo "=================================================="
echo ""

if [ "$FORCE" -eq 0 ]; then
  if [ "$IS_TR" -eq 1 ]; then
    printf "Kokpit eklentisi sistemden kaldirilsin mi? [E/h]: "
  else
    printf "Uninstall Kokpit plugin from this system? [Y/n]: "
  fi
  read -r confirm
  if [ -n "${confirm:-}" ] && ! echo "$confirm" | grep -qiE '^(e|evet|y|yes)$'; then
    say "Cancelled." "Islem iptal edildi."
    exit 0
  fi
fi

# 1. Stop running plugin process
say "[1/3] Stopping running Kokpit plugin processes..." "[1/3] Calisan Kokpit eklenti surecleri durduruluyor..."
pkill -f "quota-cockpit/mcp-server.mjs" >/dev/null 2>&1 || true

# 2. Remove plugin folder
say "[2/3] Removing Antigravity plugin..." "[2/3] Antigravity eklentisi kaldiriliyor..."
if [ -d "$PLUGIN_DST" ]; then
  rm -rf "$PLUGIN_DST"
  say "  OK: Plugin removed ($PLUGIN_DST)" "  OK: Eklenti kaldirildi ($PLUGIN_DST)"
else
  say "  Info: Plugin directory not found." "  Bilgi: Kurulu eklenti klasoru bulunamadi."
fi

# 3. Optional data cleanup
say "[3/3] Checking saved account data..." "[3/3] Eklenti verileri kontrol ediliyor..."
if [ -f "$PLUGIN_DATA_FILE" ]; then
  DELETE_DATA="$REMOVE_DATA"
  if [ "$DELETE_DATA" -eq 0 ] && [ "$KEEP_DATA" -eq 0 ] && [ "$FORCE" -eq 0 ]; then
    if [ "$IS_TR" -eq 1 ]; then
      printf "  Kayitli hesap verileriniz de tamamen silinsin mi? (Sifirdan kurulum icin E yazin) [e/H]: "
    else
      printf "  Delete saved account data as well? (Type Y for a clean reset) [y/N]: "
    fi
    read -r ans_data
    if echo "${ans_data:-}" | grep -qiE '^(e|evet|y|yes)$'; then
      DELETE_DATA=1
    fi
  fi
  if [ "$DELETE_DATA" -eq 1 ]; then
    rm -rf "$PLUGIN_DATA_DIR"
    say "  OK: Plugin data deleted ($PLUGIN_DATA_DIR)" "  OK: Eklenti verileri silindi ($PLUGIN_DATA_DIR)"
  else
    say "  Kept: Saved accounts preserved ($PLUGIN_DATA_FILE)" "  Korundu: Hesap verileri saklandi ($PLUGIN_DATA_FILE)"
  fi
else
  say "  Info: No saved data found." "  Bilgi: Silinecek hesap verisi bulunamadi."
fi

echo ""
say "Kokpit has been uninstalled! Restart Antigravity to refresh the sidebar." \
    "Kokpit kaldirildi! Sol menunun guncellenmesi icin Antigravity'yi yeniden baslatin."
echo ""
