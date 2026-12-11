import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kokpit-plugin-test-'));
const testDataFile = path.join(tmpDir, 'accounts.json');
process.env.QUOTA_DATA_FILE = testDataFile;

const mod = await import('../plugin/mcp-server.mjs');
const {
  normalizeLang,
  readStore,
  writeStore,
  parseAgyUsageJson,
  findAccountMatch,
  applyLiveToAccount,
  buildEntrypointTitle,
  summarizeForModel
} = mod;

test.after(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

test('readStore initializes clean empty store with English default', async () => {
  const store = await readStore();
  assert.equal(Array.isArray(store.accounts), true);
  assert.equal(store.accounts.length, 0);
  assert.equal(store.settings.lang, 'en');
  assert.equal(store.settings.autoSyncAgy, true);
});

test('normalizeLang defaults to en and supports tr', () => {
  assert.equal(normalizeLang(''), 'en');
  assert.equal(normalizeLang('en-US'), 'en');
  assert.equal(normalizeLang('tr'), 'tr');
  assert.equal(normalizeLang('tr-TR'), 'tr');
});

test('writeStore handles concurrent writes safely without EPERM', async () => {
  await Promise.all(
    [10, 25, 50, 75, 90].map((pct) =>
      writeStore({
        settings: { lang: 'en', activeAccountId: 'a1' },
        accounts: [{ id: 'a1', email: 'user@example.com', primaryPct: pct }]
      })
    )
  );
  const store = await readStore();
  assert.equal(store.accounts.length, 1);
  assert.equal(store.accounts[0].email, 'user@example.com');
});

test('parseAgyUsageJson separates Gemini and Claude quotas and detects 5h Pro tier', () => {
  const parsed = {
    command: {
      data: {
        groups: [
          {
            name: 'Gemini Models',
            buckets: [
              { window: 'weekly', remaining_fraction: 0.42, reset_time: '2026-12-17T18:00:00Z' },
              { window: '5h', remaining_fraction: 0.95, reset_time: '2026-12-11T05:00:00Z' }
            ]
          },
          {
            name: 'Claude Models',
            buckets: [
              { window: '5h', remaining_fraction: 0.31, reset_time: '2026-12-11T04:15:00Z' }
            ]
          }
        ]
      }
    }
  };
  const s = parseAgyUsageJson(parsed);
  assert.equal(s.primaryPct, 42);
  assert.equal(s.weeklyPct, 42);
  assert.equal(s.claudePct, 31);
  assert.equal(s.has5hWindow, true);
  assert.equal(s.resetAt, '2026-12-17T18:00:00.000Z');
  assert.equal(s.claudeResetAt, '2026-12-11T04:15:00.000Z');
});

test('findAccountMatch keeps active member when accounts share a familyGroup', () => {
  const accounts = [
    { id: 'a1', email: 'one@example.com', familyGroup: 'fam-1', weeklyResetAt: '2026-12-13T18:30:48.000Z' },
    { id: 'a2', email: 'two@example.com', familyGroup: 'fam-1', weeklyResetAt: '2026-12-13T18:30:48.000Z' }
  ];
  const idx = findAccountMatch(accounts, { weeklyResetAt: '2026-12-13T18:30:48.000Z' }, 'a2');
  assert.equal(idx, 1);
});

test('findAccountMatch returns -1 on ambiguous non-family timestamp collision', () => {
  const accounts = [
    { id: 'a1', email: 'one@example.com', weeklyResetAt: '2026-12-17T18:59:34.000Z' },
    { id: 'a2', email: 'two@example.com', weeklyResetAt: '2026-12-17T18:59:34.000Z' }
  ];
  const idx = findAccountMatch(accounts, { weeklyResetAt: '2026-12-17T18:59:34.000Z' }, 'a1');
  assert.equal(idx, -1);
});

test('applyLiveToAccount updates shared familyGroup, auto-splits diverged accounts, and handles Pro <-> Free transitions', () => {
  const futureA = new Date(Date.now() + 4 * 86400_000).toISOString();
  const futureB = new Date(Date.now() + 6 * 86400_000).toISOString();

  // 1. Shared family group with identical window -> syncs both & promotes Free -> Pro
  const sharedStore = {
    accounts: [
      { id: 'a1', email: 'one@example.com', plan: 'Free', familyGroup: 'fam-1' },
      { id: 'a2', email: 'two@example.com', plan: 'Free', familyGroup: 'fam-1' },
      { id: 'a3', email: 'other@example.com', plan: 'Free' }
    ]
  };
  applyLiveToAccount(sharedStore, 1, {
    primaryPct: 80,
    weeklyPct: 80,
    resetAt: futureA,
    weeklyResetAt: futureA,
    claudePct: 65,
    claudeResetAt: futureA,
    has5hWindow: true
  }, new Date().toISOString(), { direct: true });

  assert.equal(sharedStore.accounts[0].plan, 'Pro');
  assert.equal(sharedStore.accounts[0].claudePct, 65);
  assert.equal(sharedStore.accounts[1].plan, 'Pro');
  assert.equal(sharedStore.accounts[1].familyGroup, 'fam-1');
  assert.equal(sharedStore.accounts[2].plan, 'Free');

  // 2. Peer (a1) leaves family -> logs in with independent reset window -> auto-detaches & auto-downgrades Pro -> Free
  const splitOutcome = applyLiveToAccount(sharedStore, 0, {
    primaryPct: 100,
    weeklyPct: 100,
    resetAt: futureB,
    weeklyResetAt: futureB,
    claudePct: null,
    claudeResetAt: null,
    has5hWindow: false
  }, new Date().toISOString(), { direct: true });

  assert.equal(splitOutcome.detachedFrom, 'fam-1');
  assert.equal(sharedStore.accounts[0].familyGroup, '');
  assert.equal(sharedStore.accounts[0].plan, 'Free');
  assert.equal(sharedStore.accounts[1].familyGroup, 'fam-1');
  assert.equal(sharedStore.accounts[1].primaryPct, 80);

  // 3. Manual Pro account is NEVER auto-downgraded when only weekly quota appears
  const manualStore = {
    accounts: [{ id: 'm1', email: 'manual@example.com', plan: 'Pro', manualPlan: true, sawProSignalsAt: new Date().toISOString() }]
  };
  applyLiveToAccount(manualStore, 0, {
    primaryPct: 50,
    weeklyPct: 50,
    resetAt: futureA,
    weeklyResetAt: futureA,
    claudePct: null,
    claudeResetAt: null,
    has5hWindow: false
  }, new Date().toISOString(), { direct: true });
  assert.equal(manualStore.accounts[0].plan, 'Pro');
});

test('buildEntrypointTitle and summarizeForModel format EN and TR output cleanly', () => {
  const payload = {
    settings: { lang: 'en', activeAccountId: 'a1' },
    accounts: [{ id: 'a1', email: 'alex@example.com', plan: 'Pro', primaryPct: 84, claudePct: 68 }]
  };
  assert.equal(buildEntrypointTitle(payload), 'Kokpit  🟢 84% · 🟣 68%');
  assert.match(summarizeForModel(payload), /^Active account: alex@example\.com/);

  payload.settings.lang = 'tr';
  assert.match(summarizeForModel(payload), /^Aktif hesap: alex@example\.com/);
});
