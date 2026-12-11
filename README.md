# Kokpit

🌍 **English** · [🇹🇷 Türkçe Dokümantasyon](#-türkçe-dokümantasyon)

A local, privacy-first **Google Antigravity** multi-account Gemini & Claude quota and reset tracker plugin (**MCP App**) powered by the official `agy` CLI.

> **Developer:** [Yusuf KAHRAMANER](https://www.kahramaner.com) · [Nagdos Technology](https://www.nagdos.com)

> **Security & Privacy:** Kokpit never reads, stores, or transmits any OAuth tokens or personal data to external servers. No external web server or separate browser window is required — it runs natively inside Antigravity and stores accounts locally in `${PLUGIN_DATA}/accounts.json` using official `agy usage --json` and `agy login --status` output.

![Kokpit Demo UI (Anonymized Demo Data)](docs/kokpit-demo.png)

*(The screenshot above uses strictly anonymized `@example.com` sample accounts.)*

## Features

* **Native Antigravity Sidebar & Side Pane (`global` + `aux_pane`):** Launches directly from the Antigravity left sidebar with a live status badge (`Kokpit  🟢 84% · 🟣 68%`) and the side pane `+` menu.
* **English Default + Live Bilingual Switch (`EN` / `TR`):** Defaults to English globally; switch between English and Turkish anytime with one click (`🌐 EN` / `🌐 TR`) or pick your language during setup.
* **Auto Account Discovery:** Automatically detects the active signed-in email via `agy login --status` and adds new accounts on sign-in.
* **Separate Gemini & Claude Meters + Visual Charts:** Active account donut gauges, cross-account distribution bars, and live 5-hour / weekly reset countdowns.
* **Automatic `Pro` / `Free` Tier & Smart Family Sync:** Automatically promotes accounts with 5h/Claude signals to `Pro`, steps auto-inferred `Pro` accounts back down to `Free` when Pro signals disappear *(manual plans are preserved)*, and automatically detaches `familyGroup` members if independent quota/reset divergence is detected.
* **Backup & Import:** Export or restore your account list anytime as local JSON.

## One-Click Setup & Uninstall

### Windows
Download or clone this repository and double-click **`Install.bat`** (or run `npm run setup`):

```powershell
# PowerShell setup (asks language: [1] English (Default) / [2] Türkçe):
powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1
```

To uninstall on Windows, double-click **`Uninstall.bat`** (or run `npm run uninstall`).

### macOS & Linux
Download or clone this repository, then run the setup script in Terminal:

```bash
git clone https://github.com/yusufkahramaner/kokpit.git
cd kokpit
bash install.sh
```

To uninstall on macOS / Linux:

```bash
bash uninstall.sh
```

What the installer does on both platforms:
1. Checks **Node.js 20+** and the official **Antigravity CLI (`agy`)** (optionally installs `agy` if missing).
2. Initializes a clean empty `${PLUGIN_DATA}/accounts.json` with your chosen language *(preserves existing accounts if already present)*.
3. Builds and installs the **Antigravity MCP App plugin** (`~/.gemini/config/plugins/quota-cockpit`), binds the resolved `node` executable path, and verifies the MCP stdio handshake.

> **Note:** If Antigravity is open during installation, restart Antigravity once so **Kokpit** appears in the left sidebar.

## Development & Tests

### Requirements
* Node.js 20+
* Official [Antigravity CLI (`agy`)](https://antigravity.google/docs/getting-started) (`v1.5.22+`)

```bash
npm run check
npm test
```

## Project Structure
* `Install.bat` & `scripts/setup.ps1` — One-click Windows installer
* `Uninstall.bat` & `scripts/uninstall.ps1` — One-click Windows uninstaller
* `install.sh` & `uninstall.sh` — One-click macOS & Linux installer / uninstaller
* `scripts/install-plugin.ps1` — Windows plugin builder, `node.exe` path binder, and MCP smoke test
* `plugin/` — Antigravity MCP App plugin source (`mcp-server.mjs` + single-file HTML builder)
* `docs/kokpit-demo.png` — Dashboard preview (EN, anonymized sample data)
* `docs/kokpit-demo-tr.png` — Dashboard preview (TR, anonymized sample data)
* `test/plugin.test.mjs` — Unit tests

---

## 🇹🇷 Türkçe Dokümantasyon

Tamamen **Antigravity** içinde yerel MCP App eklentisi olarak çalışan, güvenli ve resmi `agy` CLI tabanlı çoklu hesap **Google Antigravity** kota ve yenilenme takip eklentisi.

![Kokpit Demo Görünümü (Örnek Veriler)](docs/kokpit-demo-tr.png)

*(Yukarıdaki ekran görüntüsü tamamen örnek `@example.com` verileri ile oluşturulmuştur.)*

### Özellikler
* **Sol Menü & Yan Panel (`global` + `aux_pane`):** Antigravity sol kenar çubuğundan canlı kota rozetiyle (`Kokpit  🟢 84% · 🟣 68%`) ve sağ yan panel `+` menüsünden doğrudan açılır.
* **İngilizce / Türkçe Dil Desteği (`EN` / `TR`):** Varsayılan dil İngilizce olup kurulum sırasında `[2] Türkçe` seçebilir veya üst çubuktaki `🌐 EN / TR` butonuyla istediğiniz zaman tek tıkla değiştirebilirsiniz.
* **Otomatik Hesap Tanıma:** `agy login --status` üzerinden aktif oturum e-postasını otomatik algılar; yeni bir hesapla giriş yapıldığında listeye otomatik ekler.
* **Gemini & Claude Ayrımı + Grafik Özeti:** Donut grafikler, tüm hesapların karşılaştırmalı dağılım şeridi ve 5 saatlik / haftalık yenilenme geri sayımları.
* **Otomatik `Pro` / `Free` & Akıllı Aile Grubu Senkronu:** 5 saatlik / Claude sinyali gelen hesapları `Pro` yapar; bu sinyaller kaybolduğunda otomatik atanmış `Pro` hesapları `Free`’ye indirir *(elle seçilen planları korur)* ve bağımsız kota/reset sapması gördüğü üyeyi `familyGroup`’tan otomatik ayırır.
* **Yedekle & İçe Aktar:** Tüm hesap listesini tek tıkla JSON olarak yedekleyip geri yükleyebilirsiniz.

### Tek Tıkla Kurulum ve Kaldırma
* **Windows:** Repoyu indirdikten sonra **`Install.bat`** dosyasına çift tıklamanız *(veya `npm run setup`)* yeterlidir. Kaldırmak için **`Uninstall.bat`** *(veya `npm run uninstall`)* kullanabilirsiniz.
* **macOS / Linux:** Terminalde klasöre girip **`bash install.sh`** çalıştırın *(kaldırmak için **`bash uninstall.sh`**)*.
* Açılışta dil seçimi (`[1] English (Default)` / `[2] Türkçe`) sorulur. Antigravity açıksa sol menüde görünmesi için bir kez yeniden başlatın.

---

Developed by **[Yusuf KAHRAMANER](https://www.kahramaner.com)** — **[Nagdos Technology](https://www.nagdos.com)** ([github.com/yusufkahramaner/kokpit](https://github.com/yusufkahramaner/kokpit))
