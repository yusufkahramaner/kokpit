import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables
} from '@modelcontextprotocol/ext-apps';

const app = new App({ name: 'Kokpit', version: '1.0.0' });

const I18N = {
  en: {
    subtitle: 'Local Antigravity Quota Monitor · Nagdos Technology',
    orgName: 'Nagdos Technology',
    secUnit: 's',
    langBtn: '🌐 EN',
    langTitle: 'Switch language to Türkçe',
    refresh: '🔄 Refresh',
    refreshing: '⏳…',
    backup: 'Backup',
    importBtn: 'Import',
    addAccount: '+ Add Account',
    activeAccount: 'Active Account',
    geminiQuota: 'Gemini Quota',
    claudeQuota: 'Claude Quota',
    edit: 'Edit',
    readyTitle: 'Ready to Use',
    readyMeta: 'Accounts with available quota',
    readyResetMeta: (n) => `${n} reset timer(s) elapsed`,
    nextReset: 'Next Reset',
    noPendingReset: 'No pending reset',
    avgQuota: 'Avg Remaining Quota',
    allChartTitle: 'All Accounts · Gemini & Claude',
    searchPlaceholder: 'Search accounts…',
    filters: {
      all: 'All',
      available: 'Available',
      low: 'Low',
      exhausted: 'Exhausted',
      'ready-reset': 'Reset Ready'
    },
    sortOptions: {
      smart: 'Smart Order',
      'next-reset': 'Soonest Reset',
      'quota-desc': 'Highest Quota',
      plan: 'Plan Tier',
      original: 'Original Order'
    },
    emptyNoAccounts: "No accounts yet. Sign in to Antigravity to auto-add your active account, or click '+ Add Account'.",
    emptyFiltered: 'No matching accounts.',
    footerBadge: 'Local Antigravity MCP App',
    signedOut: 'Signed Out',
    noActiveSession: 'No Active Session',
    notSelected: 'None Selected',
    expired: 'Timer elapsed',
    resetsIn: (t) => `Resets in: ${t}`,
    notInPlan: 'Not included in plan',
    familyBadge: '👪 Family Group',
    familyTitle: 'Accounts in the same family group share one quota pool',
    unverified: 'Unverified',
    badgeReadyReset: 'Should Be Reset',
    badgeExhausted: 'Exhausted',
    badgeLow: 'Low',
    badgeAvailable: 'Available',
    copied: (email) => `Copied: ${email}`,
    dialogAdd: 'Add Account',
    dialogEdit: 'Edit Account',
    lblName: 'Display Name',
    lblEmail: 'Email',
    lblPlan: 'Plan',
    lblGemini: 'Gemini Quota:',
    lblFamily: 'Family Group (Optional — shared quota pool)',
    familyPlaceholder: 'e.g. family-1 (leave empty if solo)',
    lblReset: 'Reset Time',
    lblNotes: 'Notes',
    deleteBtn: 'Delete',
    cancelBtn: 'Cancel',
    saveBtn: 'Save',
    backupDownloaded: 'Backup downloaded.',
    invalidBackup: 'Not a valid Kokpit backup file.',
    importedCount: (n) => `${n} account(s) imported.`,
    importError: 'Import failed',
    refreshError: 'Refresh failed',
    updatedSaved: 'Account updated.',
    addedSaved: 'Account added.',
    saveError: 'Save failed',
    deletedSaved: 'Account deleted.',
    deleteError: 'Delete failed',
    langChanged: 'Language switched to English.',
    days: 'd',
    hours: 'h',
    mins: 'm'
  },
  tr: {
    subtitle: 'Antigravity İçi Canlı Takip · Nagdos Teknoloji',
    orgName: 'Nagdos Teknoloji',
    secUnit: 'sn',
    langBtn: '🌐 TR',
    langTitle: 'Switch language to English',
    refresh: '🔄 Yenile',
    refreshing: '⏳…',
    backup: 'Yedekle',
    importBtn: 'İçe Aktar',
    addAccount: '+ Hesap Ekle',
    activeAccount: 'Şu An Aktif Hesap',
    geminiQuota: 'Gemini Kota',
    claudeQuota: 'Claude Kota',
    edit: 'Düzenle',
    readyTitle: 'Kullanıma Hazır',
    readyMeta: 'Kullanılabilir görünen',
    readyResetMeta: (n) => `${n} hesabın süresi doldu`,
    nextReset: 'En Yakın Açılacak',
    noPendingReset: 'Bekleyen hesap yok',
    avgQuota: 'Ortalama Kalan Kota',
    allChartTitle: 'Tüm Hesaplar · Gemini & Claude',
    searchPlaceholder: 'Hesap ara…',
    filters: {
      all: 'Tümü',
      available: 'Müsait',
      low: 'Azaldı',
      exhausted: 'Beklemede',
      'ready-reset': 'Süresi Doldu'
    },
    sortOptions: {
      smart: 'Akıllı Sıra',
      'next-reset': 'En Yakın Reset',
      'quota-desc': 'Kalan Kota',
      plan: 'Plan Türü',
      original: 'Orijinal Sıra'
    },
    emptyNoAccounts: "Henüz kayıtlı hesap yok. Antigravity'de giriş yaptığınız hesap otomatik eklenir veya '+ Hesap Ekle' ile ekleyebilirsiniz.",
    emptyFiltered: 'Sonuç bulunamadı.',
    footerBadge: 'Yerel Antigravity MCP App',
    signedOut: 'Çıkış Yapıldı',
    noActiveSession: 'Oturum Açık Değil',
    notSelected: 'Seçilmedi',
    expired: 'Süre doldu',
    resetsIn: (t) => `Yenilenme: ${t}`,
    notInPlan: 'Bu planda tanımlı değil',
    familyBadge: '👪 Aile Grubu',
    familyTitle: 'Aynı aile grubundaki hesaplar aynı kotayı paylaşır',
    unverified: 'Doğrulanmadı',
    badgeReadyReset: 'Yenilenmiş Olmalı',
    badgeExhausted: 'Kota Bitti',
    badgeLow: 'Azaldı',
    badgeAvailable: 'Müsait',
    copied: (email) => `Kopyalandı: ${email}`,
    dialogAdd: 'Yeni Hesap Ekle',
    dialogEdit: 'Hesabı Düzenle',
    lblName: 'Görünen Ad',
    lblEmail: 'E-posta',
    lblPlan: 'Plan',
    lblGemini: 'Gemini Kota:',
    lblFamily: 'Aile Grubu (İsteğe bağlı — ortak kota grubu)',
    familyPlaceholder: 'Örn: aile-1 (boş bırakılabilir)',
    lblReset: 'Yenilenme Zamanı',
    lblNotes: 'Notlar',
    deleteBtn: 'Sil',
    cancelBtn: 'Vazgeç',
    saveBtn: 'Kaydet',
    backupDownloaded: 'Yedek indirildi.',
    invalidBackup: 'Geçerli Kokpit yedek dosyası değil.',
    importedCount: (n) => `${n} hesap içe aktarıldı.`,
    importError: 'İçe aktarma hatası',
    refreshError: 'Yenileme hatası',
    updatedSaved: 'Hesap güncellendi.',
    addedSaved: 'Hesap eklendi.',
    saveError: 'Kayıt hatası',
    deletedSaved: 'Hesap silindi.',
    deleteError: 'Silme hatası',
    langChanged: 'Dil Türkçe olarak güncellendi.',
    days: 'gün',
    hours: 'sa.',
    mins: 'dk.'
  }
};

