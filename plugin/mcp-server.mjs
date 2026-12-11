import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  registerAppTool,
  registerAppResource,
  RESOURCE_MIME_TYPE
} from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_HTML_PATH = path.join(__dirname, 'dist', 'app.html');
const APP_URI = 'ui://quota-cockpit/app.html';

function normalizeLang(val) {
  return String(val || '').toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

const MESSAGES = {
  en: {
    notQueried: 'Not queried yet.',
    agyMissing: 'Antigravity CLI (agy) not found.',
    agyReadFailed: 'Could not read agy usage.',
    autoAdded: 'Auto-added',
    manualAdded: 'Added manually',
    activePrefix: 'Active account',
    unknown: 'Unknown',
    updated: 'Updated.',
    notFound: 'Account not found.',
    saved: 'Saved.',
    invalidEmail: 'Enter a valid email address.',
    added: 'Added.',
    deleted: 'Deleted.',
    invalidBackup: 'Invalid backup format.',
    imported: 'Backup imported.',
    langUpdated: 'Language updated.'
  },
  tr: {
    notQueried: 'Henüz sorgulanmadı.',
    agyMissing: 'agy CLI bulunamadı.',
    agyReadFailed: 'agy usage okunamadı.',
    autoAdded: 'Otomatik eklendi',
    manualAdded: 'Manuel eklendi',
    activePrefix: 'Aktif hesap',
    unknown: 'Bilinmiyor',
    updated: 'Güncellendi.',
    notFound: 'Hesap bulunamadı.',
    saved: 'Kaydedildi.',
    invalidEmail: 'Geçerli e-posta girin.',
    added: 'Eklendi.',
    deleted: 'Silindi.',
    invalidBackup: 'Geçersiz yedek formatı.',
    imported: 'Yedek içe aktarıldı.',
    langUpdated: 'Dil güncellendi.'
  }
};

function msg(lang, key) {
  const dict = MESSAGES[normalizeLang(lang)] || MESSAGES.en;
  return dict[key] || MESSAGES.en[key] || key;
}

function resolveCliDataDir() {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--data-dir=')) {
      return args[i].slice('--data-dir='.length).trim();
    }
    if (args[i] === '--data-dir' && args[i + 1]) {
      return args[i + 1].trim();
    }
  }
  return '';
}

function resolveDataFile() {
  if (process.env.QUOTA_DATA_FILE) return process.env.QUOTA_DATA_FILE;
  const cliDir = resolveCliDataDir();
  if (cliDir && cliDir !== '${PLUGIN_DATA}') {
    return path.join(cliDir, 'accounts.json');
  }
  return path.join(os.homedir(), '.gemini', 'antigravity', 'plugin_data', 'quota-cockpit', 'accounts.json');
}

const DATA_FILE = resolveDataFile();
const IS_INSIDE_AGY_SUBPROCESS =
  process.env.KOKPIT_INSIDE_AGY === '1' ||
  resolveCliDataDir().toLowerCase().includes('antigravity-cli');

const DEFAULT_STORE = {
  settings: {
    lang: 'en',
    activeAccountId: '',
    notificationsEnabled: false,
    autoSyncAgy: true
  },
  accounts: []
};

let writeQueue = Promise.resolve();
let lastAgySnapshot = {
  available: false,
  signedOut: false,
  fetchedAt: null,
  summary: null,
  signedEmail: null,
  matchedEmail: null,
  unmatchedAccount: false,
  reason: MESSAGES.en.notQueried
};

function resolveAgyBinary() {
  if (process.env.AGY_BIN) return process.env.AGY_BIN;
  if (process.platform === 'win32') {
    const candidates = [
      path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'antigravity', 'bin', 'agy.cmd')
    ];
    for (const c of candidates) {
      if (c && existsSync(c)) return c;
    }
  }
  return 'agy';
}

async function readStore() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.settings) parsed.settings = {};
    if (!parsed.settings.lang) parsed.settings.lang = 'en';
    if (!Array.isArray(parsed.accounts)) parsed.accounts = [];
    return parsed;
  } catch (err) {
    if (err?.code === 'ENOENT') {
      await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
      const initial = structuredClone(DEFAULT_STORE);
      await writeStore(initial);
      return initial;
    }
    throw err;
  }
}

