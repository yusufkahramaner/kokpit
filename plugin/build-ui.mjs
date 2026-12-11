import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const esbuildBin = path.join(__dirname, 'node_modules', '.bin', process.platform === 'win32' ? 'esbuild.cmd' : 'esbuild');
const entry = path.join(__dirname, 'ui-src', 'client.mjs');
const outJs = path.join(__dirname, 'dist', 'bundle.js');
const outHtml = path.join(__dirname, 'dist', 'app.html');

await fs.mkdir(path.join(__dirname, 'dist'), { recursive: true });
await execFileAsync(esbuildBin, [entry, '--bundle', '--format=esm', '--minify', `--outfile=${outJs}`], { shell: process.platform === 'win32' });
const jsCode = await fs.readFile(outJs, 'utf8');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kokpit</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: var(--color-background-primary, light-dark(#f4f6fb, #0b0f17));
      --surface: var(--color-background-secondary, light-dark(#ffffff, #121826));
      --surface-elev: var(--color-background-tertiary, light-dark(#eef2f9, #192234));
      --border: var(--color-border-primary, light-dark(rgba(15,23,42,0.12), rgba(148,163,184,0.18)));
      --text: var(--color-text-primary, light-dark(#0f172a, #e2e8f0));
      --muted: var(--color-text-secondary, light-dark(#475569, #94a3b8));
      --brand: #2563eb;
      --ok: var(--color-text-success, light-dark(#059669, #34d399));
      --warn: var(--color-text-warning, light-dark(#d97706, #fbbf24));
      --danger: var(--color-text-danger, light-dark(#dc2626, #f87171));
    }
    :root[data-theme="dark"] { color-scheme: dark; }
    :root[data-theme="light"] { color-scheme: light; }
    select, select option {
      background-color: var(--surface-elev);
      color: var(--text);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg); color: var(--text);
      font-family: var(--font-sans, "Inter", "Segoe UI", system-ui, sans-serif);
      line-height: 1.45;
    }
    .hidden { display: none !important; }
    .shell { max-width: 1280px; margin: 0 auto; padding: 14px 16px 24px; }
    .topbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      padding-bottom: 12px; border-bottom: 1px solid var(--border);
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand-mark {
      width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center;
      font-weight: 800; font-size: 13px; background: linear-gradient(135deg, #2563eb, #7c3aed); color: #fff;
    }
    .brand h1 { margin: 0; font-size: 1.05rem; }
    .subtitle { margin: 0; font-size: 0.78rem; color: var(--muted); }
    .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
    .btn {
      display: inline-flex; align-items: center; gap: 6px;
      border: 1px solid var(--border); background: var(--surface); color: var(--text);
      border-radius: 9px; padding: 6px 11px; font-size: 0.8rem; font-weight: 600; cursor: pointer;
    }
    .btn:hover { border-color: var(--brand); }
    .btn-primary { background: var(--brand); color: #fff; border-color: transparent; }
    .btn-secondary { background: var(--surface-elev); }
    .btn-ghost { background: transparent; }
    .btn-danger { background: color-mix(in srgb, var(--danger) 14%, transparent); color: var(--danger); }
    .btn-xs { padding: 4px 8px; font-size: 0.74rem; border-radius: 7px; }
    .dot { width: 8px; height: 8px; border-radius: 999px; background: var(--muted); }
    .dot.ok { background: var(--ok); }
    .dot.warn { background: var(--warn); }
    .sync-countdown {
      font-size: 0.75rem; font-weight: 700; font-variant-numeric: tabular-nums;
      padding: 4px 8px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-elev); color: var(--muted);
    }
    .kpi-grid {
      margin-top: 14px; display: grid; grid-template-columns: 1.65fr 1fr 1fr 1fr; gap: 10px;
    }
    @media (max-width: 920px) { .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 540px) { .kpi-grid { grid-template-columns: 1fr; } }
    .kpi-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px;
      display: flex; flex-direction: column; gap: 5px;
    }
    .kpi-highlight {
      border-color: color-mix(in srgb, var(--brand) 50%, var(--border));
      background: color-mix(in srgb, var(--brand) 6%, var(--surface));
    }
    .hero-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .kpi-label { font-size: 0.74rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
    .kpi-value { font-size: 1.25rem; font-weight: 700; }
    .kpi-email { font-size: 0.98rem; word-break: break-word; }
    .kpi-meta { font-size: 0.78rem; color: var(--muted); }
    .mini-track { margin-top: 4px; height: 6px; border-radius: 999px; background: var(--surface-elev); overflow: hidden; }
    .mini-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--brand), var(--ok)); }
    .chart-panel {
      margin-top: 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 13px;
      padding: 12px 14px; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; align-items: center;
    }
    @media (max-width: 720px) { .chart-panel { grid-template-columns: 1fr; } }
    .chart-gauges { display: flex; gap: 12px; justify-content: center; }
    .gauge-card { position: relative; width: 96px; height: 96px; display: grid; place-items: center; }
    .gauge-svg { width: 96px; height: 96px; transform: rotate(-90deg); }
    .gauge-track { fill: none; stroke: var(--surface-elev); stroke-width: 9; }
    .gauge-fill { fill: none; stroke: var(--ok); stroke-width: 9; stroke-linecap: round; transition: stroke-dashoffset 0.35s ease; }
    .gauge-fill.ok { stroke: var(--ok); }
    .gauge-fill.warn { stroke: var(--warn); }
    .gauge-fill.danger { stroke: var(--danger); }
    .gauge-fill.claude { stroke: #8b5cf6; }
    .gauge-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
    .gauge-center strong { font-size: 1rem; font-weight: 800; line-height: 1.1; font-variant-numeric: tabular-nums; }
    .gauge-center span { font-size: 0.7rem; font-weight: 600; color: var(--muted); margin-top: 2px; }
    .chart-bars-wrap { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .chart-bars-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .chart-legend { display: inline-flex; gap: 10px; font-size: 0.72rem; color: var(--muted); font-weight: 600; }
    .chart-legend span { display: inline-flex; align-items: center; gap: 4px; }
    .legend-dot { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
    .legend-dot.gemini { background: var(--ok); }
    .legend-dot.claude { background: #8b5cf6; }
    .chart-bars { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px 10px; }
    .chart-item { display: flex; flex-direction: column; gap: 3px; padding: 5px 7px; border-radius: 8px; background: var(--surface-elev); border: 1px solid transparent; cursor: pointer; }
    .chart-item:hover { border-color: var(--brand); }
    .chart-item-head { display: flex; justify-content: space-between; gap: 6px; font-size: 0.72rem; font-weight: 600; }
    .chart-item-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chart-item-vals { white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--muted); }
    .chart-dual-track { display: flex; flex-direction: column; gap: 3px; }
    .chart-mini-bar { height: 4px; border-radius: 999px; background: color-mix(in srgb, var(--border) 60%, transparent); overflow: hidden; }
    .chart-mini-fill { height: 100%; border-radius: 999px; }
    .chart-mini-fill.ok { background: var(--ok); }
    .chart-mini-fill.warn { background: var(--warn); }
    .chart-mini-fill.danger { background: var(--danger); }
    .chart-mini-fill.claude { background: #8b5cf6; }
    .toolbar { margin-top: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .search-wrap { flex: 1 1 200px; }
    .search-wrap input, .sort-wrap select {
      width: 100%; padding: 7px 10px; border-radius: 9px; border: 1px solid var(--border);
      background: var(--surface); color: var(--text); font-size: 0.82rem;
    }
    .filter-pills { display: flex; flex-wrap: wrap; gap: 5px; }
    .pill {
      border: 1px solid var(--border); background: var(--surface); color: var(--muted);
      border-radius: 999px; padding: 5px 10px; font-size: 0.75rem; font-weight: 600; cursor: pointer;
    }
    .pill.active { background: var(--brand); color: #fff; border-color: transparent; }
    .accounts-grid { margin-top: 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; }
    .account-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 13px; padding: 12px;
      display: flex; flex-direction: column; gap: 9px;
    }
    .account-card.is-ready-reset { border-color: var(--ok); }
    .card-head { display: flex; flex-direction: column; gap: 6px; }
    .card-identity { display: flex; align-items: flex-start; gap: 9px; width: 100%; min-width: 0; }
    .avatar {
      width: 32px; height: 32px; flex-shrink: 0; border-radius: 9px; display: grid; place-items: center;
      font-weight: 700; font-size: 0.8rem; background: var(--surface-elev); color: var(--brand); border: 1px solid var(--border);
    }
    .title-block { min-width: 0; flex: 1; }
    .account-name { margin: 0; font-size: 0.9rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .email-copy-btn {
      display: inline-flex; align-items: center; gap: 4px; padding: 0; border: none; background: none;
      color: var(--muted); font-size: 0.78rem; cursor: pointer; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .email-copy-btn:hover { color: var(--brand); text-decoration: underline; }
    .plan-corner { margin-left: auto; flex-shrink: 0; }
    .badges { display: flex; flex-wrap: wrap; gap: 4px; }
    .badge {
      font-size: 0.7rem; font-weight: 700; padding: 2px 7px; border-radius: 999px;
      border: 1px solid var(--border); background: var(--surface-elev); color: var(--text);
    }
    .badge-ok { background: color-mix(in srgb, var(--ok) 15%, transparent); color: var(--ok); }
    .badge-warn { background: color-mix(in srgb, var(--warn) 15%, transparent); color: var(--warn); }
    .badge-danger { background: color-mix(in srgb, var(--danger) 15%, transparent); color: var(--danger); }
    .badge-muted { border-style: dashed; color: var(--muted); }
    .meter-group { display: flex; flex-direction: column; gap: 7px; }
    .meter-row { display: flex; flex-direction: column; gap: 3px; }
    .meter-label-line { display: flex; justify-content: space-between; font-size: 0.76rem; }
    .meter-title { color: var(--muted); font-weight: 600; }
    .meter-val { font-weight: 700; font-variant-numeric: tabular-nums; }
    .bar-track { height: 7px; border-radius: 999px; background: var(--surface-elev); overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; }
    .bar-fill.ok { background: var(--ok); }
    .bar-fill.warn { background: var(--warn); }
    .bar-fill.danger { background: var(--danger); }
    .reset-line { display: flex; justify-content: space-between; gap: 6px; font-size: 0.72rem; color: var(--muted); }
    .reset-line > span:last-child { white-space: nowrap; flex-shrink: 0; }
    .card-notes { margin: 0; font-size: 0.75rem; color: var(--muted); background: var(--surface-elev); padding: 5px 8px; border-radius: 7px; }
    .card-actions { margin-top: auto; display: flex; gap: 6px; padding-top: 6px; border-top: 1px solid var(--border); }
    .empty-state { text-align: center; padding: 28px; color: var(--muted); font-size: 0.85rem; }
    dialog {
      width: min(520px, calc(100vw - 24px)); border: 1px solid var(--border); border-radius: 14px; padding: 0;
      background: var(--surface); color: var(--text);
    }
    dialog:modal { overscroll-behavior: contain; }
    dialog::backdrop { overflow: hidden; overscroll-behavior: contain; background: rgba(0,0,0,0.5); }
    .dialog-form { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .dialog-header { display: flex; justify-content: space-between; align-items: center; }
    .dialog-header h2 { margin: 0; font-size: 1rem; }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    @media (max-width: 520px) { .form-grid { grid-template-columns: 1fr; } }
    .field { display: flex; flex-direction: column; gap: 4px; font-size: 0.78rem; font-weight: 600; }
    .field-full { grid-column: 1 / -1; }
    .field input, .field select, .field textarea {
      padding: 7px 9px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-elev); color: var(--text);
    }
    .dialog-footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-top: 8px; border-top: 1px solid var(--border); }
    .dialog-footer-right { display: flex; gap: 6px; margin-left: auto; }
    .toast {
      position: fixed; right: 14px; bottom: 14px; z-index: 9999; padding: 8px 12px; border-radius: 9px;
      background: var(--text); color: var(--bg); font-size: 0.8rem; font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark">AG</div>
        <div>
          <h1>Kokpit</h1>
          <p id="subtitleText" class="subtitle">Local Antigravity Quota Monitor · Nagdos Technology</p>
        </div>
      </div>
      <div class="actions">
        <span class="dot" id="agyDot"></span>
        <span id="syncCountdown" class="sync-countdown">60s</span>
        <button id="langBtn" class="btn btn-secondary" type="button" title="Switch language to Türkçe">🌐 EN</button>
        <button id="refreshBtn" class="btn btn-secondary" type="button">🔄 Refresh</button>
        <button id="exportBtn" class="btn btn-secondary" type="button">Backup</button>
        <button id="importBtn" class="btn btn-secondary" type="button">Import</button>
        <input id="importFile" type="file" accept="application/json,.json" class="hidden">
        <button id="addBtn" class="btn btn-primary" type="button">+ Add Account</button>
      </div>
    </header>

    <section class="kpi-grid">
      <article class="kpi-card kpi-highlight">
        <div class="hero-head">
          <span id="lblActiveAccount" class="kpi-label">Active Account</span>
          <span class="badge" id="kpiActivePlan">-</span>
        </div>
        <strong class="kpi-value kpi-email" id="kpiActiveEmail">-</strong>
        <div class="meter-group">
          <div class="meter-row">
            <div class="meter-label-line">
              <span id="lblHeroGemini" class="meter-title">Gemini Quota</span>
              <span class="meter-val" id="kpiActiveGeminiPct">-%</span>
            </div>
            <div class="bar-track"><div class="bar-fill ok" id="kpiActiveGeminiBar" style="width:0%"></div></div>
            <div class="reset-line" id="kpiActiveGeminiReset"></div>
          </div>
          <div class="meter-row">
            <div class="meter-label-line">
              <span id="lblHeroClaude" class="meter-title">Claude Quota</span>
              <span class="meter-val" id="kpiActiveClaudePct">—</span>
            </div>
            <div class="bar-track"><div class="bar-fill ok" id="kpiActiveClaudeBar" style="width:0%"></div></div>
            <div class="reset-line" id="kpiActiveClaudeReset"></div>
          </div>
        </div>
        <div class="card-actions">
          <button id="heroEditBtn" class="btn btn-xs btn-ghost" type="button">Edit</button>
        </div>
      </article>
      <article class="kpi-card">
        <span id="lblReady" class="kpi-label">Ready to Use</span>
        <strong class="kpi-value" id="kpiReady">-</strong>
        <span class="kpi-meta" id="kpiReadyMeta">-</span>
      </article>
      <article class="kpi-card">
        <span id="lblNextReset" class="kpi-label">Next Reset</span>
        <strong class="kpi-value" id="kpiNextReset">-</strong>
        <span class="kpi-meta" id="kpiNextResetMeta">-</span>
      </article>
      <article class="kpi-card">
        <span id="lblAvgQuota" class="kpi-label">Avg Remaining Quota</span>
        <strong class="kpi-value" id="kpiAvgQuota">-</strong>
        <div class="mini-track"><div class="mini-fill" id="kpiAvgBar" style="width:0%"></div></div>
      </article>
    </section>

    <section class="chart-panel" aria-label="Gemini and Claude Visual Chart">
      <div class="chart-gauges">
        <div class="gauge-card">
          <svg class="gauge-svg" viewBox="0 0 100 100" aria-hidden="true">
            <circle class="gauge-track" cx="50" cy="50" r="40"></circle>
            <circle class="gauge-fill ok" id="gaugeGeminiArc" cx="50" cy="50" r="40" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"></circle>
          </svg>
          <div class="gauge-center">
            <strong id="gaugeGeminiVal">-%</strong>
            <span>Gemini</span>
          </div>
        </div>
        <div class="gauge-card">
          <svg class="gauge-svg" viewBox="0 0 100 100" aria-hidden="true">
            <circle class="gauge-track" cx="50" cy="50" r="40"></circle>
            <circle class="gauge-fill claude" id="gaugeClaudeArc" cx="50" cy="50" r="40" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"></circle>
          </svg>
          <div class="gauge-center">
            <strong id="gaugeClaudeVal">—</strong>
            <span>Claude</span>
          </div>
        </div>
      </div>
      <div class="chart-bars-wrap">
        <div class="chart-bars-head">
          <span id="lblChartTitle" class="kpi-label">All Accounts · Gemini &amp; Claude</span>
          <div class="chart-legend">
            <span><i class="legend-dot gemini"></i>Gemini</span>
            <span><i class="legend-dot claude"></i>Claude</span>
          </div>
        </div>
        <div id="chartBars" class="chart-bars"></div>
      </div>
    </section>

    <section class="toolbar">
      <div class="search-wrap">
        <input id="searchInput" type="search" placeholder="Search accounts…">
      </div>
      <div class="filter-pills">
        <button class="pill active" data-filter="all" type="button"><span data-filter-label="all">All</span> (<span id="countAll">0</span>)</button>
        <button class="pill" data-filter="available" type="button"><span data-filter-label="available">Available</span> (<span id="countAvailable">0</span>)</button>
        <button class="pill" data-filter="low" type="button"><span data-filter-label="low">Low</span> (<span id="countLow">0</span>)</button>
        <button class="pill" data-filter="exhausted" type="button"><span data-filter-label="exhausted">Exhausted</span> (<span id="countExhausted">0</span>)</button>
        <button class="pill" data-filter="ready-reset" type="button"><span data-filter-label="ready-reset">Reset Ready</span> (<span id="countReadyReset">0</span>)</button>
      </div>
      <div class="sort-wrap">
        <select id="sortSelect">
          <option value="smart">Smart Order</option>
          <option value="next-reset">Soonest Reset</option>
          <option value="quota-desc">Highest Quota</option>
          <option value="plan">Plan Tier</option>
          <option value="original">Original Order</option>
        </select>
      </div>
    </section>

    <main>
      <div id="accountsGrid" class="accounts-grid"></div>
      <p id="emptyState" class="empty-state hidden">No matching accounts.</p>
    </main>
    <footer style="margin-top:18px;padding-top:10px;border-top:1px solid var(--border);font-size:0.75rem;color:var(--muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
      <span>
        <a id="brandOrgLink" href="https://www.nagdos.com" data-external-link="https://www.nagdos.com" style="color:var(--brand);font-weight:600;text-decoration:none;">Nagdos Technology</a>
        ·
        <a href="https://www.kahramaner.com" data-external-link="https://www.kahramaner.com" style="color:var(--brand);font-weight:600;text-decoration:none;">Yusuf KAHRAMANER</a>
      </span>
      <span id="footerBadge">Local Antigravity MCP App</span>
    </footer>
  </div>

  <dialog id="accountDialog" closedby="any" aria-labelledby="dialogTitle">
    <form id="accountForm" class="dialog-form" method="dialog">
      <div class="dialog-header">
        <h2 id="dialogTitle">Edit Account</h2>
        <button id="closeDialogBtn" class="btn btn-xs btn-ghost" type="button">✕</button>
      </div>
      <input type="hidden" id="fieldId">
      <div class="form-grid">
        <label class="field"><span id="lblFieldName">Display Name</span><input id="fieldName" type="text" required></label>
        <label class="field"><span id="lblFieldEmail">Email</span><input id="fieldEmail" type="email" required></label>
        <label class="field">
          <span id="lblFieldPlan">Plan</span>
          <select id="fieldPlan">
            <option value="Free">Free</option>
            <option value="Plus">Plus</option>
            <option value="Pro">Pro</option>
            <option value="Ultra">Ultra</option>
            <option value="Workspace">Workspace</option>
            <option value="API">API</option>
          </select>
        </label>
        <label class="field"><span><span id="lblFieldGemini">Gemini Quota:</span> <strong id="primaryValLabel">100%</strong></span><input id="fieldPrimaryPct" type="range" min="0" max="100"></label>
        <label class="field field-full"><span id="lblFieldFamily">Family Group (Optional — shared quota pool)</span><input id="fieldFamilyGroup" type="text" placeholder="e.g. family-1 (leave empty if solo)"></label>
        <label class="field field-full"><span id="lblFieldReset">Reset Time</span><input id="fieldResetAt" type="datetime-local"></label>
        <label class="field field-full"><span id="lblFieldNotes">Notes</span><textarea id="fieldNotes" rows="2"></textarea></label>
      </div>
      <div class="dialog-footer">
        <button id="deleteAccountBtn" class="btn btn-xs btn-danger hidden" type="button">Delete</button>
        <div class="dialog-footer-right">
          <button id="cancelDialogBtn" class="btn btn-xs btn-ghost" type="button">Cancel</button>
          <button id="saveDialogBtn" class="btn btn-xs btn-primary" type="submit">Save</button>
        </div>
      </div>
    </form>
  </dialog>

  <div id="toast" class="toast hidden"></div>
  <script type="module">${jsCode}</script>
</body>
</html>`;

await fs.writeFile(outHtml, html, 'utf8');
console.log(`Built ${outHtml} (${Buffer.byteLength(html, 'utf8')} bytes)`);