const state = {
  accounts: [],
  settings: { lang: 'en', activeAccountId: '' },
  agyStatus: null,
  filter: 'all',
  sort: 'smart',
  search: '',
  secondsLeft: 60,
  refreshing: false,
  receivedToolResult: false
};

function getLang() {
  return state.settings?.lang === 'tr' ? 'tr' : 'en';
}

function t() {
  return I18N[getLang()] || I18N.en;
}

const el = {
  subtitleText: document.getElementById('subtitleText'),
  brandOrgLink: document.getElementById('brandOrgLink'),
  dot: document.getElementById('agyDot'),
  countdown: document.getElementById('syncCountdown'),
  langBtn: document.getElementById('langBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  exportBtn: document.getElementById('exportBtn'),
  importBtn: document.getElementById('importBtn'),
  importFile: document.getElementById('importFile'),
  addBtn: document.getElementById('addBtn'),
  lblActiveAccount: document.getElementById('lblActiveAccount'),
  lblHeroGemini: document.getElementById('lblHeroGemini'),
  lblHeroClaude: document.getElementById('lblHeroClaude'),
  lblReady: document.getElementById('lblReady'),
  lblNextReset: document.getElementById('lblNextReset'),
  lblAvgQuota: document.getElementById('lblAvgQuota'),
  lblChartTitle: document.getElementById('lblChartTitle'),
  footerBadge: document.getElementById('footerBadge'),
  kpiActivePlan: document.getElementById('kpiActivePlan'),
  kpiActiveEmail: document.getElementById('kpiActiveEmail'),
  kpiActiveGeminiPct: document.getElementById('kpiActiveGeminiPct'),
  kpiActiveGeminiBar: document.getElementById('kpiActiveGeminiBar'),
  kpiActiveGeminiReset: document.getElementById('kpiActiveGeminiReset'),
  kpiActiveClaudePct: document.getElementById('kpiActiveClaudePct'),
  kpiActiveClaudeBar: document.getElementById('kpiActiveClaudeBar'),
  kpiActiveClaudeReset: document.getElementById('kpiActiveClaudeReset'),
  heroEditBtn: document.getElementById('heroEditBtn'),
  kpiReady: document.getElementById('kpiReady'),
  kpiReadyMeta: document.getElementById('kpiReadyMeta'),
  kpiNextReset: document.getElementById('kpiNextReset'),
  kpiNextResetMeta: document.getElementById('kpiNextResetMeta'),
  kpiAvgQuota: document.getElementById('kpiAvgQuota'),
  kpiAvgBar: document.getElementById('kpiAvgBar'),
  gaugeGeminiArc: document.getElementById('gaugeGeminiArc'),
  gaugeGeminiVal: document.getElementById('gaugeGeminiVal'),
  gaugeClaudeArc: document.getElementById('gaugeClaudeArc'),
  gaugeClaudeVal: document.getElementById('gaugeClaudeVal'),
  chartBars: document.getElementById('chartBars'),
  searchInput: document.getElementById('searchInput'),
  sortSelect: document.getElementById('sortSelect'),
  grid: document.getElementById('accountsGrid'),
  emptyState: document.getElementById('emptyState'),
  countAll: document.getElementById('countAll'),
  countAvailable: document.getElementById('countAvailable'),
  countLow: document.getElementById('countLow'),
  countExhausted: document.getElementById('countExhausted'),
  countReadyReset: document.getElementById('countReadyReset'),
  dialog: document.getElementById('accountDialog'),
  dialogTitle: document.getElementById('dialogTitle'),
  form: document.getElementById('accountForm'),
  closeDialogBtn: document.getElementById('closeDialogBtn'),
  cancelDialogBtn: document.getElementById('cancelDialogBtn'),
  deleteBtn: document.getElementById('deleteAccountBtn'),
  saveDialogBtn: document.getElementById('saveDialogBtn'),
  lblFieldName: document.getElementById('lblFieldName'),
  lblFieldEmail: document.getElementById('lblFieldEmail'),
  lblFieldPlan: document.getElementById('lblFieldPlan'),
  lblFieldGemini: document.getElementById('lblFieldGemini'),
  lblFieldFamily: document.getElementById('lblFieldFamily'),
  lblFieldReset: document.getElementById('lblFieldReset'),
  lblFieldNotes: document.getElementById('lblFieldNotes'),
  fieldId: document.getElementById('fieldId'),
  fieldName: document.getElementById('fieldName'),
  fieldEmail: document.getElementById('fieldEmail'),
  fieldPlan: document.getElementById('fieldPlan'),
  fieldPrimaryPct: document.getElementById('fieldPrimaryPct'),
  fieldFamilyGroup: document.getElementById('fieldFamilyGroup'),
  primaryValLabel: document.getElementById('primaryValLabel'),
  fieldResetAt: document.getElementById('fieldResetAt'),
  fieldNotes: document.getElementById('fieldNotes'),
  toast: document.getElementById('toast')
};

function createEl(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add('hidden'), 2400);
}