async function writeStore(data) {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    const json = JSON.stringify(data, null, 2);
    const tmpFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpFile, json, 'utf8');
    let renamed = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await fs.rename(tmpFile, DATA_FILE);
        renamed = true;
        break;
      } catch (err) {
        if (err?.code !== 'EPERM' && err?.code !== 'EBUSY' && err?.code !== 'EACCES') {
          await fs.unlink(tmpFile).catch(() => {});
          throw err;
        }
        await new Promise((r) => setTimeout(r, 60 * (attempt + 1)));
      }
    }
    if (!renamed) {
      await fs.writeFile(DATA_FILE, json, 'utf8');
      await fs.unlink(tmpFile).catch(() => {});
    }
  });
  return writeQueue;
}

function clampPct(value, fallback = 100) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function cleanIsoOrNull(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseAgyUsageJson(parsed) {
  const groups = parsed?.command?.data?.groups;
  if (!Array.isArray(groups) || groups.length === 0) return null;

  let geminiBest = null;
  let claudeBest = null;
  let fallbackPrimary = null;
  let fallbackWeekly = null;
  let has5hWindow = false;

  for (const group of groups) {
    const label = `${group.name || ''} ${group.description || ''}`.toLowerCase();
    const isClaudeGroup = label.includes('claude');
    const isGeminiGroup = label.includes('gemini') || !isClaudeGroup;
    const buckets = Array.isArray(group.buckets) ? group.buckets : [];

    for (const b of buckets) {
      const pct = clampPct(Number(b.remaining_fraction ?? 1) * 100, 100);
      const resetAt = cleanIsoOrNull(b.reset_time);
      const win = String(b.window || b.id || '').toLowerCase();

      if (win.includes('5h') || win.includes('five')) has5hWindow = true;

      if (win.includes('weekly')) {
        if (!fallbackWeekly || pct < fallbackWeekly.pct) fallbackWeekly = { pct, resetAt };
      } else if (!fallbackPrimary || pct < fallbackPrimary.pct) {
        fallbackPrimary = { pct, resetAt };
      }

      if (isClaudeGroup) {
        if (!claudeBest || pct < claudeBest.pct) claudeBest = { pct, resetAt };
      } else if (isGeminiGroup) {
        if (!geminiBest || pct < geminiBest.pct) geminiBest = { pct, resetAt };
      }
    }
  }

  const effectiveGemini = geminiBest || fallbackPrimary || fallbackWeekly;
  const effectiveWeekly = fallbackWeekly || effectiveGemini;

  return {
    primaryPct: effectiveGemini ? effectiveGemini.pct : 100,
    weeklyPct: effectiveWeekly ? effectiveWeekly.pct : 100,
    resetAt: effectiveGemini ? effectiveGemini.resetAt : null,
    weeklyResetAt: effectiveWeekly ? effectiveWeekly.resetAt : null,
    claudePct: claudeBest ? claudeBest.pct : null,
    claudeResetAt: claudeBest ? claudeBest.resetAt : null,
    has5hWindow
  };
}

function findAccountMatch(accounts, summary, activeId) {
  if (!summary) return -1;
  const checks = [
    [summary.weeklyResetAt, (a) => a.weeklyResetAt || a.resetAt],
    [summary.resetAt, (a) => a.resetAt || a.weeklyResetAt],
    [summary.claudeResetAt, (a) => a.claudeResetAt]
  ];
  for (const [targetTs, pickField] of checks) {
    if (!targetTs) continue;
    const matches = [];
    for (let i = 0; i < accounts.length; i++) {
      const candidate = pickField(accounts[i]);
      if (candidate && candidate === targetTs) matches.push(i);
    }
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      const groups = new Set(matches.map((i) => accounts[i].familyGroup || ''));
      if (groups.size === 1 && !groups.has('')) {
        const activeIdx = matches.find((i) => accounts[i].id === activeId);
        return activeIdx !== undefined ? activeIdx : matches[0];
      }
    }
  }
  return -1;
}

