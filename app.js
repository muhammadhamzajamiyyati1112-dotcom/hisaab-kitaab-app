(function () {
  'use strict';

  const STORAGE_KEY = 'hisab_kitab_urdu_v1';
  const THEME_KEY = 'hisab_kitab_theme';

  const INCOME_SOURCES = [
    { key: 'مدرسی فنڈ', label: 'مدرسی فنڈ', tint: 'tint-chart-1', colorVar: 'var(--chart-1)', core: true },
    { key: 'مدرسہ طالبعلمی فیس', label: 'مدرسہ طالبعلمی فیس', tint: 'tint-chart-2', colorVar: 'var(--chart-2)', core: true },
    { key: 'ٹویشن فیس', label: 'ٹویشن فیس', tint: 'tint-chart-3', colorVar: 'var(--chart-3)', core: true },
    { key: 'قرض وصولی', label: 'قرض وصولی', tint: 'tint-chart-4', colorVar: 'var(--chart-4)', core: false },
    { key: 'دیگر آمدن', label: 'دیگر آمدن', tint: 'tint-chart-5', colorVar: 'var(--chart-5)', core: false }
  ];

  const EXPENSE_CATEGORIES = [
    'راشن اور کھانا',
    'بجلی / گیس / پانی بل',
    'سفر اور پٹرول',
    'گھر کے اخراجات',
    'کرایہ',
    'صحت اور دوائیاں',
    'تعلیمی / مدرسہ اخراجات',
    'قرض کی ادائیگی',
    'صدقہ و خیرات',
    'دیگر اخراجات'
  ];

  const URDU_MONTHS = [
    'جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون',
    'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'
  ];
  const URDU_DAYS = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];

  // ---------- Theme Handling ----------
  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === 'dark' || theme === 'light') {
      root.setAttribute('data-theme', theme);
    } else {
      root.removeAttribute('data-theme');
    }
    const isDark = theme === 'dark' ||
      (!theme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.getElementById('icon-moon').classList.toggle('hidden', isDark);
    document.getElementById('icon-sun').classList.toggle('hidden', !isDark);
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    applyTheme(saved);
    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      const root = document.documentElement;
      const currentDark = root.getAttribute('data-theme') === 'dark' ||
        (!root.getAttribute('data-theme') && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      const next = currentDark ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  }

  // ---------- PWA Install Prompt & Service Worker ----------
  let deferredInstallPrompt = null;

  function initPWA() {
    const statusEl = document.getElementById('pwa-status-text');
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

    if (isStandalone) {
      statusEl.textContent = 'ماشاءاللہ! یہ ایپ آپ کے موبائل/کمپیوٹر پر بطور انسٹال شدہ ایپ چل رہی ہے۔';
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js')
        .then(() => {
          if (!isStandalone) {
            statusEl.textContent = 'آف لائن سپورٹ فعال ہے۔ آپ اس ایپ کو ہوم اسکرین پر انسٹال کر سکتے ہیں۔';
          }
        })
        .catch(() => {
          statusEl.textContent = 'آف لائن سروس ورکر لوڈ نہیں ہو سکا (HTTPS لنک پر اپلوڈ کرنے کے بعد خودکار فعال ہو جائے گا)۔';
        });
    } else if (!isStandalone) {
      statusEl.textContent = 'ابھی یہ ایپ لوکل فائل کے طور پر کھلی ہے۔ HTTPS (جیسے Netlify یا GitHub Pages) پر اپلوڈ کرنے کے بعد "انسٹال" بٹن خود ظاہر ہوگا۔';
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      document.getElementById('install-banner').classList.remove('hidden');
      document.getElementById('btn-settings-install').classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      document.getElementById('install-banner').classList.add('hidden');
      document.getElementById('btn-settings-install').classList.add('hidden');
      statusEl.textContent = 'ایپ کامیابی سے انسٹال ہو گئی ہے!';
      showToast('ایپ کامیابی سے ہوم اسکرین پر انسٹال ہو گئی!');
    });

    const triggerInstall = async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        document.getElementById('install-banner').classList.add('hidden');
        document.getElementById('btn-settings-install').classList.add('hidden');
      }
      deferredInstallPrompt = null;
    };

    document.getElementById('btn-install-app').addEventListener('click', triggerInstall);
    document.getElementById('btn-settings-install').addEventListener('click', triggerInstall);
    document.getElementById('btn-dismiss-install').addEventListener('click', () => {
      document.getElementById('install-banner').classList.add('hidden');
    });

    // iOS Safari hint
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    const isSafari = /^((?!chrome|android).)*safari/i.test(window.navigator.userAgent);
    let iosDismissed = false;
    try { iosDismissed = localStorage.getItem('hisab_kitab_ios_hint_done') === '1'; } catch (e) {}
    if (isIos && isSafari && !isStandalone && !iosDismissed) {
      document.getElementById('ios-install-hint').classList.remove('hidden');
    }
    document.getElementById('btn-dismiss-ios').addEventListener('click', () => {
      document.getElementById('ios-install-hint').classList.add('hidden');
      try { localStorage.setItem('hisab_kitab_ios_hint_done', '1'); } catch (e) {}
    });
  }

  // ---------- Date Helpers (Local Time, Pakistan UTC+5 safe) ----------
  function pad2(n) { return String(n).padStart(2, '0'); }

  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function getCurrentMonthStr() {
    return getTodayStr().slice(0, 7);
  }

  function shiftDate(dateStr, deltaDays) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
  }

  function shiftMonth(monthStr, deltaMonths) {
    const [y, m] = monthStr.split('-').map(Number);
    const dt = new Date(y, m - 1 + deltaMonths, 1);
    return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`;
  }

  function formatUrduDate(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return `${URDU_DAYS[dt.getDay()]}، ${d} ${URDU_MONTHS[m - 1]} ${y}`;
  }

  function formatUrduMonth(monthStr) {
    if (!monthStr) return '';
    const [y, m] = monthStr.split('-').map(Number);
    return `${URDU_MONTHS[m - 1]} ${y}`;
  }

  function formatMoney(val) {
    const n = Math.round(Number(val) || 0);
    const cur = (state.settings && state.settings.currency) ? state.settings.currency : 'روپے';
    const formatted = Math.abs(n).toLocaleString('en-US');
    return n < 0 ? `-${formatted} ${cur}` : `${formatted} ${cur}`;
  }

  function formatNum(val) {
    return Math.round(Number(val) || 0).toLocaleString('en-US');
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- Sample Data ----------
  function buildSampleData() {
    const today = getTodayStr();
    const ym = today.slice(0, 7);
    const d1 = `${ym}-02`;
    const d2 = `${ym}-05`;
    const d3 = shiftDate(today, -3);
    const d4 = shiftDate(today, -1);

    return {
      version: 1,
      isSampleData: true,
      hideSampleBanner: false,
      settings: { ownerName: '', currency: 'روپے' },
      transactions: [
        { id: 'tx_s1', type: 'income', category: 'مدرسی فنڈ', amount: 12000, date: today, method: 'نقد', party: 'مدرسہ دفتر', note: 'ماہانہ مدرسی فنڈ کی پہلی قسط', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s2', type: 'income', category: 'مدرسہ طالبعلمی فیس', amount: 4500, date: today, method: 'نقد', party: '3 طلبہ', note: 'محمد زید، عمر، ابوبکر کی فیس', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s3', type: 'income', category: 'ٹویشن فیس', amount: 3000, date: today, method: 'ایزی پیسہ', party: 'عبداللہ', note: 'ماہانہ ٹویشن فیس', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s4', type: 'expense', category: 'راشن اور کھانا', amount: 2200, date: today, method: 'نقد', party: 'کریانہ اسٹور', note: 'سبزی اور روزمرہ سامان', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s5', type: 'expense', category: 'سفر اور پٹرول', amount: 600, date: today, method: 'نقد', party: '', note: 'موٹرسائیکل پٹرول', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s6', type: 'income', category: 'ٹویشن فیس', amount: 6000, date: d4, method: 'نقد', party: 'حمزہ اور حسن', note: 'ٹویشن فیس وصول ہوئی', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s7', type: 'expense', category: 'بجلی / گیس / پانی بل', amount: 4800, date: d3, method: 'جاز کیش', party: 'بجلی بل', note: 'گھر کا بجلی کا بل', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s8', type: 'income', category: 'مدرسی فنڈ', amount: 15000, date: d1, method: 'بینک', party: 'مدرسہ کمیٹی', note: 'فنڈ وصولی', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_s9', type: 'income', category: 'مدرسہ طالبعلمی فیس', amount: 7500, date: d2, method: 'نقد', party: '5 طلبہ', note: 'ماہانہ فیس جمع', loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() },
        { id: 'tx_sln1', type: 'expense', category: 'قرض کی ادائیگی', amount: 5000, date: d2, method: 'نقد', party: 'حافظ بلال', note: 'ماہانہ قسط ادا کی گئی', loanId: 'ln_s1', loanPaymentId: 'lp_s1', createdAt: new Date().toISOString() },
        { id: 'tx_sln2', type: 'income', category: 'قرض وصولی', amount: 2500, date: d4, method: 'نقد', party: 'محمد عمران', note: 'قرض کی قسط واپس ملی', loanId: 'ln_s2', loanPaymentId: 'lp_s2', createdAt: new Date().toISOString() }
      ],
      loans: [
        {
          id: 'ln_s1', direction: 'payable', person: 'حافظ بلال', totalAmount: 40000, monthlyInstallment: 5000, dueDay: 5,
          startDate: shiftDate(today, -60), note: 'ذاتی ضرورت کے لیے لیا گیا قرض',
          payments: [
            { id: 'lp_s0', amount: 5000, date: shiftDate(today, -30), method: 'نقد', note: 'پچھلے مہینے کی قسط', linkedTxId: null },
            { id: 'lp_s1', amount: 5000, date: d2, method: 'نقد', note: 'ماہانہ قسط ادا کی گئی', linkedTxId: 'tx_sln1' }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: 'ln_s2', direction: 'receivable', person: 'محمد عمران', totalAmount: 15000, monthlyInstallment: 2500, dueDay: 15,
          startDate: shiftDate(today, -40), note: 'ساتھی مدرس کو قرض دیا',
          payments: [
            { id: 'lp_s2', amount: 2500, date: d4, method: 'نقد', note: 'قرض کی قسط واپس ملی', linkedTxId: 'tx_sln2' }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: 'ln_s3', direction: 'payable', person: 'میزان / موٹرسائیکل قسط', totalAmount: 60000, monthlyInstallment: 6000, dueDay: 28,
          startDate: shiftDate(today, -90), note: 'ہر مہینے کی 28 تاریخ کو قسط',
          payments: [
            { id: 'lp_s3a', amount: 6000, date: shiftDate(today, -32), method: 'بینک', note: 'قسط نمبر 1', linkedTxId: null }
          ],
          createdAt: new Date().toISOString()
        }
      ]
    };
  }

  // ---------- State ----------
  let state = loadState();
  let activeTab = 'daily';
  let selectedDate = getTodayStr();
  let selectedMonth = getCurrentMonthStr();
  let loanFilter = 'all';
  let expandedLoanIds = new Set();
  let currentTxType = 'income';
  let currentLoanDir = 'payable';
  let confirmCallback = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildSampleData();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.loans)) return buildSampleData();
      parsed.settings = parsed.settings || { ownerName: '', currency: 'روپے' };
      return parsed;
    } catch (e) {
      return buildSampleData();
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { showToast('ڈیٹا محفوظ کرنے میں مسئلہ پیش آیا۔'); }
  }

  // ---------- Loan Helpers ----------
  function getLoanPaidTotal(loan) {
    return (loan.payments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }
  function getLoanRemaining(loan) {
    return Math.max(0, (Number(loan.totalAmount) || 0) - getLoanPaidTotal(loan));
  }
  function getLoanPaidInMonth(loan, monthStr) {
    return (loan.payments || []).filter(p => String(p.date || '').startsWith(monthStr))
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }
  function getSourceMeta(cat) {
    return INCOME_SOURCES.find(s => s.key === cat) || { key: cat, label: cat, tint: 'tint-chart-5', colorVar: 'var(--chart-5)', core: false };
  }
  function getActiveDueLoansForMonth(monthStr) {
    const result = [];
    for (const loan of state.loans) {
      const remaining = getLoanRemaining(loan);
      if (remaining <= 0) continue;
      const monthly = Number(loan.monthlyInstallment) || 0;
      if (monthly <= 0) continue;
      const paidThisMonth = getLoanPaidInMonth(loan, monthStr);
      if (paidThisMonth < Math.min(monthly, remaining)) {
        result.push({ loan, remaining, expected: Math.min(monthly, remaining), paidThisMonth });
      }
    }
    return result.sort((a, b) => (Number(a.loan.dueDay) || 31) - (Number(b.loan.dueDay) || 31));
  }

  // ---------- UI Helpers ----------
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function askConfirm(title, message, onConfirm, okLabel = 'جی ہاں') {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    document.getElementById('confirm-ok').textContent = okLabel;
    confirmCallback = onConfirm;
    document.getElementById('modal-confirm').classList.remove('hidden');
  }

  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
  function openModal(id) { document.getElementById(id).classList.remove('hidden'); }

  function copyText(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }
  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); showToast(successMsg); }
    catch (e) { showToast('کاپی کرنے میں مسئلہ آیا۔'); }
    document.body.removeChild(ta);
  }

  // ---------- Renders ----------
  function renderHeader() {
    const owner = (state.settings && state.settings.ownerName || '').trim();
    document.getElementById('header-subtitle').textContent = owner
      ? `${owner} — یومیہ آمدن، خرچ اور ماہانہ قرضوں کا روزنامچہ`
      : 'یومیہ آمدن، خرچ اور ماہانہ قرضوں کا روزنامچہ';

    document.getElementById('sample-banner').classList.toggle('hidden', !(state.isSampleData && !state.hideSampleBanner));

    const dueCount = getActiveDueLoansForMonth(getCurrentMonthStr()).length;
    const badge = document.getElementById('nav-loan-badge');
    badge.textContent = String(dueCount);
    badge.classList.toggle('hidden', dueCount <= 0);
  }

  function renderDailyTxRow(tx) {
    const isInc = tx.type === 'income';
    const subParts = [];
    if (tx.party) subParts.push(escapeHtml(tx.party));
    if (tx.note) subParts.push(escapeHtml(tx.note));
    if (tx.method) subParts.push(escapeHtml(tx.method));

    return `
      <div class="subcard tx-row">
        <div class="flex-1 stack-xs">
          <div class="row-wrap" style="gap:6px;">
            <span class="badge ${isInc ? getSourceMeta(tx.category).tint : 'tint-error'}">${escapeHtml(tx.category)}</span>
            ${tx.loanId ? '<span class="badge tint-warning">قرض کھاتہ</span>' : ''}
          </div>
          <div class="text-xs text-muted">${subParts.length ? subParts.join(' • ') : 'کوئی اضافی تفصیل نہیں'}</div>
        </div>
        <div class="tx-row-right">
          <span class="font-bold num ${isInc ? 'text-success' : 'text-error'}" style="font-size:0.96rem;">${isInc ? '+' : '-'}${formatMoney(tx.amount)}</span>
          <div class="row no-print" style="gap:5px;">
            <button type="button" data-edit-tx="${tx.id}" class="btn btn-soft btn-xs">ترمیم</button>
            <button type="button" data-del-tx="${tx.id}" class="btn btn-xs tint-error">حذف</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderDaily() {
    document.getElementById('daily-date-input').value = selectedDate;
    document.getElementById('daily-date-label').textContent = formatUrduDate(selectedDate);

    const dayTxs = state.transactions.filter(t => t.date === selectedDate)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const incTxs = dayTxs.filter(t => t.type === 'income');
    const expTxs = dayTxs.filter(t => t.type === 'expense');

    const dayIncome = incTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const dayExpense = expTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const dayNet = dayIncome - dayExpense;

    const monthStr = selectedDate.slice(0, 7);
    const monthTxs = state.transactions.filter(t => (t.date || '').startsWith(monthStr));
    const monthIncome = monthTxs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const monthExpense = monthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);

    document.getElementById('daily-total-income').textContent = formatMoney(dayIncome);
    document.getElementById('daily-income-count').textContent = `${incTxs.length} اندراجات`;
    document.getElementById('daily-total-expense').textContent = formatMoney(dayExpense);
    document.getElementById('daily-expense-count').textContent = `${expTxs.length} اندراجات`;

    const netEl = document.getElementById('daily-net-balance');
    netEl.textContent = formatMoney(dayNet);
    netEl.className = `kpi-val num ${dayNet >= 0 ? 'text-success' : 'text-error'}`;
    document.getElementById('daily-month-balance-hint').innerHTML =
      `اس مہینے کی بچت: <span class="num font-bold">${formatMoney(monthIncome - monthExpense)}</span>`;

    const totalPayable = state.loans.filter(l => l.direction === 'payable').reduce((s, l) => s + getLoanRemaining(l), 0);
    const totalReceivable = state.loans.filter(l => l.direction === 'receivable').reduce((s, l) => s + getLoanRemaining(l), 0);
    document.getElementById('daily-payable-total').textContent = formatMoney(totalPayable);
    document.getElementById('daily-receivable-total').textContent = formatMoney(totalReceivable);

    const coreSources = INCOME_SOURCES.filter(s => s.core);
    document.getElementById('daily-income-sources-grid').innerHTML = coreSources.map(src => {
      const todaySum = incTxs.filter(t => t.category === src.key).reduce((s, t) => s + Number(t.amount || 0), 0);
      const monthSum = monthTxs.filter(t => t.type === 'income' && t.category === src.key).reduce((s, t) => s + Number(t.amount || 0), 0);
      const share = monthIncome > 0 ? Math.round((monthSum / monthIncome) * 100) : 0;
      return `
        <div class="subcard stack-sm">
          <div class="row-between">
            <span class="badge ${src.tint}">${escapeHtml(src.label)}</span>
            <button type="button" data-quick-source="${escapeHtml(src.key)}" class="link-btn no-print">+ درج کریں</button>
          </div>
          <div class="title-lg num">${formatMoney(todaySum)}</div>
          <div class="stack-xs">
            <div class="row-between text-xs text-muted">
              <span>اس مہینے کل</span>
              <span class="num font-bold">${formatMoney(monthSum)}</span>
            </div>
            <div class="progress-track sm">
              <div class="progress-fill" style="width:${share}%;background:${src.colorVar};"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const dueItems = getActiveDueLoansForMonth(monthStr);
    const remCard = document.getElementById('daily-loan-reminder-card');
    if (dueItems.length > 0) {
      remCard.classList.remove('hidden');
      document.getElementById('daily-loan-reminder-list').innerHTML = dueItems.map(({ loan, expected, paidThisMonth }) => {
        const isPayable = loan.direction === 'payable';
        const left = Math.max(0, expected - paidThisMonth);
        return `
          <div class="subcard row-between">
            <div style="min-width:0;">
              <div class="row-wrap" style="gap:6px;">
                <span class="text-sm font-bold truncate">${escapeHtml(loan.person)}</span>
                <span class="badge ${isPayable ? 'tint-error' : 'tint-success'}">${isPayable ? 'دینی ہے' : 'لینی ہے'}</span>
              </div>
              <div class="text-xs text-muted">تاریخ: ہر ماہ <span class="num">${loan.dueDay || '—'}</span> • باقی قسط: <span class="num font-bold">${formatMoney(left)}</span></div>
            </div>
            <button type="button" data-pay-loan="${loan.id}" class="btn btn-sm no-print ${isPayable ? 'btn-expense' : 'btn-income'}">${isPayable ? 'ادا کریں' : 'وصول کریں'}</button>
          </div>
        `;
      }).join('');
    } else {
      remCard.classList.add('hidden');
    }

    const filterType = document.getElementById('daily-filter-type').value;
    const filtered = filterType === 'all' ? dayTxs : dayTxs.filter(t => t.type === filterType);
    const listEl = document.getElementById('daily-transactions-list');
    listEl.innerHTML = filtered.length === 0
      ? `<div class="empty-box">اس تاریخ پر ابھی کوئی اندراج نہیں ہے۔ اوپر سے <strong>«آمدن درج کریں»</strong> یا <strong>«خرچ درج کریں»</strong> دبائیں۔</div>`
      : filtered.map(renderDailyTxRow).join('');
  }

  function populateLedgerCategories() {
    const sel = document.getElementById('ledger-category-filter');
    const current = sel.value || 'all';
    const cats = new Set([
      ...INCOME_SOURCES.map(s => s.key),
      ...EXPENSE_CATEGORIES,
      ...state.transactions.map(t => t.category)
    ]);
    sel.innerHTML = `<option value="all">تمام ذرائع / مدات</option>` +
      Array.from(cats).map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (Array.from(cats).includes(current) || current === 'all') sel.value = current;
  }

  function renderLedger() {
    populateLedgerCategories();
    const search = document.getElementById('ledger-search').value.trim().toLowerCase();
    const typeFilter = document.getElementById('ledger-type-filter').value;
    const catFilter = document.getElementById('ledger-category-filter').value;
    const monthFilter = document.getElementById('ledger-month-filter').value;

    const items = state.transactions
      .filter(t => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (catFilter !== 'all' && t.category !== catFilter) return false;
        if (monthFilter && !(t.date || '').startsWith(monthFilter)) return false;
        if (search) {
          const hay = `${t.category} ${t.party || ''} ${t.note || ''} ${t.method || ''} ${t.amount} ${t.date}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));

    const incSum = items.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const expSum = items.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const net = incSum - expSum;

    document.getElementById('ledger-summary-pill').textContent = `${items.length} اندراجات ملے`;
    document.getElementById('ledger-sum-income').textContent = formatMoney(incSum);
    document.getElementById('ledger-sum-expense').textContent = formatMoney(expSum);
    const netEl = document.getElementById('ledger-sum-net');
    netEl.textContent = formatMoney(net);
    netEl.className = `num ${net >= 0 ? 'text-success' : 'text-error'}`;

    const tbody = document.getElementById('ledger-table-body');
    const empty = document.getElementById('ledger-empty-state');
    if (items.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    tbody.innerHTML = items.map(t => {
      const isInc = t.type === 'income';
      return `
        <tr>
          <td class="whitespace-nowrap text-xs text-muted"><span class="num">${escapeHtml(t.date)}</span></td>
          <td class="whitespace-nowrap"><span class="badge ${isInc ? getSourceMeta(t.category).tint : 'tint-error'}">${escapeHtml(t.category)}</span></td>
          <td>
            <div class="font-bold text-sm">${escapeHtml(t.party || '—')}</div>
            ${t.note ? `<div class="text-xs text-muted">${escapeHtml(t.note)}</div>` : ''}
          </td>
          <td class="whitespace-nowrap text-xs text-muted">${escapeHtml(t.method || 'نقد')}</td>
          <td class="left whitespace-nowrap font-bold ${isInc ? 'text-success' : 'text-error'}"><span class="num">${isInc ? '+' : '-'}${formatMoney(t.amount)}</span></td>
          <td class="center whitespace-nowrap no-print">
            <button type="button" data-edit-tx="${t.id}" class="btn btn-soft btn-xs">ترمیم</button>
            <button type="button" data-del-tx="${t.id}" class="btn btn-xs tint-error">حذف</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderLoans() {
    const curMonth = getCurrentMonthStr();
    const payableLoans = state.loans.filter(l => l.direction === 'payable');
    const receivableLoans = state.loans.filter(l => l.direction === 'receivable');

    const payableRem = payableLoans.reduce((s, l) => s + getLoanRemaining(l), 0);
    const receivableRem = receivableLoans.reduce((s, l) => s + getLoanRemaining(l), 0);
    const payableMonthly = payableLoans.filter(l => getLoanRemaining(l) > 0)
      .reduce((s, l) => s + Math.min(Number(l.monthlyInstallment) || 0, getLoanRemaining(l)), 0);
    const receivableMonthly = receivableLoans.filter(l => getLoanRemaining(l) > 0)
      .reduce((s, l) => s + Math.min(Number(l.monthlyInstallment) || 0, getLoanRemaining(l)), 0);

    const dueThisMonth = getActiveDueLoansForMonth(curMonth).length;

    document.getElementById('loans-kpi-payable').textContent = formatMoney(payableRem);
    document.getElementById('loans-kpi-payable-monthly').innerHTML = `ماہانہ قسط: <span class="num font-bold">${formatMoney(payableMonthly)}</span>`;
    document.getElementById('loans-kpi-receivable').textContent = formatMoney(receivableRem);
    document.getElementById('loans-kpi-receivable-monthly').innerHTML = `ماہانہ وصولی: <span class="num font-bold">${formatMoney(receivableMonthly)}</span>`;
    document.getElementById('loans-kpi-due-count').textContent = `${dueThisMonth} قرض`;
    document.getElementById('loans-kpi-due-hint').textContent = dueThisMonth > 0 ? 'اس مہینے قسط باقی ہے' : 'اس مہینے تمام قسطیں مکمل ہیں';

    document.querySelectorAll('.loan-filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.loanFilter === loanFilter);
    });

    const filtered = state.loans
      .filter(l => loanFilter === 'all' || l.direction === loanFilter)
      .sort((a, b) => {
        const ra = getLoanRemaining(a) > 0 ? 0 : 1;
        const rb = getLoanRemaining(b) > 0 ? 0 : 1;
        if (ra !== rb) return ra - rb;
        return (Number(a.dueDay) || 31) - (Number(b.dueDay) || 31);
      });

    const container = document.getElementById('loans-list-container');
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-box" style="grid-column:1/-1;">اس فہرست میں ابھی کوئی قرض درج نہیں ہے۔ نیا قرض شامل کرنے کے لیے <strong>«نیا قرض درج کریں»</strong> بٹن دبائیں۔</div>`;
      return;
    }

    container.innerHTML = filtered.map(loan => {
      const isPayable = loan.direction === 'payable';
      const paid = getLoanPaidTotal(loan);
      const remaining = getLoanRemaining(loan);
      const total = Number(loan.totalAmount) || 1;
      const pct = Math.min(100, Math.round((paid / total) * 100));
      const isDone = remaining <= 0;
      const monthly = Number(loan.monthlyInstallment) || 0;
      const paidThisMonth = getLoanPaidInMonth(loan, curMonth);
      const monthDone = !isDone && monthly > 0 && paidThisMonth >= Math.min(monthly, remaining);
      const expanded = expandedLoanIds.has(loan.id);
      const barColor = isPayable ? 'var(--error)' : 'var(--success)';
      const sortedPayments = [...(loan.payments || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

      return `
        <div class="card stack-sm" style="justify-content:space-between;">
          <div class="stack-sm">
            <div>
              <div class="row-wrap" style="gap:6px;">
                <h3 class="title-md">${escapeHtml(loan.person)}</h3>
                <span class="badge ${isPayable ? 'tint-error' : 'tint-success'}">${isPayable ? 'دینے والا (لیا)' : 'لینے والا (دیا)'}</span>
                ${isDone ? '<span class="badge tint-primary">مکمل ✓</span>' : ''}
                ${monthDone ? '<span class="badge tint-success">اس ماہ کی قسط ادا ✓</span>' : ''}
              </div>
              ${loan.note ? `<p class="text-xs text-muted" style="margin-top:4px;">${escapeHtml(loan.note)}</p>` : ''}
            </div>

            <div class="subcard grid-stat-3" style="padding:10px 6px;">
              <div>
                <div class="text-xs text-muted">کل رقم</div>
                <div class="text-sm font-bold num">${formatNum(loan.totalAmount)}</div>
              </div>
              <div class="stat-mid">
                <div class="text-xs text-muted">${isPayable ? 'ادا شدہ' : 'وصول شدہ'}</div>
                <div class="text-sm font-bold num ${isPayable ? '' : 'text-success'}">${formatNum(paid)}</div>
              </div>
              <div>
                <div class="text-xs text-muted">باقی رقم</div>
                <div class="text-sm font-bold num ${remaining > 0 ? (isPayable ? 'text-error' : 'text-success') : 'text-muted'}">${formatNum(remaining)}</div>
              </div>
            </div>

            <div class="stack-xs">
              <div class="row-between text-xs text-muted">
                <span>پیش رفت: <strong class="num">${pct}%</strong></span>
                <span>ماہانہ قسط: <strong class="num">${monthly > 0 ? formatMoney(monthly) : 'طے نہیں'}</strong> ${loan.dueDay ? `• ہر ماہ <strong class="num">${loan.dueDay}</strong> تاریخ` : ''}</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%;background:${barColor};"></div>
              </div>
            </div>
          </div>

          <div class="stack-sm divider-top">
            <div class="row-between">
              <div class="row-wrap" style="gap:6px;">
                ${!isDone ? `<button type="button" data-pay-loan="${loan.id}" class="btn btn-sm ${isPayable ? 'btn-expense' : 'btn-income'}">${isPayable ? 'قسط ادا کریں' : 'قسط وصول کریں'}</button>` : ''}
                <button type="button" data-toggle-loan="${loan.id}" class="btn btn-soft btn-xs">تاریخچہ (${sortedPayments.length}) ${expanded ? '▲' : '▼'}</button>
              </div>
              <div class="row" style="gap:5px;">
                <button type="button" data-edit-loan="${loan.id}" class="btn btn-soft btn-xs">ترمیم</button>
                <button type="button" data-del-loan="${loan.id}" class="btn btn-xs tint-error">حذف</button>
              </div>
            </div>

            ${expanded ? `
              <div class="stack-xs divider-dashed">
                ${sortedPayments.length === 0 ? `<div class="text-xs text-muted">ابھی کوئی قسط درج نہیں ہوئی۔</div>` :
                  sortedPayments.map(p => `
                    <div class="subcard row-between" style="padding:7px 10px;font-size:0.78rem;">
                      <div style="min-width:0;">
                        <span class="num font-bold">${escapeHtml(p.date)}</span>
                        <span class="text-muted"> • ${escapeHtml(p.method || 'نقد')}${p.note ? ' • ' + escapeHtml(p.note) : ''}</span>
                      </div>
                      <div class="row shrink-0" style="gap:8px;">
                        <span class="font-bold num">${formatMoney(p.amount)}</span>
                        <button type="button" data-del-lp="${loan.id}::${p.id}" class="link-btn text-error">حذف</button>
                      </div>
                    </div>
                  `).join('')
                }
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderMonthly() {
    document.getElementById('monthly-picker').value = selectedMonth;
    document.getElementById('monthly-label').textContent = formatUrduMonth(selectedMonth);

    const monthTxs = state.transactions.filter(t => (t.date || '').startsWith(selectedMonth));
    const incTxs = monthTxs.filter(t => t.type === 'income');
    const expTxs = monthTxs.filter(t => t.type === 'expense');

    const totalInc = incTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalExp = expTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const net = totalInc - totalExp;
    const coreKeys = new Set(INCOME_SOURCES.filter(s => s.core).map(s => s.key));
    const coreInc = incTxs.filter(t => coreKeys.has(t.category)).reduce((s, t) => s + Number(t.amount || 0), 0);

    const [y, m] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const elapsedDays = selectedMonth === getCurrentMonthStr() ? Math.max(1, new Date().getDate()) : daysInMonth;
    const savingsRate = totalInc > 0 ? Math.round((net / totalInc) * 100) : 0;

    let loanPaid = 0, loanRec = 0;
    for (const l of state.loans) {
      const s = getLoanPaidInMonth(l, selectedMonth);
      if (l.direction === 'payable') loanPaid += s; else loanRec += s;
    }

    document.getElementById('monthly-kpi-income').textContent = formatMoney(totalInc);
    document.getElementById('monthly-kpi-pure-income').innerHTML = `3 بنیادی ذرائع سے: <span class="num font-bold">${formatMoney(coreInc)}</span>`;
    document.getElementById('monthly-kpi-expense').textContent = formatMoney(totalExp);
    document.getElementById('monthly-kpi-avg-expense').innerHTML = `یومیہ اوسط خرچ: <span class="num font-bold">${formatMoney(totalExp / elapsedDays)}</span>`;
    const netEl = document.getElementById('monthly-kpi-net');
    netEl.textContent = formatMoney(net);
    netEl.className = `kpi-val num ${net >= 0 ? 'text-success' : 'text-error'}`;
    document.getElementById('monthly-kpi-savings-rate').innerHTML = `بچت کی شرح: <span class="num font-bold">${savingsRate}%</span>`;
    document.getElementById('monthly-kpi-loan-paid').textContent = formatMoney(loanPaid);
    document.getElementById('monthly-kpi-loan-received').textContent = formatMoney(loanRec);

    const incMap = {};
    for (const t of incTxs) incMap[t.category] = (incMap[t.category] || 0) + Number(t.amount || 0);
    const incEntries = INCOME_SOURCES.map(s => ({ ...s, value: incMap[s.key] || 0 })).filter(s => s.core || s.value > 0);

    const radius = 56, circumference = 2 * Math.PI * radius;
    let offset = 0;
    const slices = incEntries.map(entry => {
      const dash = totalInc > 0 ? (entry.value / totalInc) * circumference : 0;
      const svg = entry.value > 0
        ? `<circle cx="74" cy="74" r="${radius}" fill="none" stroke="${entry.colorVar}" stroke-width="22" stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`
        : '';
      offset += dash;
      return svg;
    }).join('');

    document.getElementById('monthly-income-chart').innerHTML = `
      <div class="donut-box">
        <svg width="148" height="148" viewBox="0 0 148 148" style="transform:rotate(-90deg);">
          <circle cx="74" cy="74" r="${radius}" fill="none" stroke="var(--border)" stroke-width="22" opacity="0.45" />
          ${slices}
        </svg>
        <div class="donut-center">
          <span class="text-xs text-muted">کل آمدن</span>
          <span class="text-sm font-bold num">${formatNum(totalInc)}</span>
        </div>
      </div>
      <div class="flex-1 stack-sm" style="width:100%;">
        ${incEntries.map(e => {
          const pct = totalInc > 0 ? Math.round((e.value / totalInc) * 100) : 0;
          return `
            <div class="stack-xs">
              <div class="row-between text-xs">
                <span class="row font-bold" style="gap:6px;"><span class="dot" style="background:${e.colorVar};"></span>${escapeHtml(e.label)}</span>
                <span class="num font-bold">${formatMoney(e.value)} <span class="text-muted">(${pct}%)</span></span>
              </div>
              <div class="progress-track sm"><div class="progress-fill" style="width:${pct}%;background:${e.colorVar};"></div></div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const expMap = {};
    for (const t of expTxs) expMap[t.category] = (expMap[t.category] || 0) + Number(t.amount || 0);
    const expEntries = Object.entries(expMap).sort((a, b) => b[1] - a[1]);
    const expEl = document.getElementById('monthly-expense-chart');
    expEl.innerHTML = expEntries.length === 0
      ? `<div class="empty-box">اس مہینے کوئی خرچ درج نہیں ہے۔</div>`
      : expEntries.map(([cat, val]) => {
          const pct = totalExp > 0 ? Math.round((val / totalExp) * 100) : 0;
          return `
            <div class="stack-xs">
              <div class="row-between text-xs">
                <span class="font-bold">${escapeHtml(cat)}</span>
                <span class="num font-bold text-error">${formatMoney(val)} <span class="text-muted">(${pct}%)</span></span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:var(--error);"></div></div>
            </div>
          `;
        }).join('');

    const weeks = [
      { label: 'ہفتہ 1 (1-7)', from: 1, to: 7, inc: 0, exp: 0 },
      { label: 'ہفتہ 2 (8-14)', from: 8, to: 14, inc: 0, exp: 0 },
      { label: 'ہفتہ 3 (15-21)', from: 15, to: 21, inc: 0, exp: 0 },
      { label: 'ہفتہ 4 (22-28)', from: 22, to: 28, inc: 0, exp: 0 },
      { label: 'آخری دن (29+)', from: 29, to: 31, inc: 0, exp: 0 }
    ];
    for (const t of monthTxs) {
      const day = Number((t.date || '').split('-')[2]) || 1;
      const bucket = weeks.find(w => day >= w.from && day <= w.to) || weeks[4];
      if (t.type === 'income') bucket.inc += Number(t.amount || 0);
      else bucket.exp += Number(t.amount || 0);
    }
    const maxVal = Math.max(1000, ...weeks.map(w => Math.max(w.inc, w.exp)));
    const svgW = 640, svgH = 215, padBottom = 38, padTop = 28, chartH = svgH - padBottom - padTop;
    const groupW = svgW / weeks.length;

    const bars = weeks.map((w, idx) => {
      const cx = idx * groupW + groupW / 2;
      const incH = (w.inc / maxVal) * chartH;
      const expH = (w.exp / maxVal) * chartH;
      const incY = padTop + (chartH - incH);
      const expY = padTop + (chartH - expH);
      return `
        <g>
          <rect x="${cx - 25}" y="${incY}" width="22" height="${Math.max(2, incH)}" rx="4" fill="var(--success)" />
          <rect x="${cx + 3}" y="${expY}" width="22" height="${Math.max(2, expH)}" rx="4" fill="var(--error)" />
          ${w.inc > 0 ? `<text x="${cx - 14}" y="${incY - 6}" text-anchor="middle" fill="var(--success)" font-size="12" font-weight="700">${formatNum(w.inc)}</text>` : ''}
          ${w.exp > 0 ? `<text x="${cx + 14}" y="${expY - 6}" text-anchor="middle" fill="var(--error)" font-size="12" font-weight="700">${formatNum(w.exp)}</text>` : ''}
          <text x="${cx}" y="${svgH - 12}" text-anchor="middle" fill="var(--muted-foreground)" font-size="12">${w.label}</text>
        </g>
      `;
    }).join('');

    document.getElementById('monthly-weekly-chart').innerHTML = `
      <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;min-width:480px;height:auto;" role="img" aria-label="ہفتہ وار آمدن اور خرچ چارٹ">
        <line x1="8" y1="${padTop + chartH}" x2="${svgW - 8}" y2="${padTop + chartH}" stroke="var(--border)" stroke-width="1" />
        <line x1="8" y1="${padTop + chartH / 2}" x2="${svgW - 8}" y2="${padTop + chartH / 2}" stroke="var(--border)" stroke-width="1" stroke-dasharray="4 4" opacity="0.6" />
        ${bars}
      </svg>
    `;
  }

  function renderSettings() {
    document.getElementById('setting-owner-name').value = state.settings.ownerName || '';
    document.getElementById('setting-currency').value = state.settings.currency || 'روپے';
    document.getElementById('storage-stats').textContent =
      `اس وقت محفوظ ڈیٹا: ${state.transactions.length} یومیہ اندراجات اور ${state.loans.length} قرض کھاتے۔`;
  }

  function render() {
    renderHeader();
    ['daily', 'ledger', 'loans', 'monthly', 'settings'].forEach(tab => {
      document.getElementById(`view-${tab}`).classList.toggle('hidden', tab !== activeTab);
    });
    document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });
    if (activeTab === 'daily') renderDaily();
    if (activeTab === 'ledger') renderLedger();
    if (activeTab === 'loans') renderLoans();
    if (activeTab === 'monthly') renderMonthly();
    if (activeTab === 'settings') renderSettings();
  }

  function switchTab(tab) { activeTab = tab; render(); }

  // ---------- Modals ----------
  function renderTxCategoryPills(selectedCat) {
    const list = currentTxType === 'income' ? INCOME_SOURCES.map(s => s.key) : EXPENSE_CATEGORIES;
    document.getElementById('tx-cat-label').textContent = currentTxType === 'income' ? 'آمدن کا ذریعہ منتخب کریں' : 'خرچ کی مد منتخب کریں';
    const chosen = list.includes(selectedCat) ? selectedCat : list[0];
    document.getElementById('tx-category').value = chosen;
    document.getElementById('tx-cat-pills').innerHTML = list.map(cat =>
      `<button type="button" data-pick-cat="${escapeHtml(cat)}" class="cat-pill ${cat === chosen ? 'selected' : ''}">${escapeHtml(cat)}</button>`
    ).join('');

    const incBtn = document.getElementById('tx-type-income');
    const expBtn = document.getElementById('tx-type-expense');
    if (currentTxType === 'income') {
      incBtn.className = 'btn tint-success';
      expBtn.className = 'btn btn-soft';
      document.getElementById('btn-save-tx').className = 'btn btn-income';
    } else {
      expBtn.className = 'btn tint-error';
      incBtn.className = 'btn btn-soft';
      document.getElementById('btn-save-tx').className = 'btn btn-expense';
    }
  }

  function openTxModal(type = 'income', preCat = null, editTx = null) {
    currentTxType = editTx ? editTx.type : type;
    document.getElementById('modal-tx-title').textContent = editTx ? 'اندراج میں ترمیم' : (currentTxType === 'income' ? 'نئی آمدن درج کریں' : 'نیا خرچ درج کریں');
    document.getElementById('tx-id').value = editTx ? editTx.id : '';
    document.getElementById('tx-amount').value = editTx ? editTx.amount : '';
    document.getElementById('tx-date').value = editTx ? editTx.date : selectedDate;
    document.getElementById('tx-method').value = editTx ? (editTx.method || 'نقد') : 'نقد';
    document.getElementById('tx-party').value = editTx ? (editTx.party || '') : '';
    document.getElementById('tx-note').value = editTx ? (editTx.note || '') : '';
    renderTxCategoryPills(editTx ? editTx.category : preCat);
    openModal('modal-tx');
    setTimeout(() => document.getElementById('tx-amount').focus(), 60);
  }

  function updateLoanDirButtons() {
    document.getElementById('loan-dir-payable').className = currentLoanDir === 'payable' ? 'btn tint-error' : 'btn btn-soft';
    document.getElementById('loan-dir-receivable').className = currentLoanDir === 'receivable' ? 'btn tint-success' : 'btn btn-soft';
  }

  function openLoanModal(editLoan = null) {
    currentLoanDir = editLoan ? editLoan.direction : 'payable';
    document.getElementById('modal-loan-title').textContent = editLoan ? 'قرض کھاتے میں ترمیم' : 'نیا قرض درج کریں';
    document.getElementById('loan-id').value = editLoan ? editLoan.id : '';
    document.getElementById('loan-person').value = editLoan ? editLoan.person : '';
    document.getElementById('loan-total').value = editLoan ? editLoan.totalAmount : '';
    document.getElementById('loan-monthly').value = editLoan ? (editLoan.monthlyInstallment || '') : '';
    document.getElementById('loan-due-day').value = editLoan ? (editLoan.dueDay || '') : '';
    document.getElementById('loan-start-date').value = editLoan ? editLoan.startDate : getTodayStr();
    document.getElementById('loan-note').value = editLoan ? (editLoan.note || '') : '';
    updateLoanDirButtons();
    openModal('modal-loan');
    setTimeout(() => document.getElementById('loan-person').focus(), 60);
  }

  function openLoanPayModal(loanId) {
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) return;
    const remaining = getLoanRemaining(loan);
    const isPayable = loan.direction === 'payable';
    document.getElementById('modal-loan-pay-title').textContent = isPayable ? 'قرض کی قسط ادا کریں' : 'قرض کی قسط وصول کریں';
    document.getElementById('lp-loan-id').value = loan.id;
    document.getElementById('lp-loan-info').innerHTML = `
      <div class="font-bold">${escapeHtml(loan.person)}</div>
      <div class="text-xs text-muted">باقی رقم: <strong class="num">${formatMoney(remaining)}</strong>${loan.monthlyInstallment ? ` • مقررہ ماہانہ قسط: <strong class="num">${formatMoney(loan.monthlyInstallment)}</strong>` : ''}</div>
    `;
    document.getElementById('lp-amount').value = Math.min(remaining, Number(loan.monthlyInstallment) || remaining);
    document.getElementById('lp-amount').max = remaining;
    document.getElementById('lp-date').value = selectedDate || getTodayStr();
    document.getElementById('lp-method').value = 'نقد';
    document.getElementById('lp-note').value = `${URDU_MONTHS[(Number((selectedDate || getTodayStr()).split('-')[1]) || 1) - 1]} کی قسط`;
    document.getElementById('lp-sync-ledger').checked = true;
    document.getElementById('lp-sync-label').textContent = isPayable
      ? 'اسے یومیہ روزنامچے میں «قرض کی ادائیگی» (خرچ) کے طور پر بھی شامل کریں'
      : 'اسے یومیہ روزنامچے میں «قرض وصولی» (آمدن) کے طور پر بھی شامل کریں';
    openModal('modal-loan-pay');
  }

  // ---------- Reports & Exports ----------
  function buildDailyReportText(dateStr) {
    const dayTxs = state.transactions.filter(t => t.date === dateStr);
    const inc = dayTxs.filter(t => t.type === 'income');
    const exp = dayTxs.filter(t => t.type === 'expense');
    const totInc = inc.reduce((s, t) => s + Number(t.amount || 0), 0);
    const totExp = exp.reduce((s, t) => s + Number(t.amount || 0), 0);
    const owner = (state.settings.ownerName || '').trim();
    const lines = [
      `📒 یومیہ حساب کتاب رپورٹ${owner ? ' — ' + owner : ''}`,
      `📅 تاریخ: ${formatUrduDate(dateStr)}`,
      `——————————————`,
      `✅ کل آمدن: ${formatMoney(totInc)}`
    ];
    for (const src of INCOME_SOURCES) {
      const sum = inc.filter(t => t.category === src.key).reduce((s, t) => s + Number(t.amount || 0), 0);
      if (src.core || sum > 0) lines.push(`   • ${src.label}: ${formatMoney(sum)}`);
    }
    lines.push(`❌ کل خرچ: ${formatMoney(totExp)}`);
    for (const t of exp) lines.push(`   • ${t.category}${t.party ? ' (' + t.party + ')' : ''}: ${formatMoney(t.amount)}`);
    lines.push(`——————————————`, `💰 آج کی بچت / میزان: ${formatMoney(totInc - totExp)}`);
    return lines.join('\n');
  }

  function buildMonthlyReportText(monthStr) {
    const mTxs = state.transactions.filter(t => (t.date || '').startsWith(monthStr));
    const inc = mTxs.filter(t => t.type === 'income');
    const exp = mTxs.filter(t => t.type === 'expense');
    const totInc = inc.reduce((s, t) => s + Number(t.amount || 0), 0);
    const totExp = exp.reduce((s, t) => s + Number(t.amount || 0), 0);
    const payableRem = state.loans.filter(l => l.direction === 'payable').reduce((s, l) => s + getLoanRemaining(l), 0);
    const receivableRem = state.loans.filter(l => l.direction === 'receivable').reduce((s, l) => s + getLoanRemaining(l), 0);
    const lines = [
      `📊 ماہانہ حساب کتاب خلاصہ`,
      `🗓 مہینہ: ${formatUrduMonth(monthStr)}`,
      `——————————————`,
      `✅ ماہانہ کل آمدن: ${formatMoney(totInc)}`
    ];
    for (const src of INCOME_SOURCES) {
      const sum = inc.filter(t => t.category === src.key).reduce((s, t) => s + Number(t.amount || 0), 0);
      if (src.core || sum > 0) lines.push(`   • ${src.label}: ${formatMoney(sum)}`);
    }
    lines.push(`❌ ماہانہ کل خرچ: ${formatMoney(totExp)}`, `💰 ماہانہ خالص بچت: ${formatMoney(totInc - totExp)}`, `——————————————`, `📌 قرض دینا باقی: ${formatMoney(payableRem)}`, `📌 قرض لینا باقی: ${formatMoney(receivableRem)}`);
    return lines.join('\n');
  }

  function deleteTransaction(txId) {
    const tx = state.transactions.find(t => t.id === txId);
    if (!tx) return;
    if (tx.loanId && tx.loanPaymentId) {
      const loan = state.loans.find(l => l.id === tx.loanId);
      if (loan) loan.payments = (loan.payments || []).filter(p => p.id !== tx.loanPaymentId);
    }
    state.transactions = state.transactions.filter(t => t.id !== txId);
    saveState(); render(); showToast('اندراج حذف کر دیا گیا۔');
  }

  function deleteLoan(loanId) {
    state.transactions.forEach(t => { if (t.loanId === loanId) { t.loanId = null; t.loanPaymentId = null; } });
    state.loans = state.loans.filter(l => l.id !== loanId);
    saveState(); render(); showToast('قرض کھاتہ حذف کر دیا گیا۔');
  }

  function deleteLoanPayment(loanId, paymentId) {
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) return;
    const pay = (loan.payments || []).find(p => p.id === paymentId);
    if (!pay) return;
    if (pay.linkedTxId) state.transactions = state.transactions.filter(t => t.id !== pay.linkedTxId);
    loan.payments = (loan.payments || []).filter(p => p.id !== paymentId);
    saveState(); render(); showToast('قسط حذف کر دی گئی۔');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCSV() {
    const header = ['تاریخ', 'قسم', 'ذریعہ / مد', 'رقم', 'طریقہ', 'نام', 'تفصیل'];
    const rows = state.transactions.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .map(t => [t.date, t.type === 'income' ? 'آمدن' : 'خرچ', t.category, t.amount, t.method || 'نقد', t.party || '', t.note || '']
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    downloadFile(`hisaab_kitaab_${getTodayStr()}.csv`, '\uFEFF' + [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8;');
    showToast('ایکسل (CSV) فائل ڈاؤن لوڈ ہو گئی۔');
  }

  // ---------- Events ----------
  document.getElementById('btn-quick-income').addEventListener('click', () => openTxModal('income'));
  document.getElementById('btn-quick-expense').addEventListener('click', () => openTxModal('expense'));
  document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

  document.addEventListener('click', (e) => {
    const gotoBtn = e.target.closest('[data-goto-tab]');
    if (gotoBtn) return switchTab(gotoBtn.dataset.gotoTab);
    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) return closeModal(closeBtn.dataset.closeModal);
    const quickSrc = e.target.closest('[data-quick-source]');
    if (quickSrc) return openTxModal('income', quickSrc.dataset.quickSource);
    const catPill = e.target.closest('[data-pick-cat]');
    if (catPill) {
      document.getElementById('tx-category').value = catPill.dataset.pickCat;
      document.querySelectorAll('#tx-cat-pills .cat-pill').forEach(p => p.classList.toggle('selected', p.dataset.pickCat === catPill.dataset.pickCat));
      return;
    }
    const editTxBtn = e.target.closest('[data-edit-tx]');
    if (editTxBtn) {
      const tx = state.transactions.find(t => t.id === editTxBtn.dataset.editTx);
      if (tx) openTxModal(tx.type, tx.category, tx);
      return;
    }
    const delTxBtn = e.target.closest('[data-del-tx]');
    if (delTxBtn) {
      const id = delTxBtn.dataset.delTx;
      askConfirm('اندراج حذف کریں؟', 'کیا آپ واقعی اس اندراج کو حذف کرنا چاہتے ہیں؟', () => deleteTransaction(id), 'حذف کریں');
      return;
    }
    const payLoanBtn = e.target.closest('[data-pay-loan]');
    if (payLoanBtn) return openLoanPayModal(payLoanBtn.dataset.payLoan);
    const toggleLoanBtn = e.target.closest('[data-toggle-loan]');
    if (toggleLoanBtn) {
      const id = toggleLoanBtn.dataset.toggleLoan;
      if (expandedLoanIds.has(id)) expandedLoanIds.delete(id); else expandedLoanIds.add(id);
      return renderLoans();
    }
    const editLoanBtn = e.target.closest('[data-edit-loan]');
    if (editLoanBtn) {
      const loan = state.loans.find(l => l.id === editLoanBtn.dataset.editLoan);
      if (loan) openLoanModal(loan);
      return;
    }
    const delLoanBtn = e.target.closest('[data-del-loan]');
    if (delLoanBtn) {
      const id = delLoanBtn.dataset.delLoan;
      askConfirm('قرض کھاتہ حذف کریں؟', 'کیا آپ واقعی یہ پورا قرض کھاتہ حذف کرنا چاہتے ہیں؟', () => deleteLoan(id), 'حذف کریں');
      return;
    }
    const delLpBtn = e.target.closest('[data-del-lp]');
    if (delLpBtn) {
      const [loanId, payId] = delLpBtn.dataset.delLp.split('::');
      askConfirm('قسط حذف کریں؟', 'کیا آپ واقعی یہ قسط حذف کرنا چاہتے ہیں؟', () => deleteLoanPayment(loanId, payId), 'حذف کریں');
    }
  });

  document.getElementById('btn-clear-sample').addEventListener('click', () => {
    askConfirm('نمونہ ڈیٹا صاف کریں؟', 'تمام نمونہ اندراجات اور قرض صاف کر کے بالکل نیا حساب شروع کیا جائے گا۔', () => {
      state.transactions = []; state.loans = []; state.isSampleData = false;
      saveState(); render(); showToast('نمونہ ڈیٹا صاف ہو گیا — اب اپنا حقیقی حساب درج کریں!');
    }, 'صاف کریں');
  });
  document.getElementById('btn-hide-sample-banner').addEventListener('click', () => {
    state.hideSampleBanner = true; saveState(); renderHeader();
  });
  document.getElementById('confirm-cancel').addEventListener('click', () => { confirmCallback = null; closeModal('modal-confirm'); });
  document.getElementById('confirm-ok').addEventListener('click', () => {
    const cb = confirmCallback; confirmCallback = null; closeModal('modal-confirm'); if (cb) cb();
  });

  document.getElementById('daily-date-input').addEventListener('change', (e) => { if (e.target.value) { selectedDate = e.target.value; renderDaily(); } });
  document.getElementById('btn-prev-day').addEventListener('click', () => { selectedDate = shiftDate(selectedDate, -1); renderDaily(); });
  document.getElementById('btn-next-day').addEventListener('click', () => { selectedDate = shiftDate(selectedDate, 1); renderDaily(); });
  document.getElementById('btn-today').addEventListener('click', () => { selectedDate = getTodayStr(); renderDaily(); });
  document.getElementById('daily-filter-type').addEventListener('change', renderDaily);
  document.getElementById('btn-copy-daily').addEventListener('click', () => copyText(buildDailyReportText(selectedDate), 'یومیہ رپورٹ کاپی ہو گئی!'));
  document.getElementById('btn-print-daily').addEventListener('click', () => window.print());

  ['ledger-search', 'ledger-type-filter', 'ledger-category-filter', 'ledger-month-filter'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderLedger);
    document.getElementById(id).addEventListener('change', renderLedger);
  });
  document.getElementById('btn-reset-ledger-filters').addEventListener('click', () => {
    document.getElementById('ledger-search').value = '';
    document.getElementById('ledger-type-filter').value = 'all';
    document.getElementById('ledger-category-filter').value = 'all';
    document.getElementById('ledger-month-filter').value = '';
    renderLedger();
  });

  document.querySelectorAll('.loan-filter-btn').forEach(btn => btn.addEventListener('click', () => { loanFilter = btn.dataset.loanFilter; renderLoans(); }));
  document.getElementById('btn-add-loan').addEventListener('click', () => openLoanModal());

  document.getElementById('monthly-picker').addEventListener('change', (e) => { if (e.target.value) { selectedMonth = e.target.value; renderMonthly(); } });
  document.getElementById('btn-prev-month').addEventListener('click', () => { selectedMonth = shiftMonth(selectedMonth, -1); renderMonthly(); });
  document.getElementById('btn-next-month').addEventListener('click', () => { selectedMonth = shiftMonth(selectedMonth, 1); renderMonthly(); });
  document.getElementById('btn-copy-monthly').addEventListener('click', () => copyText(buildMonthlyReportText(selectedMonth), 'ماہانہ خلاصہ کاپی ہو گیا!'));
  document.getElementById('btn-print-monthly').addEventListener('click', () => window.print());

  document.getElementById('tx-type-income').addEventListener('click', () => { currentTxType = 'income'; renderTxCategoryPills(); });
  document.getElementById('tx-type-expense').addEventListener('click', () => { currentTxType = 'expense'; renderTxCategoryPills(); });
  document.getElementById('form-tx').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('tx-id').value;
    const amount = Number(document.getElementById('tx-amount').value);
    const date = document.getElementById('tx-date').value;
    const category = document.getElementById('tx-category').value;
    const method = document.getElementById('tx-method').value;
    const party = document.getElementById('tx-party').value.trim();
    const note = document.getElementById('tx-note').value.trim();
    if (!amount || amount <= 0 || !date || !category) return showToast('براہ کرم درست رقم اور تاریخ درج کریں۔');

    if (id) {
      const ex = state.transactions.find(t => t.id === id);
      if (ex) {
        Object.assign(ex, { type: currentTxType, amount, date, category, method, party, note });
        if (ex.loanId && ex.loanPaymentId) {
          const ln = state.loans.find(l => l.id === ex.loanId);
          const lp = ln && (ln.payments || []).find(p => p.id === ex.loanPaymentId);
          if (lp) Object.assign(lp, { amount, date, method, note });
        }
      }
      showToast('اندراج اپڈیٹ ہو گیا۔');
    } else {
      state.transactions.push({ id: uid('tx'), type: currentTxType, category, amount, date, method, party, note, loanId: null, loanPaymentId: null, createdAt: new Date().toISOString() });
      selectedDate = date;
      showToast(currentTxType === 'income' ? 'آمدن درج ہو گئی!' : 'خرچ درج ہو گیا!');
    }
    saveState(); closeModal('modal-tx'); render();
  });

  document.getElementById('loan-dir-payable').addEventListener('click', () => { currentLoanDir = 'payable'; updateLoanDirButtons(); });
  document.getElementById('loan-dir-receivable').addEventListener('click', () => { currentLoanDir = 'receivable'; updateLoanDirButtons(); });
  document.getElementById('form-loan').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('loan-id').value;
    const person = document.getElementById('loan-person').value.trim();
    const totalAmount = Number(document.getElementById('loan-total').value);
    const monthlyInstallment = Number(document.getElementById('loan-monthly').value) || 0;
    const dueDayRaw = document.getElementById('loan-due-day').value;
    const dueDay = dueDayRaw ? Math.min(31, Math.max(1, Number(dueDayRaw))) : null;
    const startDate = document.getElementById('loan-start-date').value;
    const note = document.getElementById('loan-note').value.trim();
    if (!person || !totalAmount || totalAmount <= 0 || !startDate) return showToast('براہ کرم نام اور درست کل رقم درج کریں۔');

    if (id) {
      const ln = state.loans.find(l => l.id === id);
      if (ln) Object.assign(ln, { direction: currentLoanDir, person, totalAmount, monthlyInstallment, dueDay, startDate, note });
      showToast('قرض کھاتہ اپڈیٹ ہو گیا۔');
    } else {
      state.loans.push({ id: uid('ln'), direction: currentLoanDir, person, totalAmount, monthlyInstallment, dueDay, startDate, note, payments: [], createdAt: new Date().toISOString() });
      showToast('نیا قرض درج ہو گیا!');
    }
    saveState(); closeModal('modal-loan'); render();
  });

  document.getElementById('form-loan-pay').addEventListener('submit', (e) => {
    e.preventDefault();
    const loan = state.loans.find(l => l.id === document.getElementById('lp-loan-id').value);
    if (!loan) return;
    const amount = Number(document.getElementById('lp-amount').value);
    const date = document.getElementById('lp-date').value;
    const method = document.getElementById('lp-method').value;
    const note = document.getElementById('lp-note').value.trim();
    const sync = document.getElementById('lp-sync-ledger').checked;
    if (!amount || amount <= 0 || !date) return showToast('براہ کرم درست رقم درج کریں۔');

    const payId = uid('lp');
    let linkedTxId = null;
    if (sync) {
      linkedTxId = uid('tx');
      const isPayable = loan.direction === 'payable';
      state.transactions.push({
        id: linkedTxId, type: isPayable ? 'expense' : 'income',
        category: isPayable ? 'قرض کی ادائیگی' : 'قرض وصولی',
        amount, date, method, party: loan.person,
        note: note || (isPayable ? 'قرض کی قسط ادا کی' : 'قرض کی قسط وصول کی'),
        loanId: loan.id, loanPaymentId: payId, createdAt: new Date().toISOString()
      });
    }
    loan.payments = loan.payments || [];
    loan.payments.push({ id: payId, amount, date, method, note, linkedTxId });
    saveState(); closeModal('modal-loan-pay'); render();
    showToast(loan.direction === 'payable' ? 'قرض کی ادائیگی محفوظ ہو گئی!' : 'قرض کی وصولی محفوظ ہو گئی!');
  });

  document.getElementById('btn-save-settings').addEventListener('click', () => {
    state.settings.ownerName = document.getElementById('setting-owner-name').value.trim();
    state.settings.currency = document.getElementById('setting-currency').value;
    saveState(); render(); showToast('سیٹنگز محفوظ ہو گئیں۔');
  });
  document.getElementById('btn-export-json').addEventListener('click', () => {
    downloadFile(`hisaab_kitaab_backup_${getTodayStr()}.json`, JSON.stringify(state, null, 2), 'application/json');
    showToast('بیک اپ فائل ڈاؤن لوڈ ہو گئی۔');
  });
  document.getElementById('input-import-json').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.transactions) || !Array.isArray(data.loans)) return showToast('غلط بیک اپ فائل ہے۔');
        askConfirm('بیک اپ بحال کریں؟', `اس فائل میں ${data.transactions.length} اندراجات اور ${data.loans.length} قرض ہیں۔ موجودہ ڈیٹا اس سے بدل جائے گا۔`, () => {
          state = { version: 1, isSampleData: false, hideSampleBanner: true, settings: data.settings || { ownerName: '', currency: 'روپے' }, transactions: data.transactions, loans: data.loans };
          saveState(); render(); showToast('بیک اپ کامیابی سے بحال ہو گیا!');
        }, 'بحال کریں');
      } catch (err) { showToast('فائل پڑھنے میں مسئلہ پیش آیا۔'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  });
  document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
  document.getElementById('btn-load-sample').addEventListener('click', () => {
    askConfirm('نمونہ ڈیٹا شامل کریں؟', 'موجودہ ڈیٹا کی جگہ نمونہ ڈیٹا لوڈ ہو جائے گا۔', () => {
      state = buildSampleData(); saveState(); render(); showToast('نمونہ ڈیٹا لوڈ ہو گیا۔');
    }, 'جی ہاں');
  });
  document.getElementById('btn-wipe-all').addEventListener('click', () => {
    askConfirm('تمام ڈیٹا صاف کریں؟', 'یہ عمل واپس نہیں ہو سکتا۔ کیا آپ تمام اندراجات اور قرض حذف کرنا چاہتے ہیں؟', () => {
      state.transactions = []; state.loans = []; state.isSampleData = false;
      saveState(); render(); showToast('تمام ڈیٹا صاف کر دیا گیا۔');
    }, 'سب صاف کریں');
  });

  ['modal-tx', 'modal-loan', 'modal-loan-pay', 'modal-confirm'].forEach(id => {
    document.getElementById(id).addEventListener('click', (e) => { if (e.target.id === id) closeModal(id); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') ['modal-tx', 'modal-loan', 'modal-loan-pay', 'modal-confirm'].forEach(closeModal);
  });

  // Boot
  initTheme();
  initPWA();
  render();
})();