function formatPct(pct) {
  return getLang() === 'tr' ? `%${pct}` : `${pct}%`;
}

function getCountdownInfo(iso) {
  if (!iso) return null;
  const targetMs = new Date(iso).getTime();
  if (Number.isNaN(targetMs)) return null;
  const dict = t();
  const diffMs = targetMs - Date.now();
  const expired = diffMs <= 0;
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const remMins = mins % 60;
  const parts = [];
  if (days) parts.push(`${days} ${dict.days}`);
  if (hours) parts.push(`${hours} ${dict.hours}`);
  parts.push(`${remMins} ${dict.mins}`);
  const d = new Date(targetMs);
  const dateLabel = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return { expired, msRemaining: diffMs, text: expired ? dict.expired : parts.join(' '), dateLabel };
}

function getAccountStatus(acc) {
  const cd = getCountdownInfo(acc.resetAt);
  if (acc.primaryPct === 0 && cd?.expired) return 'ready-reset';
  if (acc.primaryPct === 0) return 'exhausted';
  if (acc.primaryPct <= 25) return 'low';
  return 'available';
}

function getBarClass(pct) {
  if (pct > 50) return 'ok';
  if (pct > 20) return 'warn';
  return 'danger';
}

function getInitials(name, email) {
  const s = (name || email || 'AG').trim();
  const p = s.split(/\s+/);
  return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : s.slice(0, 2).toUpperCase();
}

function toDatetimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function applyTranslations() {
  const dict = t();
  document.documentElement.lang = getLang();
  el.subtitleText.textContent = dict.subtitle;
  el.langBtn.textContent = dict.langBtn;
  el.langBtn.title = dict.langTitle;
  el.refreshBtn.textContent = state.refreshing ? dict.refreshing : dict.refresh;
  el.exportBtn.textContent = dict.backup;
  el.importBtn.textContent = dict.importBtn;
  el.addBtn.textContent = dict.addAccount;
  el.countdown.textContent = `${state.secondsLeft}${dict.secUnit}`;

  el.lblActiveAccount.textContent = dict.activeAccount;
  el.lblHeroGemini.textContent = dict.geminiQuota;
  el.lblHeroClaude.textContent = dict.claudeQuota;
  el.heroEditBtn.textContent = dict.edit;
  el.lblReady.textContent = dict.readyTitle;
  el.lblNextReset.textContent = dict.nextReset;
  el.lblAvgQuota.textContent = dict.avgQuota;
  el.lblChartTitle.textContent = dict.allChartTitle;
  el.searchInput.placeholder = dict.searchPlaceholder;
  el.footerBadge.textContent = dict.footerBadge;
  if (el.brandOrgLink) el.brandOrgLink.textContent = dict.orgName;

  document.querySelectorAll('[data-filter-label]').forEach((span) => {
    const k = span.dataset.filterLabel;
    if (dict.filters[k]) span.textContent = dict.filters[k];
  });
  Array.from(el.sortSelect.options).forEach((opt) => {
    if (dict.sortOptions[opt.value]) opt.textContent = dict.sortOptions[opt.value];
  });

  el.lblFieldName.textContent = dict.lblName;
  el.lblFieldEmail.textContent = dict.lblEmail;
  el.lblFieldPlan.textContent = dict.lblPlan;
  el.lblFieldGemini.textContent = dict.lblGemini;
  el.lblFieldFamily.textContent = dict.lblFamily;
  el.fieldFamilyGroup.placeholder = dict.familyPlaceholder;
  el.lblFieldReset.textContent = dict.lblReset;
  el.lblFieldNotes.textContent = dict.lblNotes;
  el.deleteBtn.textContent = dict.deleteBtn;
  el.cancelDialogBtn.textContent = dict.cancelBtn;
  el.saveDialogBtn.textContent = dict.saveBtn;
}

function applyPayload(data) {
  if (!data) return;
  if (Array.isArray(data.accounts)) state.accounts = data.accounts;
  if (data.settings) state.settings = { lang: 'en', ...data.settings };
  if (data.agyStatus) state.agyStatus = data.agyStatus;
  if (data.initialFilter) state.filter = data.initialFilter;
  renderAll();
  if (data.agyStatus?.autoNotice) {
    showToast(data.agyStatus.autoNotice);
  }
}