function hasFamilyDivergence(peer, newSummary, nowMs) {
  if (!peer || !newSummary) return false;
  const peerResetIso = peer.lastDirectWeeklyResetAt || (peer.syncSource === 'agy-cli' ? (peer.weeklyResetAt || peer.resetAt) : null);
  const peerPct = typeof peer.lastDirectPct === 'number'
    ? peer.lastDirectPct
    : (peer.syncSource === 'agy-cli' && typeof peer.primaryPct === 'number' ? peer.primaryPct : null);
  const peerSawPro = typeof peer.lastDirectSawPro === 'boolean' ? peer.lastDirectSawPro : null;

  const peerResetMs = peerResetIso ? Date.parse(peerResetIso) : NaN;
  const newResetIso = newSummary.weeklyResetAt || newSummary.resetAt;
  const newResetMs = newResetIso ? Date.parse(newResetIso) : NaN;
  const hasProSignals = Boolean(newSummary.has5hWindow || typeof newSummary.claudePct === 'number');

  if (Number.isFinite(peerResetMs) && peerResetMs > nowMs + 60_000) {
    if (Number.isFinite(newResetMs)) {
      const diffMs = Math.abs(newResetMs - peerResetMs);
      if (diffMs > 120_000) {
        return true;
      }
      if (typeof peerPct === 'number' && newSummary.primaryPct > peerPct + 15) {
        return true;
      }
    }
    if (peerSawPro === true && !hasProSignals) {
      return true;
    }
  }
  return false;
}

function applyLiveToAccount(store, idx, summary, fetchedAt, options = {}) {
  const direct = options.direct !== false;
  const target = store.accounts[idx];
  const nowMs = Date.parse(fetchedAt) || Date.now();
  const prevTargetPlan = target.plan;
  let detachedFrom = '';

  if (direct && target.familyGroup) {
    const diverged = store.accounts.some(
      (peer, i) => i !== idx && peer.familyGroup === target.familyGroup && hasFamilyDivergence(peer, summary, nowMs)
    );
    if (diverged) {
      detachedFrom = target.familyGroup;
      store.accounts[idx] = { ...target, familyGroup: '' };
    }
  }

  const activeGroup = store.accounts[idx].familyGroup;
  const memberIdxs = activeGroup
    ? store.accounts.map((a, i) => (a.familyGroup === activeGroup ? i : -1)).filter((i) => i !== -1)
    : [idx];

  const hasProSignals = Boolean(summary.has5hWindow || typeof summary.claudePct === 'number');

  for (const i of memberIdxs) {
    const acc = store.accounts[i];
    const currentPlan = acc.plan;
    let inferredPlan = currentPlan;
    let sawProSignalsAt = acc.sawProSignalsAt || null;

    if (hasProSignals) {
      sawProSignalsAt = fetchedAt;
      if (currentPlan === 'Free' || !currentPlan) {
        inferredPlan = 'Pro';
      }
    } else if (currentPlan === 'Pro' && acc.manualPlan !== true && acc.sawProSignalsAt) {
      inferredPlan = 'Free';
    }

    const isDirectTarget = i === idx && direct;
    store.accounts[i] = {
      ...acc,
      plan: inferredPlan,
      ...(sawProSignalsAt ? { sawProSignalsAt } : {}),
      primaryPct: summary.primaryPct,
      weeklyPct: summary.weeklyPct,
      resetAt: summary.resetAt,
      weeklyResetAt: summary.weeklyResetAt,
      claudePct: summary.claudePct,
      claudeResetAt: summary.claudeResetAt,
      lastUpdatedAt: fetchedAt,
      syncSource: i === idx ? 'agy-cli' : 'agy-cli-family',
      ...(isDirectTarget
        ? {
            lastDirectSyncAt: fetchedAt,
            lastDirectWeeklyResetAt: summary.weeklyResetAt || summary.resetAt || null,
            lastDirectPct: summary.primaryPct,
            lastDirectSawPro: hasProSignals
          }
        : {})
    };
  }

  const nextTargetPlan = store.accounts[idx].plan;
  return {
    detachedFrom,
    planChanged: prevTargetPlan && nextTargetPlan && prevTargetPlan !== nextTargetPlan
      ? { from: prevTargetPlan, to: nextTargetPlan }
      : null
  };
}