function renderKPIs() {
  const dict = t();
  const accounts = state.accounts;
  let ready = 0;
  let resetReady = 0;
  let sum = 0;
  let soonest = null;

  for (const acc of accounts) {
    const st = getAccountStatus(acc);
    sum += acc.primaryPct;
    if (st === 'available' || st === 'low') ready++;
    if (st === 'ready-reset') {
      ready++;
      resetReady++;
    }
    const cd = getCountdownInfo(acc.resetAt);
    if (cd && !cd.expired && (!soonest || cd.msRemaining < soonest.cd.msRemaining)) {
      soonest = { acc, cd };
    }
  }

  el.kpiReady.textContent = `${ready} / ${accounts.length}`;
  el.kpiReadyMeta.textContent = resetReady > 0 ? dict.readyResetMeta(resetReady) : dict.readyMeta;

  const active = accounts.find((a) => a.id === state.settings.activeAccountId);
  if (active) {
    el.kpiActivePlan.textContent = active.plan;
    el.kpiActiveEmail.textContent = active.email;
    el.kpiActiveGeminiPct.textContent = formatPct(active.primaryPct);
    el.kpiActiveGeminiBar.className = `bar-fill ${getBarClass(active.primaryPct)}`;
    el.kpiActiveGeminiBar.style.width = `${active.primaryPct}%`;
    const gCd = getCountdownInfo(active.resetAt);
    el.kpiActiveGeminiReset.replaceChildren(
      createEl('span', '', gCd ? (gCd.expired ? dict.expired : dict.resetsIn(gCd.text)) : ''),
      createEl('span', '', gCd ? gCd.dateLabel : '')
    );

    const hasClaude = typeof active.claudePct === 'number';
    el.kpiActiveClaudePct.textContent = hasClaude ? formatPct(active.claudePct) : '—';
    el.kpiActiveClaudeBar.className = `bar-fill ${hasClaude ? getBarClass(active.claudePct) : 'none'}`;
    el.kpiActiveClaudeBar.style.width = hasClaude ? `${active.claudePct}%` : '0%';
    const cCd = hasClaude ? getCountdownInfo(active.claudeResetAt) : null;
    el.kpiActiveClaudeReset.replaceChildren(
      createEl('span', '', cCd ? (cCd.expired ? dict.expired : dict.resetsIn(cCd.text)) : (active.lastUpdatedAt ? dict.notInPlan : '')),
      createEl('span', '', cCd ? cCd.dateLabel : '')
    );
  } else {
    el.kpiActivePlan.textContent = state.agyStatus?.signedOut ? dict.signedOut : '-';
    el.kpiActiveEmail.textContent = state.agyStatus?.signedOut ? dict.noActiveSession : dict.notSelected;
    el.kpiActiveGeminiPct.textContent = '-%';
    el.kpiActiveGeminiBar.style.width = '0%';
    el.kpiActiveGeminiReset.replaceChildren();
    el.kpiActiveClaudePct.textContent = '—';
    el.kpiActiveClaudeBar.style.width = '0%';
    el.kpiActiveClaudeReset.replaceChildren();
  }

  if (soonest) {
    el.kpiNextReset.textContent = soonest.cd.text;
    el.kpiNextResetMeta.textContent = `${soonest.acc.email} (${soonest.cd.dateLabel})`;
  } else {
    el.kpiNextReset.textContent = '—';
    el.kpiNextResetMeta.textContent = dict.noPendingReset;
  }

  const avg = accounts.length ? Math.round(sum / accounts.length) : 0;
  el.kpiAvgQuota.textContent = formatPct(avg);
  el.kpiAvgBar.style.width = `${avg}%`;
  el.dot.className = state.agyStatus?.available ? 'dot ok' : 'dot warn';
}

function renderCounts() {
  const counts = { all: state.accounts.length, available: 0, low: 0, exhausted: 0, 'ready-reset': 0 };
  for (const a of state.accounts) counts[getAccountStatus(a)]++;
  el.countAll.textContent = counts.all;
  el.countAvailable.textContent = counts.available;
  el.countLow.textContent = counts.low;
  el.countExhausted.textContent = counts.exhausted;
  el.countReadyReset.textContent = counts['ready-reset'];
}

function getFilteredSorted() {
  const q = state.search.trim().toLowerCase();
  const list = state.accounts
    .map((acc, idx) => ({ acc, idx, status: getAccountStatus(acc) }))
    .filter(({ acc, status }) => {
      if (acc.id === state.settings.activeAccountId) return false;
      if (state.filter !== 'all' && status !== state.filter) return false;
      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.plan.toLowerCase().includes(q) ||
        (acc.familyGroup || '').toLowerCase().includes(q)
      );
    });

  list.sort((a, b) => {
    if (state.sort === 'original') return a.idx - b.idx;
    if (state.sort === 'quota-desc') return b.acc.primaryPct - a.acc.primaryPct;
    if (state.sort === 'plan') return a.acc.plan.localeCompare(b.acc.plan);
    if (state.sort === 'next-reset') {
      const ca = getCountdownInfo(a.acc.resetAt);
      const cb = getCountdownInfo(b.acc.resetAt);
      const ma = ca ? (ca.expired ? -1 : ca.msRemaining) : Number.MAX_SAFE_INTEGER;
      const mb = cb ? (cb.expired ? -1 : cb.msRemaining) : Number.MAX_SAFE_INTEGER;
      return ma - mb;
    }
    const rank = { 'ready-reset': 0, available: 1, low: 2, exhausted: 3 };
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    return b.acc.primaryPct - a.acc.primaryPct;
  });
  return list;
}

function buildCard(acc, status) {
  const dict = t();
  const card = createEl('article', 'account-card');
  if (status === 'ready-reset') card.classList.add('is-ready-reset');

  const head = createEl('div', 'card-head');
  const identity = createEl('div', 'card-identity');
  identity.appendChild(createEl('div', 'avatar', getInitials(acc.name, acc.email)));

  const titleBlock = createEl('div', 'title-block');
  titleBlock.appendChild(createEl('h3', 'account-name', acc.name || acc.email));
  const copyBtn = createEl('button', 'email-copy-btn', `${acc.email} 📋`);
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(acc.email);
      showToast(dict.copied(acc.email));
    } catch {
      showToast(acc.email);
    }
  });
  titleBlock.appendChild(copyBtn);
  identity.appendChild(titleBlock);
  identity.appendChild(createEl('span', 'badge plan-corner', acc.plan));

  const badges = createEl('div', 'badges');
  if (acc.familyGroup) {
    const fam = createEl('span', 'badge', dict.familyBadge);
    fam.title = dict.familyTitle;
    badges.appendChild(fam);
  }
  if (!acc.lastUpdatedAt) badges.appendChild(createEl('span', 'badge badge-muted', dict.unverified));
  else if (status === 'ready-reset') badges.appendChild(createEl('span', 'badge badge-ok', dict.badgeReadyReset));
  else if (status === 'exhausted') badges.appendChild(createEl('span', 'badge badge-danger', dict.badgeExhausted));
  else if (status === 'low') badges.appendChild(createEl('span', 'badge badge-warn', dict.badgeLow));
  else badges.appendChild(createEl('span', 'badge badge-ok', dict.badgeAvailable));

  head.append(identity, badges);
  card.appendChild(head);

  const meters = createEl('div', 'meter-group');
  const gRow = createEl('div', 'meter-row');
  const gLine = createEl('div', 'meter-label-line');
  gLine.append(createEl('span', 'meter-title', dict.geminiQuota), createEl('span', 'meter-val', formatPct(acc.primaryPct)));
  const gTrack = createEl('div', 'bar-track');
  const gFill = createEl('div', `bar-fill ${getBarClass(acc.primaryPct)}`);
  gFill.style.width = `${acc.primaryPct}%`;
  gTrack.appendChild(gFill);
  gRow.append(gLine, gTrack);
  const gCd = getCountdownInfo(acc.resetAt);
  if (gCd) {
    const rl = createEl('div', 'reset-line');
    rl.append(createEl('span', '', gCd.expired ? dict.expired : dict.resetsIn(gCd.text)), createEl('span', '', gCd.dateLabel));
    gRow.appendChild(rl);
  }
  meters.appendChild(gRow);

  const hasClaude = typeof acc.claudePct === 'number';
  const cRow = createEl('div', 'meter-row');
  const cLine = createEl('div', 'meter-label-line');
  cLine.append(createEl('span', 'meter-title', dict.claudeQuota), createEl('span', 'meter-val', hasClaude ? formatPct(acc.claudePct) : '—'));
  const cTrack = createEl('div', 'bar-track');
  const cFill = createEl('div', `bar-fill ${hasClaude ? getBarClass(acc.claudePct) : 'none'}`);
  cFill.style.width = hasClaude ? `${acc.claudePct}%` : '0%';
  cTrack.appendChild(cFill);
  cRow.append(cLine, cTrack);
  if (hasClaude) {
    const cCd = getCountdownInfo(acc.claudeResetAt);
    if (cCd) {
      const crl = createEl('div', 'reset-line');
      crl.append(createEl('span', '', cCd.expired ? dict.expired : dict.resetsIn(cCd.text)), createEl('span', '', cCd.dateLabel));
      cRow.appendChild(crl);
    }
  } else if (acc.lastUpdatedAt) {
    const cnl = createEl('div', 'reset-line');
    cnl.append(createEl('span', '', dict.notInPlan), createEl('span', '', ''));
    cRow.appendChild(cnl);
  }
  meters.appendChild(cRow);
  card.appendChild(meters);

  if (acc.notes) card.appendChild(createEl('p', 'card-notes', acc.notes));

  const actions = createEl('div', 'card-actions');
  const editBtn = createEl('button', 'btn btn-xs btn-ghost', dict.edit);
  editBtn.type = 'button';
  editBtn.addEventListener('click', () => openDialog(acc));
  actions.appendChild(editBtn);

  if (app.getHostCapabilities()?.openLinks) {
    const openBtn = createEl('button', 'btn btn-xs btn-ghost', 'Google ↗');
    openBtn.type = 'button';
    openBtn.addEventListener('click', () => {
      app.openLink({ url: `https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(acc.email)}` });
    });
    actions.appendChild(openBtn);
  }

  card.appendChild(actions);
  return card;
}

function renderGrid() {
  const dict = t();
  const items = getFilteredSorted();
  el.grid.replaceChildren();
  el.emptyState.textContent = state.accounts.length === 0 ? dict.emptyNoAccounts : dict.emptyFiltered;
  el.emptyState.classList.toggle('hidden', items.length > 0);
  const frag = document.createDocumentFragment();
  for (const { acc, status } of items) frag.appendChild(buildCard(acc, status));
  el.grid.appendChild(frag);
}