async function getLoggedInEmail(bin) {
  try {
    const { stdout, stderr } = await execFileAsync(bin, ['login', '--status'], {
      timeout: 6000,
      windowsHide: true,
      env: { ...process.env, KOKPIT_INSIDE_AGY: '1' }
    });
    const out = `${stdout || ''}\n${stderr || ''}`;
    const m = out.match(/Signed in as\s+([^\s(]+@[^\s(]+)/i);
    return m ? m[1].trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

let syncInFlight = null;

async function syncWithAgy({ autoMatch = true } = {}) {
  if (!autoMatch || IS_INSIDE_AGY_SUBPROCESS) {
    const store = await readStore();
    return {
      accounts: store.accounts || [],
      settings: store.settings || { lang: 'en' },
      agyStatus: lastAgySnapshot,
      serverTime: new Date().toISOString()
    };
  }

  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const bin = resolveAgyBinary();
    let store = await readStore();
    const lang = normalizeLang(store.settings?.lang);

    try {
      const [{ stdout }, signedEmail] = await Promise.all([
        execFileAsync(bin, ['usage', '--json'], {
          timeout: 12000,
          windowsHide: true,
          env: { ...process.env, KOKPIT_INSIDE_AGY: '1' }
        }),
        getLoggedInEmail(bin)
      ]);
      const parsed = JSON.parse(stdout.trim());
      const summary = parseAgyUsageJson(parsed);
      const fetchedAt = new Date().toISOString();

      let matchedEmail = null;
      let unmatchedAccount = false;
      let autoNotice = '';

      if (summary) {
        store = await readStore();
        let idx = -1;

        if (signedEmail) {
          idx = store.accounts.findIndex((a) => a.email.toLowerCase() === signedEmail);
          if (idx === -1) {
            const id = `acc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
            const hasPro = summary.has5hWindow || typeof summary.claudePct === 'number';
            store.accounts.push({
              id,
              name: signedEmail.split('@')[0],
              email: signedEmail,
              plan: hasPro ? 'Pro' : 'Free',
              ...(hasPro ? { sawProSignalsAt: fetchedAt } : {}),
              familyGroup: '',
              authUser: '',
              browserStatus: msg(lang, 'autoAdded'),
              primaryPct: summary.primaryPct,
              weeklyPct: summary.weeklyPct,
              claudePct: summary.claudePct,
              resetAt: summary.resetAt,
              weeklyResetAt: summary.weeklyResetAt,
              claudeResetAt: summary.claudeResetAt,
              lastUpdatedAt: fetchedAt,
              syncSource: 'agy-cli',
              notes: ''
            });
            idx = store.accounts.length - 1;
          }
        } else {
          idx = findAccountMatch(store.accounts, summary, store.settings?.activeAccountId);
          if (idx === -1) {
            unmatchedAccount = true;
          }
        }

        if (idx !== -1) {
          store.settings.activeAccountId = store.accounts[idx].id;
          matchedEmail = store.accounts[idx].email;
          const outcome = applyLiveToAccount(store, idx, summary, fetchedAt, { direct: Boolean(signedEmail) });
          await writeStore(store);

          const notes = [];
          if (outcome.detachedFrom) {
            notes.push(
              lang === 'tr'
                ? `${matchedEmail} aile grubundan ayrıldı (bağımsız kota tespit edildi).`
                : `${matchedEmail} detached from family group (independent quota detected).`
            );
          }
          if (outcome.planChanged) {
            notes.push(
              lang === 'tr'
                ? `${matchedEmail} planı otomatik güncellendi: ${outcome.planChanged.to}`
                : `${matchedEmail} plan updated: ${outcome.planChanged.to}`
            );
          }
          autoNotice = notes.join(' · ');
        }
      }

      lastAgySnapshot = {
        available: true,
        signedOut: false,
        fetchedAt,
        summary,
        signedEmail,
        matchedEmail,
        unmatchedAccount,
        autoNotice,
        reason: null
      };
    } catch (err) {
      const rawMsg = err?.stderr?.trim() || err?.message || msg(lang, 'agyReadFailed');
      const signedOut = /sign in|not signed in/i.test(rawMsg);
      if (signedOut) {
        store = await readStore().catch(() => store);
        if (store && store.settings?.activeAccountId) {
          store.settings.activeAccountId = '';
          await writeStore(store).catch(() => {});
        }
      }
      lastAgySnapshot = {
        available: false,
        signedOut,
        fetchedAt: new Date().toISOString(),
        summary: null,
        signedEmail: null,
        matchedEmail: null,
        unmatchedAccount: false,
        reason: err?.code === 'ENOENT' ? msg(lang, 'agyMissing') : rawMsg
      };
    }

    store = await readStore();
    return {
      accounts: store.accounts || [],
      settings: store.settings || { lang: 'en' },
      agyStatus: lastAgySnapshot,
      serverTime: new Date().toISOString()
    };
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

function summarizeForModel(payload) {
  const lang = normalizeLang(payload.settings?.lang);
  const active = payload.accounts.find((a) => a.id === payload.settings?.activeAccountId);
  const lines = [
    `${msg(lang, 'activePrefix')}: ${active ? `${active.email} (${active.plan}, Gemini ${active.primaryPct}%)` : msg(lang, 'unknown')}`,
    ...payload.accounts.map((a) => {
      const claude = typeof a.claudePct === 'number' ? `, Claude ${a.claudePct}%` : '';
      return `- ${a.email} [${a.plan}]: Gemini ${a.primaryPct}%${claude}`;
    })
  ];
  return lines.join('\n');
}

const server = new McpServer(
  { name: 'quota-cockpit', version: '1.0.0' },
  { capabilities: { tools: {}, resources: {} } }
);

registerAppResource(
  server,
  'Kokpit UI',
  APP_URI,
  {
    description: 'Live Gemini & Claude quota and reset tracker inside Antigravity',
    mimeType: RESOURCE_MIME_TYPE,
    _meta: {
      ui: {
        prefersBorder: false
      }
    }
  },
  async () => {
    const html = await fs.readFile(APP_HTML_PATH, 'utf8');
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: {
            ui: {
              prefersBorder: false
            }
          }
        }
      ]
    };
  }
);

function buildEntrypointTitle(payload) {
  const active = payload.accounts?.find((a) => a.id === payload.settings?.activeAccountId);
  const gVal = active ? active.primaryPct : payload.agyStatus?.summary?.primaryPct;
  const cVal = active?.claudePct ?? payload.agyStatus?.summary?.claudePct;

  const gDot = typeof gVal !== 'number' ? '⚪' : gVal > 50 ? '🟢' : gVal > 20 ? '🟡' : '🔴';
  const gPct = typeof gVal === 'number' ? `${gVal}%` : '—';
  const cPct = typeof cVal === 'number' ? `${cVal}%` : '—';

  return `Kokpit  ${gDot} ${gPct} · 🟣 ${cPct}`;
}

let openTool = null;
let lastPublishedTitle = 'Kokpit';

function updateDynamicEntrypointTitle(payload) {
  if (!openTool || !payload) return;
  const nextTitle = buildEntrypointTitle(payload);
  if (nextTitle === lastPublishedTitle) return;
  lastPublishedTitle = nextTitle;
  openTool.update({
    title: nextTitle,
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: nextTitle },
          { type: 'global', title: nextTitle }
        ]
      }
    }
  });
  try {
    server.sendToolListChanged();
  } catch {
    // Ignore if transport is not yet ready
  }
}

openTool = registerAppTool(
  server,
  'open_quota_cockpit',
  {
    title: 'Kokpit',
    description: 'Open Kokpit to view live Antigravity Gemini & Claude quotas and reset timers across accounts.',
    inputSchema: {
      filter: z.enum(['all', 'available', 'low', 'exhausted', 'ready-reset']).optional()
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: 'Kokpit' },
          { type: 'global', title: 'Kokpit' }
        ]
      }
    }
  },
  async (args) => {
    const payload = await syncWithAgy({ autoMatch: true });
    updateDynamicEntrypointTitle(payload);
    return {
      content: [{ type: 'text', text: summarizeForModel(payload) }],
      structuredContent: { ...payload, initialFilter: args?.filter || 'all' }
    };
  }
);

server.registerTool(
  'cockpit_refresh',
  {
    title: 'Refresh Quotas',
    description: 'App-only tool: refreshes live usage from agy CLI and returns the updated store.',
    inputSchema: {},
    _meta: { ui: { visibility: ['app'] } }
  },
  async () => {
    const payload = await syncWithAgy({ autoMatch: true });
    updateDynamicEntrypointTitle(payload);
    return {
      content: [{ type: 'text', text: msg(payload.settings?.lang, 'updated') }],
      structuredContent: payload
    };
  }
);

server.registerTool(
  'cockpit_set_language',
  {
    title: 'Set Language',
    description: 'App-only tool: switches UI language between English (en) and Turkish (tr).',
    inputSchema: { lang: z.enum(['en', 'tr']) },
    _meta: { ui: { visibility: ['app'] } }
  },
  async (args) => {
    const store = await readStore();
    store.settings = { ...store.settings, lang: normalizeLang(args.lang) };
    await writeStore(store);
    const payload = await syncWithAgy({ autoMatch: false });
    return {
      content: [{ type: 'text', text: msg(store.settings.lang, 'langUpdated') }],
      structuredContent: payload
    };
  }
);

server.registerTool(
  'cockpit_update_account',
  {
    title: 'Update Account',
    description: 'App-only tool: updates an account entry in the local store.',
    inputSchema: {
      id: z.string(),
      name: z.string().optional(),
      email: z.string().optional(),
      plan: z.string().optional(),
      familyGroup: z.string().optional(),
      primaryPct: z.number().optional(),
      claudePct: z.number().nullable().optional(),
      resetAt: z.string().nullable().optional(),
      notes: z.string().optional()
    },
    _meta: { ui: { visibility: ['app'] } }
  },
  async (args) => {
    const store = await readStore();
    const lang = normalizeLang(store.settings?.lang);
    const idx = store.accounts.findIndex((a) => a.id === args.id);
    if (idx === -1) {
      return { isError: true, content: [{ type: 'text', text: msg(lang, 'notFound') }] };
    }
    const cur = store.accounts[idx];
    const cleanReset = args.resetAt !== undefined ? cleanIsoOrNull(args.resetAt) : cur.resetAt;
    const planChangedManually = args.plan !== undefined && args.plan.trim() !== cur.plan;
    store.accounts[idx] = {
      ...cur,
      ...(args.name !== undefined ? { name: args.name.trim().slice(0, 80) } : {}),
      ...(args.email !== undefined ? { email: args.email.trim().slice(0, 120) } : {}),
      ...(args.plan !== undefined ? { plan: args.plan.trim().slice(0, 40) } : {}),
      ...(planChangedManually ? { manualPlan: true } : {}),
      ...(args.familyGroup !== undefined ? { familyGroup: args.familyGroup.trim().slice(0, 40) } : {}),
      ...(args.primaryPct !== undefined ? { primaryPct: clampPct(args.primaryPct, cur.primaryPct) } : {}),
      ...(args.claudePct !== undefined ? { claudePct: args.claudePct === null ? null : clampPct(args.claudePct, 100) } : {}),
      resetAt: cleanReset,
      weeklyResetAt: cleanReset,
      ...(args.notes !== undefined ? { notes: args.notes.trim().slice(0, 300) } : {}),
      syncSource: 'manual',
      lastUpdatedAt: new Date().toISOString()
    };
    await writeStore(store);
    const payload = await syncWithAgy({ autoMatch: false });
    updateDynamicEntrypointTitle(payload);
    return { content: [{ type: 'text', text: msg(lang, 'saved') }], structuredContent: payload };
  }
);

server.registerTool(
  'cockpit_add_account',
  {
    title: 'Add Account',
    description: 'App-only tool: adds a new Google account entry.',
    inputSchema: {
      name: z.string().optional(),
      email: z.string(),
      plan: z.string().optional(),
      familyGroup: z.string().optional(),
      notes: z.string().optional()
    },
    _meta: { ui: { visibility: ['app'] } }
  },
  async (args) => {
    const store = await readStore();
    const lang = normalizeLang(store.settings?.lang);
    const email = args.email.trim();
    if (!email.includes('@')) {
      return { isError: true, content: [{ type: 'text', text: msg(lang, 'invalidEmail') }] };
    }
    const id = `acc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    store.accounts.push({
      id,
      name: (args.name || email.split('@')[0]).trim().slice(0, 80),
      email: email.slice(0, 120),
      plan: (args.plan || 'Free').trim().slice(0, 40),
      ...(args.plan && args.plan !== 'Free' ? { manualPlan: true } : {}),
      familyGroup: (args.familyGroup || '').trim().slice(0, 40),
      authUser: '',
      browserStatus: msg(lang, 'manualAdded'),
      primaryPct: 100,
      weeklyPct: 100,
      claudePct: null,
      resetAt: null,
      weeklyResetAt: null,
      claudeResetAt: null,
      lastUpdatedAt: null,
      notes: (args.notes || '').trim().slice(0, 300)
    });
    await writeStore(store);
    const payload = await syncWithAgy({ autoMatch: false });
    updateDynamicEntrypointTitle(payload);
    return { content: [{ type: 'text', text: msg(lang, 'added') }], structuredContent: payload };
  }
);

server.registerTool(
  'cockpit_delete_account',
  {
    title: 'Delete Account',
    description: 'App-only tool: removes an account from the store.',
    inputSchema: { id: z.string() },
    _meta: { ui: { visibility: ['app'] } }
  },
  async (args) => {
    const store = await readStore();
    const lang = normalizeLang(store.settings?.lang);
    store.accounts = store.accounts.filter((a) => a.id !== args.id);
    if (store.settings?.activeAccountId === args.id) {
      store.settings.activeAccountId = store.accounts[0]?.id || '';
    }
    await writeStore(store);
    const payload = await syncWithAgy({ autoMatch: false });
    updateDynamicEntrypointTitle(payload);
    return { content: [{ type: 'text', text: msg(lang, 'deleted') }], structuredContent: payload };
  }
);

server.registerTool(
  'cockpit_import_store',
  {
    title: 'Import Backup',
    description: 'App-only tool: restores accounts from a JSON backup.',
    inputSchema: {
      accounts: z.array(z.any()),
      settings: z.record(z.any()).optional()
    },
    _meta: { ui: { visibility: ['app'] } }
  },
  async (args) => {
    const current = await readStore();
    const lang = normalizeLang(current.settings?.lang);
    if (!Array.isArray(args.accounts)) {
      return { isError: true, content: [{ type: 'text', text: msg(lang, 'invalidBackup') }] };
    }
    const store = {
      settings: {
        ...DEFAULT_STORE.settings,
        lang,
        ...(args.settings && typeof args.settings === 'object' ? args.settings : {})
      },
      accounts: args.accounts
    };
    await writeStore(store);
    const payload = await syncWithAgy({ autoMatch: false });
    updateDynamicEntrypointTitle(payload);
    return { content: [{ type: 'text', text: msg(lang, 'imported') }], structuredContent: payload };
  }
);

async function refreshBadgeFromDisk() {
  try {
    const store = await readStore();
    updateDynamicEntrypointTitle({
      accounts: store.accounts || [],
      settings: store.settings || {},
      agyStatus: lastAgySnapshot
    });
  } catch {
    // Keep MCP server resilient
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isDirectRun) {
  process.stdin.on('end', () => process.exit(0));
  process.stdin.on('close', () => process.exit(0));

  const transport = new StdioServerTransport();
  await server.connect(transport);
  if (!IS_INSIDE_AGY_SUBPROCESS) {
    setTimeout(refreshBadgeFromDisk, 500);
    setInterval(refreshBadgeFromDisk, 60_000).unref();
  }
}

export {
  normalizeLang,
  readStore,
  writeStore,
  parseAgyUsageJson,
  findAccountMatch,
  hasFamilyDivergence,
  applyLiveToAccount,
  buildEntrypointTitle,
  summarizeForModel
};