function renderCharts() {
  const accounts = state.accounts;
  const active = accounts.find((a) => a.id === state.settings.activeAccountId);

  const gPct = active ? active.primaryPct : 0;
  el.gaugeGeminiVal.textContent = active ? formatPct(gPct) : '-%';
  el.gaugeGeminiArc.setAttribute('class', `gauge-fill ${getBarClass(gPct)}`);
  el.gaugeGeminiArc.style.strokeDashoffset = String(100 - gPct);

  const hasClaude = active && typeof active.claudePct === 'number';
  const cPct = hasClaude ? active.claudePct : 0;
  el.gaugeClaudeVal.textContent = hasClaude ? formatPct(cPct) : '—';
  el.gaugeClaudeArc.style.strokeDashoffset = String(100 - cPct);

  const sorted = [...accounts].sort((a, b) => {
    const scoreA = Math.max(a.primaryPct, typeof a.claudePct === 'number' ? a.claudePct : 0);
    const scoreB = Math.max(b.primaryPct, typeof b.claudePct === 'number' ? b.claudePct : 0);
    return scoreB - scoreA;
  });

  const frag = document.createDocumentFragment();
  for (const acc of sorted) {
    const item = createEl('div', 'chart-item');
    item.title = `${acc.email} (${acc.plan})`;
    item.addEventListener('click', () => openDialog(acc));

    const head = createEl('div', 'chart-item-head');
    head.appendChild(createEl('span', 'chart-item-name', acc.email.split('@')[0]));
    const cLabel = typeof acc.claudePct === 'number' ? ` / ${formatPct(acc.claudePct)}` : '';
    head.appendChild(createEl('span', 'chart-item-vals', `${formatPct(acc.primaryPct)}${cLabel}`));

    const dual = createEl('div', 'chart-dual-track');
    const gTrack = createEl('div', 'chart-mini-bar');
    const gFill = createEl('div', `chart-mini-fill ${getBarClass(acc.primaryPct)}`);
    gFill.style.width = `${acc.primaryPct}%`;
    gTrack.appendChild(gFill);
    dual.appendChild(gTrack);

    if (typeof acc.claudePct === 'number') {
      const cTrack = createEl('div', 'chart-mini-bar');
      const cFill = createEl('div', 'chart-mini-fill claude');
      cFill.style.width = `${acc.claudePct}%`;
      cTrack.appendChild(cFill);
      dual.appendChild(cTrack);
    }

    item.append(head, dual);
    frag.appendChild(item);
  }
  el.chartBars.replaceChildren(frag);
}

function renderAll() {
  applyTranslations();
  renderKPIs();
  renderCharts();
  renderCounts();
  renderGrid();
}

function openDialog(acc = null) {
  const dict = t();
  const isNew = !acc;
  el.dialogTitle.textContent = isNew ? dict.dialogAdd : dict.dialogEdit;
  el.deleteBtn.classList.toggle('hidden', isNew);
  el.fieldId.value = acc?.id || '';
  el.fieldName.value = acc?.name || '';
  el.fieldEmail.value = acc?.email || '';
  el.fieldPlan.value = acc?.plan || 'Free';
  el.fieldFamilyGroup.value = acc?.familyGroup || '';
  el.fieldPrimaryPct.value = acc?.primaryPct ?? 100;
  el.primaryValLabel.textContent = `${el.fieldPrimaryPct.value}%`;
  el.fieldResetAt.value = toDatetimeLocal(acc?.resetAt);
  el.fieldNotes.value = acc?.notes || '';
  el.dialog.showModal();
}

async function refreshFromServer() {
  if (state.refreshing) return;
  state.refreshing = true;
  el.refreshBtn.disabled = true;
  el.refreshBtn.textContent = t().refreshing;
  try {
    const res = await app.callServerTool({ name: 'cockpit_refresh', arguments: {} });
    state.secondsLeft = 60;
    if (res?.structuredContent) applyPayload(res.structuredContent);
  } catch (err) {
    showToast(err?.message || t().refreshError);
  } finally {
    state.refreshing = false;
    el.refreshBtn.disabled = false;
    el.refreshBtn.textContent = t().refresh;
  }
}

function applyHostStyles(ctx) {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

app.ontoolinput = () => {};
app.ontoolresult = (result) => {
  state.receivedToolResult = true;
  if (result?.structuredContent) applyPayload(result.structuredContent);
};
app.onhostcontextchanged = (ctx) => applyHostStyles(ctx);

if (!('closedBy' in HTMLDialogElement.prototype)) {
  el.dialog.addEventListener('click', (event) => {
    if (event.target !== el.dialog) return;
    const r = el.dialog.getBoundingClientRect();
    const inside = r.top <= event.clientY && event.clientY <= r.top + r.height && r.left <= event.clientX && event.clientX <= r.left + r.width;
    if (!inside) el.dialog.close();
  });
}

el.langBtn.addEventListener('click', async () => {
  const nextLang = getLang() === 'en' ? 'tr' : 'en';
  state.settings.lang = nextLang;
  renderAll();
  showToast(t().langChanged);
  try {
    const res = await app.callServerTool({ name: 'cockpit_set_language', arguments: { lang: nextLang } });
    if (res?.structuredContent) applyPayload(res.structuredContent);
  } catch {
    // Keep optimistic language toggle if host is busy
  }
});

el.refreshBtn.addEventListener('click', refreshFromServer);
el.exportBtn.addEventListener('click', () => {
  const payload = JSON.stringify({ settings: state.settings, accounts: state.accounts }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kokpit-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t().backupDownloaded);
});
el.importBtn.addEventListener('click', () => el.importFile.click());
el.importFile.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed?.accounts)) {
      throw new Error(t().invalidBackup);
    }
    const res = await app.callServerTool({
      name: 'cockpit_import_store',
      arguments: { accounts: parsed.accounts, settings: parsed.settings }
    });
    if (res?.structuredContent) applyPayload(res.structuredContent);
    showToast(t().importedCount(parsed.accounts.length));
  } catch (err) {
    showToast(err?.message || t().importError);
  }
});
el.addBtn.addEventListener('click', () => openDialog(null));
el.closeDialogBtn.addEventListener('click', () => el.dialog.close());
el.cancelDialogBtn.addEventListener('click', () => el.dialog.close());
el.heroEditBtn.addEventListener('click', () => {
  const active = state.accounts.find((a) => a.id === state.settings.activeAccountId);
  if (active) openDialog(active);
});

el.fieldPrimaryPct.addEventListener('input', () => {
  el.primaryValLabel.textContent = `${el.fieldPrimaryPct.value}%`;
});
el.searchInput.addEventListener('input', (e) => {
  state.search = e.target.value;
  renderGrid();
});
el.sortSelect.addEventListener('change', (e) => {
  state.sort = e.target.value;
  renderGrid();
});
document.querySelectorAll('.pill[data-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.pill[data-filter]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.filter = btn.dataset.filter;
    renderGrid();
  });
});

el.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = el.fieldId.value;
  try {
    let res;
    if (id) {
      res = await app.callServerTool({
        name: 'cockpit_update_account',
        arguments: {
          id,
          name: el.fieldName.value.trim(),
          email: el.fieldEmail.value.trim(),
          plan: el.fieldPlan.value,
          familyGroup: el.fieldFamilyGroup.value.trim(),
          primaryPct: Number(el.fieldPrimaryPct.value),
          resetAt: el.fieldResetAt.value ? new Date(el.fieldResetAt.value).toISOString() : null,
          notes: el.fieldNotes.value.trim()
        }
      });
      showToast(t().updatedSaved);
    } else {
      res = await app.callServerTool({
        name: 'cockpit_add_account',
        arguments: {
          name: el.fieldName.value.trim(),
          email: el.fieldEmail.value.trim(),
          plan: el.fieldPlan.value,
          familyGroup: el.fieldFamilyGroup.value.trim(),
          notes: el.fieldNotes.value.trim()
        }
      });
      showToast(t().addedSaved);
    }
    if (res?.structuredContent) applyPayload(res.structuredContent);
    el.dialog.close();
  } catch (err) {
    showToast(err?.message || t().saveError);
  }
});

el.deleteBtn.addEventListener('click', async () => {
  const id = el.fieldId.value;
  if (!id) return;
  try {
    const res = await app.callServerTool({ name: 'cockpit_delete_account', arguments: { id } });
    if (res?.structuredContent) applyPayload(res.structuredContent);
    el.dialog.close();
    showToast(t().deletedSaved);
  } catch (err) {
    showToast(err?.message || t().deleteError);
  }
});

document.querySelectorAll('a[data-external-link]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const url = link.dataset.externalLink;
    if (!url) return;
    if (app.getHostCapabilities()?.openLinks) {
      e.preventDefault();
      app.openLink({ url });
    }
  });
});

await app.connect();
applyHostStyles(app.getHostContext());
setTimeout(() => {
  if (!state.receivedToolResult) refreshFromServer();
}, 400);

setInterval(() => {
  state.secondsLeft--;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 60;
    refreshFromServer();
  } else {
    el.countdown.textContent = `${state.secondsLeft}${t().secUnit}`;
  }
}, 1000);
