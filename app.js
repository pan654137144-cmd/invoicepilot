(() => {
  const PROFILE_KEY = 'invoicepilot_profile_v2';
  const HISTORY_KEY = 'invoicepilot_history_v2';

  // ==========================================
  // PRIVACY-FIRST ANONYMOUS TELEMETRY (ZERO COOKIE)
  // ==========================================
  const TELEMETRY_URL = 'https://m.freeinvoicepilot.com/collect';
  const SENT_EVENTS = new Set();
  const TRACK_TIMERS = {};

  function getSessionUtm() {
    const empty = { utm_source: '', utm_medium: '', utm_campaign: '' };
    try {
      const qs = new URLSearchParams(window.location.search || '');
      const s = (qs.get('utm_source') || '').trim().slice(0, 48);
      const m = (qs.get('utm_medium') || '').trim().slice(0, 48);
      const c = (qs.get('utm_campaign') || '').trim().slice(0, 64);
      if (s || m || c) {
        const obj = { utm_source: s, utm_medium: m, utm_campaign: c };
        sessionStorage.setItem('_pf_utm', JSON.stringify(obj));
        return obj;
      }
      const cached = sessionStorage.getItem('_pf_utm');
      if (cached) {
        const p = JSON.parse(cached);
        if (p && typeof p === 'object') {
          return {
            utm_source: p.utm_source || '',
            utm_medium: p.utm_medium || '',
            utm_campaign: p.utm_campaign || '',
          };
        }
      }
    } catch {}
    return empty;
  }

  function trackPilot(eventName, once = true) {
    if (once && SENT_EVENTS.has(eventName)) return;
    const host = (window.location && window.location.hostname) || '';
    const isProd = host === 'freeinvoicepilot.com' || host.endsWith('.freeinvoicepilot.com');
    const isDebug = (window.location && window.location.search || '').includes('debug_telemetry=1');
    if (!isProd && !isDebug) return;
    if (once) SENT_EVENTS.add(eventName);
    const utm = getSessionUtm();
    const payload = {
      site: 'invoicepilot',
      path: (window.location && window.location.pathname) || '/',
      event: eventName,
      utm_source: utm.utm_source,
      utm_medium: utm.utm_medium,
      utm_campaign: utm.utm_campaign,
      ref: document.referrer || '',
    };
    if (isDebug && !isProd) {
      window.__pilotTelemetryLog = window.__pilotTelemetryLog || [];
      window.__pilotTelemetryLog.push(payload);
      return;
    }
    try {
      const body = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(TELEMETRY_URL, new Blob([body], { type: 'text/plain' }));
      } else {
        fetch(TELEMETRY_URL, { method: 'POST', body, keepalive: true, mode: 'cors' }).catch(() => {});
      }
    } catch {}
  }

  function schedulePilotTrack(eventName, delayMs = 1600) {
    if (SENT_EVENTS.has(eventName)) return;
    clearTimeout(TRACK_TIMERS[eventName]);
    TRACK_TIMERS[eventName] = setTimeout(() => trackPilot(eventName, true), delayMs);
  }

  trackPilot('page_view', true);

  const activeNavLink = document.querySelector('.nav-links a.active');
  if (activeNavLink && typeof activeNavLink.scrollIntoView === 'function') {
    activeNavLink.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' });
  }

  // ==========================================
  // SILKY SCROLL-TRIGGERED REVEAL & ENTRANCE
  // ==========================================
  function initEditorialMotion() {
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') return;

    const groups = [
      // First-screen choreographed entrance (plays immediately on load)
      { selector: '.eh-left, .page-head', variant: 'reveal-soft', base: 0, step: 0, maxMod: 1, immediate: true },
      { selector: '.eh-right', variant: 'reveal-zoom', base: 140, step: 0, maxMod: 1, immediate: true },
      { selector: '.invoice-sheet', variant: '', base: 220, step: 0, maxMod: 1, immediate: true },
      { selector: '.action-sidebar', variant: '', base: 340, step: 0, maxMod: 1, immediate: true },
      { selector: '.calc-card', variant: '', base: 140, step: 150, maxMod: 2, immediate: true },
      // Scroll-triggered sections below the fold
      { selector: '.seo-section h2, .dir-sub', variant: 'reveal-soft', base: 0, step: 80, maxMod: 2 },
      { selector: '.dir-grid > .dir-card', variant: '', base: 0, step: 105, maxMod: 4 },
      { selector: '.editorial-manifesto', variant: 'reveal-zoom', base: 0, step: 0, maxMod: 1 },
      { selector: '.story-photo-wrap, .story-copy', variant: '', base: 60, step: 140, maxMod: 2 },
      { selector: '.faq-item', variant: 'reveal-soft', base: 0, step: 95, maxMod: 4 },
    ];

    const targets = [];
    const seen = new Set();

    groups.forEach(({ selector, variant, base = 0, step, maxMod, immediate = false }) => {
      document.querySelectorAll(selector).forEach((el, idx) => {
        if (seen.has(el)) return;
        seen.add(el);
        const delay = base + (idx % maxMod) * step;
        el.classList.add('reveal-ready');
        if (variant) el.classList.add(variant);
        el.style.setProperty('--reveal-delay', `${delay}ms`);
        el.dataset.revealDelay = String(delay);
        if (immediate) el.dataset.revealImmediate = '1';
        targets.push(el);
      });
    });

    if (!targets.length) return;

    function revealEl(el) {
      if (el.dataset.revealed === '1') return;
      el.dataset.revealed = '1';
      el.classList.add('is-revealed');
      const delay = parseInt(el.dataset.revealDelay || '0', 10);
      setTimeout(() => {
        el.classList.remove('reveal-ready', 'reveal-soft', 'reveal-zoom', 'is-revealed');
        el.style.removeProperty('--reveal-delay');
      }, delay + 960);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealEl(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px -40px 0px' }
    );

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        targets.forEach((el) => {
          if (el.dataset.revealImmediate === '1') revealEl(el);
          else observer.observe(el);
        });
      });
    });

    // Safety fallback on fast scroll
    let tick = null;
    window.addEventListener(
      'scroll',
      () => {
        if (tick) return;
        tick = setTimeout(() => {
          tick = null;
          const vh = window.innerHeight || 800;
          targets.forEach((el) => {
            if (el.dataset.revealed === '1') return;
            if (el.getBoundingClientRect().top < vh - 20) {
              revealEl(el);
              observer.unobserve(el);
            }
          });
        }, 120);
      },
      { passive: true }
    );
  }
  initEditorialMotion();

  const langDictEl = document.getElementById('lang-dict');
  const LANGS = langDictEl ? JSON.parse(langDictEl.textContent) : {};

  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch {
      return [];
    }
  }
  function saveHistory(arr) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(0, 40)));
    } catch {}
    syncHistoryBadge();
  }
  function syncHistoryBadge() {
    const el = document.getElementById('hist-count');
    if (el) el.textContent = String(loadHistory().length);
  }
  syncHistoryBadge();

  // ==========================================
  // VAT / GST & FREELANCE RATE CALCULATOR PAGE
  // ==========================================
  const vatAmountEl = document.getElementById('vat-amount');
  if (vatAmountEl) {
    const vatRateEl = document.getElementById('vat-rate');
    let vatMode = 'add';
    const fmtMoney = (n) =>
      `$${(Number.isFinite(n) ? n : 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    function calcVat() {
      const amt = Math.max(0, parseFloat(vatAmountEl.value) || 0);
      const rate = Math.max(0, parseFloat(vatRateEl.value) || 0);
      let net = amt, tax = 0, gross = amt;
      if (vatMode === 'add') {
        tax = amt * (rate / 100);
        gross = amt + tax;
      } else {
        net = rate > 0 ? amt / (1 + rate / 100) : amt;
        tax = amt - net;
        gross = amt;
      }
      document.getElementById('vat-out-net').textContent = fmtMoney(net);
      document.getElementById('vat-out-tax').textContent = fmtMoney(tax);
      document.getElementById('vat-out-gross').textContent = fmtMoney(gross);
    }

    document.querySelectorAll('#vat-presets .calc-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#vat-presets .calc-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        vatRateEl.value = btn.dataset.rate;
        calcVat();
        schedulePilotTrack('calc_used');
      });
    });
    document.querySelectorAll('[data-vatmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-vatmode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        vatMode = btn.dataset.vatmode;
        calcVat();
        schedulePilotTrack('calc_used');
      });
    });
    [vatAmountEl, vatRateEl].forEach((el) => el.addEventListener('input', () => {
      calcVat();
      schedulePilotTrack('calc_used');
    }));
    calcVat();

    const hrInc = document.getElementById('hr-income');
    const hrExp = document.getElementById('hr-expenses');
    const hrHrs = document.getElementById('hr-hours');
    const hrWks = document.getElementById('hr-weeks');
    function calcHourly() {
      const total = Math.max(0, parseFloat(hrInc.value) || 0) + Math.max(0, parseFloat(hrExp.value) || 0);
      const hrs = Math.max(1, parseFloat(hrHrs.value) || 1);
      const wks = Math.max(1, parseFloat(hrWks.value) || 1);
      const hourly = total / (hrs * wks);
      const day = hourly * 8;
      const monthly = total / 12;
      document.getElementById('hr-out-hour').textContent = `${fmtMoney(hourly)} / hr`;
      document.getElementById('hr-out-day').textContent = `$${Math.round(day).toLocaleString('en-US')} / day`;
      document.getElementById('hr-out-month').textContent = `$${Math.round(monthly).toLocaleString('en-US')} / mo`;
    }
    [hrInc, hrExp, hrHrs, hrWks].forEach((el) => el.addEventListener('input', () => {
      calcHourly();
      schedulePilotTrack('calc_used');
    }));
    calcHourly();
  }

  // ==========================================
  // DOCUMENT WORKSPACE ENGINE
  // ==========================================
  const defEl = document.getElementById('template-defaults');
  const sheet = document.getElementById('invoice-sheet');
  if (!defEl || !sheet) return;

  const DEFAULTS = JSON.parse(defEl.textContent);
  const MODE = DEFAULTS.mode || 'standard';
  const IS_PACKING = MODE === 'packing';
  const IS_TIMESHEET = MODE === 'timesheet';

  const docTitleEl = document.getElementById('doc-title');
  const docNumEl = document.getElementById('doc-number');
  const fromEl = document.getElementById('from-text');
  const toEl = document.getElementById('to-text');
  const issueDateEl = document.getElementById('issue-date');
  const dueDateEl = document.getElementById('due-date');
  const poNumEl = document.getElementById('po-number');
  const notesEl = document.getElementById('notes-text');
  const itemsBody = document.getElementById('items-body');
  const currencySel = document.getElementById('currency-select');
  const langSel = document.getElementById('lang-select');
  const stampSel = document.getElementById('stamp-select');
  const stampEl = document.getElementById('doc-stamp');
  const qrInput = document.getElementById('qr-url-input');
  const qrBox = document.getElementById('qr-box');
  const qrCanvas = document.getElementById('qr-canvas');
  const qrUrlDisp = document.getElementById('qr-url-display');

  const discountEl = document.getElementById('discount-rate');
  const taxEl = document.getElementById('tax-rate');
  const shippingEl = document.getElementById('shipping-val');
  const paidEl = document.getElementById('amount-paid');

  const logoBox = document.getElementById('logo-box');
  const logoInput = document.getElementById('logo-input');
  const logoImg = document.getElementById('logo-img');
  const logoRemoveBtn = document.getElementById('logo-remove');

  const sigImg = document.getElementById('sig-img');
  const sigTrigger = document.getElementById('sig-paper-trigger');
  const sigLabelInp = document.getElementById('sig-label-inp');

  let currentLogoData = '';
  let currentSigData = '';
  let currentTheme = 'theme-swiss';
  let currentAccent = '#14532d';

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }
  issueDateEl.value = todayISO(0);
  dueDateEl.value = todayISO(14);

  function getCur() {
    return currencySel ? currencySel.value : '$';
  }
  function fmt(n) {
    const val = Number.isFinite(n) ? n : 0;
    const sign = val < 0 ? '-' : '';
    return `${sign}${getCur()}${Math.abs(val).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function autoResize(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 56)}px`;
  }
  [fromEl, toEl, notesEl].forEach((el) => {
    if (!el) return;
    autoResize(el);
    el.addEventListener('input', () => autoResize(el));
  });

  // ==========================================
  // LOGO UPLOAD
  // ==========================================
  function setLogo(dataUrl) {
    currentLogoData = dataUrl || '';
    if (currentLogoData) {
      logoImg.src = currentLogoData;
      logoBox.classList.add('has-logo');
      if (logoRemoveBtn) logoRemoveBtn.hidden = false;
    } else {
      logoImg.removeAttribute('src');
      logoBox.classList.remove('has-logo');
      if (logoRemoveBtn) logoRemoveBtn.hidden = true;
    }
  }
  logoBox.addEventListener('click', (e) => {
    if (e.target === logoRemoveBtn) return;
    logoInput.click();
  });
  if (logoRemoveBtn) {
    logoRemoveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setLogo('');
    });
  }
  logoInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogo(reader.result);
    reader.readAsDataURL(file);
  });

  // ==========================================
  // LINE ITEMS
  // ==========================================
  function createRow(item = { desc: '', qty: 1, rate: 0 }) {
    const tr = document.createElement('tr');
    tr.className = 'item-row';
    if (IS_PACKING) {
      tr.innerHTML = `
        <td class="td-desc" data-label="SKU &amp; Item"><input type="text" class="row-desc" placeholder="SKU & Item description" value="${escAttr(item.desc)}" /></td>
        <td class="td-qty" data-label="Ordered"><input type="number" inputmode="decimal" class="row-qty" min="0" step="1" value="${item.qty}" /></td>
        <td class="td-rate" data-label="Shipped"><input type="number" inputmode="decimal" class="row-rate" min="0" step="1" value="${item.rate}" /></td>
        <td class="td-amt" data-label="Weight (kg)"><input type="number" inputmode="decimal" class="row-weight" min="0" step="0.1" value="${item.weight ?? 0.5}" /></td>
        <td class="td-del"><button type="button" class="row-del" title="Remove row">×</button></td>
      `;
    } else {
      const qLbl = IS_TIMESHEET ? 'Hours' : 'Qty';
      const rLbl = IS_TIMESHEET ? 'Hourly Rate' : 'Rate';
      tr.innerHTML = `
        <td class="td-desc" data-label="Description"><input type="text" class="row-desc" placeholder="Description of service or product" value="${escAttr(item.desc)}" /></td>
        <td class="td-qty" data-label="${qLbl}"><input type="number" inputmode="decimal" class="row-qty" min="0" step="any" value="${item.qty}" /></td>
        <td class="td-rate" data-label="${rLbl}"><input type="number" inputmode="decimal" class="row-rate" min="0" step="any" value="${item.rate}" /></td>
        <td class="td-amt row-amt" data-label="Amount">$0.00</td>
        <td class="td-del"><button type="button" class="row-del" title="Remove row">×</button></td>
      `;
    }
    tr.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', recalc);
      if (inp.type === 'number') inp.addEventListener('focus', () => inp.select());
    });
    tr.querySelector('.row-del').addEventListener('click', () => {
      if (itemsBody.children.length > 1) {
        tr.remove();
        recalc();
      }
    });
    itemsBody.appendChild(tr);
  }

  function escAttr(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  function getItems() {
    return Array.from(itemsBody.querySelectorAll('.item-row')).map((tr) => ({
      desc: tr.querySelector('.row-desc').value,
      qty: parseFloat(tr.querySelector('.row-qty').value) || 0,
      rate: parseFloat(tr.querySelector('.row-rate').value) || 0,
      weight: tr.querySelector('.row-weight') ? parseFloat(tr.querySelector('.row-weight').value) || 0 : 0,
    }));
  }

  function setItems(items) {
    itemsBody.innerHTML = '';
    (items && items.length ? items : [{ desc: '', qty: 1, rate: 0 }]).forEach((it) => createRow(it));
    recalc();
  }

  document.getElementById('add-item-btn').addEventListener('click', () => {
    createRow({ desc: '', qty: 1, rate: 0, weight: 0.5 });
    const last = itemsBody.lastElementChild?.querySelector('.row-desc');
    if (last) last.focus();
    recalc();
  });

  // ==========================================
  // LIVE CALCULATION
  // ==========================================
  function recalc() {
    const rows = Array.from(itemsBody.querySelectorAll('.item-row'));
    const cur = getCur();
    document.querySelectorAll('.cur-sym').forEach((el) => (el.textContent = cur));

    if (IS_PACKING) {
      let ord = 0, shp = 0, wt = 0;
      rows.forEach((tr) => {
        ord += parseFloat(tr.querySelector('.row-qty').value) || 0;
        shp += parseFloat(tr.querySelector('.row-rate').value) || 0;
        wt += parseFloat(tr.querySelector('.row-weight').value) || 0;
      });
      const elOrd = document.getElementById('out-qty-ordered');
      const elShp = document.getElementById('out-qty-shipped');
      const elWt = document.getElementById('out-weight-total');
      const elTop = document.getElementById('out-units-top');
      const mbb = document.getElementById('mbb-val');
      if (elOrd) elOrd.textContent = String(ord);
      if (elShp) elShp.textContent = String(shp);
      if (elWt) elWt.textContent = `${wt.toFixed(1)} kg`;
      if (elTop) elTop.textContent = `${shp} units`;
      if (mbb) mbb.textContent = `${shp} units`;
      return { total: 0, balance: 0 };
    }

    let sub = 0;
    let totalHours = 0;
    rows.forEach((tr) => {
      const qty = parseFloat(tr.querySelector('.row-qty').value) || 0;
      const rate = parseFloat(tr.querySelector('.row-rate').value) || 0;
      const amt = qty * rate;
      sub += amt;
      totalHours += qty;
      const amtCell = tr.querySelector('.row-amt');
      if (amtCell) amtCell.textContent = fmt(amt);
    });

    const discPct = discountEl ? parseFloat(discountEl.value) || 0 : 0;
    const taxPct = taxEl ? parseFloat(taxEl.value) || 0 : 0;
    const shipVal = shippingEl ? parseFloat(shippingEl.value) || 0 : 0;
    const paidVal = paidEl ? parseFloat(paidEl.value) || 0 : 0;

    const afterDisc = sub * (1 - discPct / 100);
    const taxAmt = afterDisc * (taxPct / 100);
    const total = afterDisc + taxAmt + shipVal;
    const balance = Math.max(0, total - paidVal);

    const elHours = document.getElementById('out-total-hours');
    if (elHours) elHours.textContent = `${totalHours.toFixed(1)} hrs`;

    document.getElementById('out-subtotal').textContent = fmt(sub);
    document.getElementById('out-total').textContent = fmt(total);
    document.getElementById('out-balance').textContent = fmt(balance);
    const topBal = document.getElementById('out-balance-top');
    if (topBal) topBal.textContent = fmt(balance);
    const mbb = document.getElementById('mbb-val');
    if (mbb) mbb.textContent = fmt(balance);
    return { total, balance };
  }

  [discountEl, taxEl, shippingEl, paidEl, currencySel].filter(Boolean).forEach((el) => {
    el.addEventListener('input', recalc);
    el.addEventListener('change', recalc);
  });

  // Optional row toggle chips (+ Discount / + Tax / + Shipping)
  [
    ['toggle-discount', 'row-discount', discountEl],
    ['toggle-tax', 'row-tax', taxEl],
    ['toggle-shipping', 'row-shipping', shippingEl],
  ].forEach(([btnId, rowId, inp]) => {
    const btn = document.getElementById(btnId);
    const row = document.getElementById(rowId);
    if (btn && row) {
      btn.addEventListener('click', () => {
        row.hidden = false;
        btn.hidden = true;
        if (inp) {
          inp.focus();
          inp.select();
        }
      });
    }
  });

  // ==========================================
  // 3 PAPER THEMES + ACCENT SWATCHES
  // ==========================================
  function applyTheme(themeClass) {
    currentTheme = themeClass;
    sheet.classList.remove('theme-swiss', 'theme-executive', 'theme-noir');
    sheet.classList.add(themeClass);
    document.querySelectorAll('#theme-pills .theme-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.theme === themeClass);
    });
  }
  document.querySelectorAll('#theme-pills .theme-pill').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.theme));
  });

  function applyAccent(hex) {
    currentAccent = hex;
    sheet.style.setProperty('--sheet-accent', hex);
    document.querySelectorAll('#swatch-row .swatch').forEach((b) => {
      b.classList.toggle('active', b.dataset.color === hex);
    });
  }
  document.querySelectorAll('#swatch-row .swatch').forEach((btn) => {
    btn.addEventListener('click', () => applyAccent(btn.dataset.color));
  });

  // ==========================================
  // 6 DOCUMENT LANGUAGES
  // ==========================================
  function applyLanguage(code) {
    const L = LANGS[code];
    if (!L) return;
    const map = [
      ['lbl-from', L.from],
      ['lbl-to', L.billTo],
      ['lbl-date', L.date],
      ['lbl-due', L.dueDate],
      ['lbl-po', L.poNum],
      ['lbl-subtotal', L.subtotal],
      ['lbl-tax', `${L.tax} (%)`],
      ['lbl-discount', `${L.discount} (%)`],
      ['lbl-shipping', L.shipping],
      ['lbl-total', L.total],
      ['lbl-paid', L.amountPaid],
      ['lbl-balance', L.balanceDue],
      ['lbl-balance-top', L.balanceDue],
      ['lbl-notes', L.notes],
      ['lbl-qr-title', L.scanToPay],
      ['add-item-btn', L.addLine],
    ];
    map.forEach(([id, txt]) => {
      const el = document.getElementById(id);
      if (el && txt) el.textContent = txt;
    });
    if (!IS_PACKING && !IS_TIMESHEET) {
      const thI = document.getElementById('th-item');
      const thQ = document.getElementById('th-qty');
      const thR = document.getElementById('th-rate');
      const thA = document.getElementById('th-amt');
      if (thI) thI.textContent = L.item;
      if (thQ) thQ.textContent = L.qty;
      if (thR) thR.textContent = L.rate;
      if (thA) thA.textContent = L.amount;
    }
    if (sigLabelInp) sigLabelInp.value = L.signature;
    if (code !== 'en' && MODE === 'standard') {
      docTitleEl.value = L.docTitle;
    } else if (code === 'en' && MODE === 'standard') {
      docTitleEl.value = DEFAULTS.docTitle;
    }
  }
  if (langSel) {
    langSel.addEventListener('change', () => applyLanguage(langSel.value));
  }

  // ==========================================
  // RUBBER INK STAMPS
  // ==========================================
  function applyStamp(val) {
    if (!stampEl) return;
    if (!val) {
      stampEl.hidden = true;
      stampEl.className = 'doc-stamp';
      return;
    }
    stampEl.hidden = false;
    stampEl.textContent = val;
    stampEl.className = `doc-stamp stamp-${val.toLowerCase()}`;
  }
  if (stampSel) {
    stampSel.addEventListener('change', () => applyStamp(stampSel.value));
    applyStamp(stampSel.value);
  }

  // ==========================================
  // OFFLINE PAYMENT QR CODE
  // ==========================================
  function updateQR(url) {
    const clean = (url || '').trim();
    if (!qrBox || !qrCanvas) return;
    if (!clean) {
      qrBox.hidden = true;
      return;
    }
    if (window.InvoiceQR && window.InvoiceQR.renderQRToCanvas(qrCanvas, clean, '#111827', '#ffffff')) {
      qrBox.hidden = false;
      if (qrUrlDisp) {
        qrUrlDisp.textContent = clean.replace(/^https?:\/\//, '').slice(0, 34);
      }
    }
  }
  if (qrInput) {
    qrInput.addEventListener('input', () => updateQR(qrInput.value));
  }
  const demoQrBtn = document.getElementById('demo-qr-btn');
  if (demoQrBtn && qrInput) {
    demoQrBtn.addEventListener('click', () => {
      qrInput.value = 'https://paypal.me/alexmorganstudio';
      updateQR(qrInput.value);
    });
  }

  // ==========================================
  // HANDWRITTEN E-SIGNATURE MODAL
  // ==========================================
  const sigModal = document.getElementById('sig-modal');
  const sigCanvas = document.getElementById('sig-canvas');
  let sigInk = '#111827';
  let drawing = false;
  let hasDrawn = false;

  function setSignature(dataUrl) {
    currentSigData = dataUrl || '';
    const trigSpan = sigTrigger ? sigTrigger.querySelector('span') : null;
    if (currentSigData) {
      sigImg.src = currentSigData;
      sigImg.hidden = false;
      if (trigSpan) trigSpan.textContent = 'Edit Signature';
      sigTrigger?.classList.add('has-sig');
    } else {
      sigImg.removeAttribute('src');
      sigImg.hidden = true;
      if (trigSpan) trigSpan.textContent = '+ Add Signature';
      sigTrigger?.classList.remove('has-sig');
    }
  }

  if (sigCanvas) {
    const ctx = sigCanvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.8;

    function getPt(e) {
      const r = sigCanvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - r.left) / r.width) * sigCanvas.width,
        y: ((clientY - r.top) / r.height) * sigCanvas.height,
      };
    }

    function startDraw(e) {
      e.preventDefault();
      drawing = true;
      hasDrawn = true;
      const pt = getPt(e);
      ctx.strokeStyle = sigInk;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
    function moveDraw(e) {
      if (!drawing) return;
      e.preventDefault();
      const pt = getPt(e);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
    function endDraw() {
      drawing = false;
    }

    sigCanvas.addEventListener('mousedown', startDraw);
    sigCanvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    sigCanvas.addEventListener('touchstart', startDraw, { passive: false });
    sigCanvas.addEventListener('touchmove', moveDraw, { passive: false });
    window.addEventListener('touchend', endDraw);

    document.querySelectorAll('.ink-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        document.querySelectorAll('.ink-dot').forEach((d) => d.classList.remove('active'));
        dot.classList.add('active');
        sigInk = dot.dataset.ink;
      });
    });

    document.getElementById('clear-sig-canvas').addEventListener('click', () => {
      ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      hasDrawn = false;
    });

    document.getElementById('apply-sig-btn').addEventListener('click', () => {
      if (hasDrawn) setSignature(sigCanvas.toDataURL('image/png'));
      sigModal.hidden = true;
    });

    const openSig = () => {
      sigModal.hidden = false;
    };
    document.getElementById('open-sig-btn')?.addEventListener('click', openSig);
    sigTrigger?.addEventListener('click', openSig);
    document.getElementById('close-sig-btn')?.addEventListener('click', () => (sigModal.hidden = true));
    sigModal.addEventListener('click', (e) => {
      if (e.target === sigModal) sigModal.hidden = true;
    });
    document.getElementById('clear-sig-btn')?.addEventListener('click', () => {
      ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      hasDrawn = false;
      setSignature('');
    });
  }

  // ==========================================
  // CONVERT QUOTE / PROFORMA -> FORMAL INVOICE
  // ==========================================
  const convertBtn = document.getElementById('convert-invoice-btn');
  if (convertBtn) {
    convertBtn.addEventListener('click', () => {
      docTitleEl.value = 'INVOICE';
      docNumEl.value = docNumEl.value.replace(/^(QUO|EST|PI)/i, 'INV');
      convertBtn.textContent = '✓ Converted to Formal Invoice!';
      setTimeout(() => (convertBtn.textContent = 'Convert to Formal Invoice →'), 2200);
    });
  }

  // ==========================================
  // AUTO-INCREMENT NEXT DOCUMENT NUMBER
  // ==========================================
  function incrementDocNum(str) {
    const m = String(str || '').match(/^(.*?)(\d+)$/);
    if (!m) return `${str}-2`;
    const next = String(parseInt(m[2], 10) + 1).padStart(m[2].length, '0');
    return `${m[1]}${next}`;
  }
  document.getElementById('next-num-btn')?.addEventListener('click', () => {
    docNumEl.value = incrementDocNum(docNumEl.value);
    issueDateEl.value = todayISO(0);
    dueDateEl.value = todayISO(14);
  });

  // ==========================================
  // SNAPSHOT, LOCAL HISTORY DRAWER & JSON I/O
  // ==========================================
  function inferTemplateMeta(h) {
    const rawName = String(h.templateName || '').trim();
    const shortLabelMap = {
      'Freelance Invoice': 'Invoice',
      'Standard Invoice': 'Invoice',
      'Quote & Estimate': 'Quote',
      'Payment Receipt': 'Receipt',
      'Commercial Invoice': 'Commercial',
      'Proforma Invoice': 'Proforma',
      'Purchase Order': 'PO',
      'Timesheet Invoice': 'Timesheet',
      'Packing Slip': 'Packing Slip',
      'VAT / Tax Invoice': 'VAT',
      'VAT & GST Invoice': 'VAT',
      'Independent Contractor Invoice': 'Contractor',
      'Creator & Influencer Invoice': 'Creator',
      'Consulting Invoice': 'Consulting',
    };
    if (rawName) {
      return {
        name: rawName,
        shortName: shortLabelMap[rawName] || rawName.replace(/\s+Invoice$/i, ''),
        color: h.templateColor || '#14532d',
        slug: h.templateSlug || '',
      };
    }
    const t = String(h.docTitle || '').toUpperCase();
    if (t.includes('QUOTE') || t.includes('ESTIMATE')) return { name: 'Quote & Estimate', shortName: 'Quote', color: '#0f766e', slug: 'quote-estimate-generator' };
    if (t.includes('RECEIPT')) return { name: 'Payment Receipt', shortName: 'Receipt', color: '#15803d', slug: 'payment-receipt-generator' };
    if (t.includes('COMMERCIAL')) return { name: 'Commercial Invoice', shortName: 'Commercial', color: '#1d4ed8', slug: 'commercial-invoice-generator' };
    if (t.includes('PROFORMA')) return { name: 'Proforma Invoice', shortName: 'Proforma', color: '#7c3aed', slug: 'proforma-invoice-generator' };
    if (t.includes('PURCHASE')) return { name: 'Purchase Order', shortName: 'PO', color: '#334155', slug: 'purchase-order-generator' };
    if (t.includes('TIMESHEET')) return { name: 'Timesheet Invoice', shortName: 'Timesheet', color: '#4338ca', slug: 'timesheet-invoice-generator' };
    if (t.includes('PACKING')) return { name: 'Packing Slip', shortName: 'Packing Slip', color: '#b45309', slug: 'packing-slip-generator' };
    if (t.includes('VAT') || t.includes('TAX')) return { name: 'VAT / Tax Invoice', shortName: 'VAT', color: '#1e40af', slug: 'vat-invoice-generator' };
    return { name: 'Freelance Invoice', shortName: 'Invoice', color: '#14532d', slug: 'freelance-invoice-generator' };
  }

  function captureSnapshot() {
    const { total, balance } = recalc();
    const firstClientLine = (toEl.value || 'Untitled Client').split('\n')[0].trim() || 'Untitled Client';
    const firstSenderLine = (fromEl.value || '').split('\n')[0].trim();
    const currentItems = getItems();
    return {
      savedAt: new Date().toISOString(),
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      templateName: DEFAULTS.templateName || 'Invoice',
      templateSlug: DEFAULTS.templateSlug || '',
      templateColor: DEFAULTS.templateColor || '#14532d',
      path: window.location.pathname,
      docTitle: docTitleEl.value,
      docNumber: docNumEl.value,
      sender: firstSenderLine,
      client: firstClientLine,
      itemsCount: currentItems.length,
      from: fromEl.value,
      to: toEl.value,
      issueDate: issueDateEl.value,
      dueDate: dueDateEl.value,
      poNumber: poNumEl.value,
      notes: notesEl.value,
      currency: getCur(),
      discount: discountEl ? discountEl.value : '0',
      tax: taxEl ? taxEl.value : '0',
      shipping: shippingEl ? shippingEl.value : '0',
      paid: paidEl ? paidEl.value : '0',
      stamp: stampSel ? stampSel.value : '',
      qrUrl: qrInput ? qrInput.value : '',
      theme: currentTheme,
      accent: currentAccent,
      logo: currentLogoData,
      sig: currentSigData,
      items: currentItems,
      totalFormatted: IS_PACKING ? `${document.getElementById('out-qty-shipped')?.textContent || 0} units` : fmt(total),
      balanceFormatted: fmt(balance),
    };
  }

  function applySnapshot(snap) {
    if (!snap) return;
    docTitleEl.value = snap.docTitle || DEFAULTS.docTitle;
    docNumEl.value = snap.docNumber || DEFAULTS.docNumber;
    fromEl.value = snap.from || '';
    toEl.value = snap.to || '';
    issueDateEl.value = snap.issueDate || todayISO(0);
    dueDateEl.value = snap.dueDate || todayISO(14);
    poNumEl.value = snap.poNumber || '';
    notesEl.value = snap.notes || '';
    if (currencySel && snap.currency) currencySel.value = snap.currency;
    if (discountEl) discountEl.value = snap.discount || 0;
    if (taxEl) taxEl.value = snap.tax || 0;
    if (shippingEl) shippingEl.value = snap.shipping || 0;
    if (paidEl) paidEl.value = snap.paid || 0;
    if (stampSel) {
      stampSel.value = snap.stamp || '';
      applyStamp(stampSel.value);
    }
    if (qrInput) {
      qrInput.value = snap.qrUrl || '';
      updateQR(qrInput.value);
    }
    if (snap.theme) applyTheme(snap.theme);
    if (snap.accent) applyAccent(snap.accent);
    setLogo(snap.logo || '');
    setSignature(snap.sig || '');
    setItems(snap.items || DEFAULTS.items);
    [fromEl, toEl, notesEl].forEach(autoResize);
  }

  let activeDraftId = null;
  let activeDraftDocNumber = null;
  let pendingDelete = null;
  let pendingDeleteTimer = null;

  function setDraftStatus(text, isUnsavedNotice = false) {
    if (!sampleStatusEl) return;
    sampleStatusEl.textContent = text;
    sampleStatusEl.classList.toggle('is-unsaved-notice', Boolean(isUnsavedNotice));
  }

  const saveHistBtn = document.getElementById('save-history-btn');
  if (saveHistBtn) {
    saveHistBtn.addEventListener('click', () => {
      const snap = captureSnapshot();
      const hist = loadHistory().filter((x) => x.docNumber !== snap.docNumber && x.id !== activeDraftId);
      hist.unshift(snap);
      saveHistory(hist);
      trackPilot('draft_saved', false);
      activeDraftId = snap.id;
      activeDraftDocNumber = snap.docNumber;
      setDraftStatus(`Editing saved draft #${snap.docNumber}`, false);
      saveHistBtn.textContent = 'Saved ✓';
      setTimeout(() => (saveHistBtn.textContent = 'Save Draft'), 1500);
    });
  }

  const drawer = document.getElementById('history-drawer');
  const backdrop = document.getElementById('history-backdrop');
  const historyListEl = document.getElementById('history-list');
  const exportJsonBtn = document.getElementById('export-json-btn');
  const importJsonBtn = document.getElementById('import-json-btn');
  const importJsonInput = document.getElementById('import-json-input');
  const backupStatusHint = document.getElementById('backup-status-hint');
  const undoBarEl = document.getElementById('hist-undo-bar');
  const undoTextEl = document.getElementById('hist-undo-text');
  const undoProgressEl = document.getElementById('hist-undo-progress');
  const undoBtnEl = document.getElementById('hist-undo-btn');
  const undoToastEl = document.getElementById('hist-undo-toast');
  const undoToastTextEl = document.getElementById('hist-toast-text');
  const undoToastBtnEl = document.getElementById('hist-toast-undo-btn');

  const RESUME_KEY = 'invoicepilot_resume_v1';

  function resumeSnapshot(found, asDuplicate = false) {
    if (!found) return;
    const snap = asDuplicate
      ? { ...found, id: '', docNumber: incrementDocNum(found.docNumber), issueDate: todayISO(0) }
      : found;
    const targetPath = snap.path || (snap.templateSlug ? `/${snap.templateSlug}/` : '');
    const curPath = window.location.pathname;
    if (targetPath && targetPath !== curPath && !(curPath === '/' && targetPath === '/freelance-invoice-generator/')) {
      try {
        sessionStorage.setItem(RESUME_KEY, JSON.stringify({ ...snap, _isDuplicate: asDuplicate }));
      } catch {}
      window.location.href = targetPath;
      return;
    }
    applySnapshot(snap);
    hasUserEdits = true;
    if (asDuplicate) {
      activeDraftId = null;
      activeDraftDocNumber = null;
      setDraftStatus(`Duplicated as #${snap.docNumber} · unsaved`, false);
    } else {
      activeDraftId = snap.id || null;
      activeDraftDocNumber = snap.docNumber || null;
      setDraftStatus(`Editing saved draft #${snap.docNumber}`, false);
    }
    if (typeof setSheetMode === 'function') setSheetMode('edit', false);
    if (startBlankBtn) startBlankBtn.hidden = false;
    if (restoreSampleBtn) restoreSampleBtn.hidden = true;
    closeDrawer();
    (sheetColEl || sheet).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function formatSavedTimestamp(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    if (diffMs >= 0 && diffMs < 60 * 1000) return 'Updated just now';
    if (diffMs >= 0 && diffMs < 60 * 60 * 1000) {
      const mins = Math.max(1, Math.floor(diffMs / 60000));
      return `Updated ${mins} min ago`;
    }
    const isSameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (isSameDay) return `Updated today, ${timeStr}`;
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const isYesterday =
      d.getFullYear() === yest.getFullYear() &&
      d.getMonth() === yest.getMonth() &&
      d.getDate() === yest.getDate();
    if (isYesterday) return `Updated yesterday, ${timeStr}`;
    const dateStr = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    });
    return `Updated ${dateStr}`;
  }

  function clearPendingUndoUI() {
    clearTimeout(pendingDeleteTimer);
    pendingDeleteTimer = null;
    pendingDelete = null;
    if (undoBarEl) undoBarEl.hidden = true;
    if (undoToastEl) undoToastEl.hidden = true;
    if (undoProgressEl) undoProgressEl.classList.remove('is-running');
  }

  function syncUndoVisibility() {
    if (!pendingDelete) {
      if (undoBarEl) undoBarEl.hidden = true;
      if (undoToastEl) undoToastEl.hidden = true;
      return;
    }
    const isDrawerOpen = drawer && drawer.classList.contains('is-open');
    if (undoBarEl) undoBarEl.hidden = !isDrawerOpen;
    if (undoToastEl) undoToastEl.hidden = isDrawerOpen;
  }

  function deleteHistoryItem(id) {
    const hist = loadHistory();
    const idx = hist.findIndex((x) => x.id === id);
    if (idx === -1) return;
    const removed = hist[idx];
    const nextHist = hist.filter((x) => x.id !== id);
    saveHistory(nextHist);

    // Detach editor status if user deleted the currently-edited saved draft (zero data loss!)
    const wasActive =
      (activeDraftId && activeDraftId === removed.id) ||
      (!activeDraftId && sampleStatusEl && sampleStatusEl.textContent === `Editing saved draft #${removed.docNumber}`);
    if (wasActive) {
      activeDraftId = null;
      activeDraftDocNumber = null;
      setDraftStatus(`Unsaved draft · #${removed.docNumber} removed from History`, true);
    }

    clearTimeout(pendingDeleteTimer);
    pendingDelete = { item: removed, index: idx, wasActive };
    const msg = `Deleted #${removed.docNumber}`;
    if (undoTextEl) undoTextEl.textContent = msg;
    if (undoToastTextEl) undoToastTextEl.textContent = msg;
    if (undoProgressEl) {
      undoProgressEl.classList.remove('is-running');
      void undoProgressEl.offsetWidth;
      undoProgressEl.classList.add('is-running');
    }
    syncUndoVisibility();
    pendingDeleteTimer = setTimeout(() => {
      clearPendingUndoUI();
    }, 8000);
    renderHistoryList();
  }

  function undoLastDelete() {
    if (!pendingDelete) return;
    const { item, index, wasActive } = pendingDelete;
    const hist = loadHistory().filter((x) => x.id !== item.id);
    const insertAt = Math.min(Math.max(0, index), hist.length);
    hist.splice(insertAt, 0, item);
    saveHistory(hist);
    if (wasActive) {
      activeDraftId = item.id;
      activeDraftDocNumber = item.docNumber;
      setDraftStatus(`Editing saved draft #${item.docNumber}`, false);
    }
    clearPendingUndoUI();
    renderHistoryList();
  }

  undoBtnEl?.addEventListener('click', undoLastDelete);
  undoToastBtnEl?.addEventListener('click', undoLastDelete);

  function renderHistoryList() {
    if (!historyListEl) return;
    const hist = loadHistory();
    if (exportJsonBtn) exportJsonBtn.disabled = hist.length === 0;
    if (!hist.length) {
      historyListEl.innerHTML = `
        <div class="hist-empty">
          <div>No saved documents yet.<br/>Click <strong>Save Draft</strong> on any invoice, quote, or receipt to build your local archive.</div>
          <button type="button" class="hist-empty-restore" id="hist-empty-restore-btn">Restore Backup</button>
        </div>`;
      document.getElementById('hist-empty-restore-btn')?.addEventListener('click', () => {
        importJsonInput?.click();
      });
      return;
    }

    // Only display sender on mobile if user bills under multiple entities; desktop shows full company context cleanly
    const uniqueSenders = new Set(
      hist.map((h) => String(h.sender || '').trim().toLowerCase()).filter(Boolean)
    );
    const hasMultiSenders = uniqueSenders.size > 1;

    historyListEl.innerHTML = hist
      .map((h) => {
        const meta = inferTemplateMeta(h);
        const itemCount = Array.isArray(h.items) ? h.items.length : h.itemsCount || 0;
        const itemLabel = itemCount ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : '';
        const stampBadge = h.stamp
          ? `<span class="hist-stamp-pill">${escAttr(h.stamp)}</span>`
          : '';
        const tsText = formatSavedTimestamp(h.savedAt) || (h.issueDate ? `Dated ${h.issueDate}` : '');
        const isCurrent = Boolean(activeDraftId && activeDraftId === h.id);

        const senderSpan = h.sender
          ? `<span class="${hasMultiSenders ? '' : 'hist-sender-desktop'}">${escAttr(h.sender)}${itemLabel ? '<span class="hist-sep" aria-hidden="true">·</span>' : ''}</span>`
          : '';
        const primaryMetaHtml =
          senderSpan || itemLabel
            ? `<div class="hist-meta-primary">${senderSpan}${itemLabel ? `<span>${escAttr(itemLabel)}</span>` : ''}</div>`
            : '';

        const statusOrMetaHtml = isCurrent
          ? `<div class="hist-editing-pill"><span class="hist-editing-dot" aria-hidden="true"></span><span>Currently editing</span></div>`
          : `<div class="hist-meta-block">${primaryMetaHtml}${tsText ? `<div class="hist-meta-time">${escAttr(tsText)}</div>` : ''}</div>`;

        const fullCta = isCurrent ? 'Return to Editor' : 'Continue Editing';
        const shortCta = isCurrent ? 'Return' : 'Edit';

        return `
      <div class="hist-item${isCurrent ? ' is-active-draft' : ''}" data-id="${h.id}">
        <div class="hist-badge-row">
          <div class="hist-badges-left">
            <span class="hist-type-badge" style="--hist-c:${escAttr(meta.color)}">
              <span class="hist-type-dot"></span>
              <span class="hist-type-full">${escAttr(meta.name)}</span>
              <span class="hist-type-short">${escAttr(meta.shortName || meta.name)}</span>
            </span>
            ${stampBadge}
          </div>
          <span class="hist-amt">${escAttr(h.totalFormatted)}</span>
        </div>
        <div class="hist-identity">
          <span class="hist-client-primary" title="${escAttr(h.client || 'Untitled Client')}">${escAttr(h.client || 'Untitled Client')}</span>
          <span class="hist-docnum">#${escAttr(h.docNumber)}</span>
        </div>
        ${statusOrMetaHtml}
        <div class="hist-btns">
          <button type="button" class="hist-continue-btn" data-act="${isCurrent ? 'return' : 'load'}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            <span class="hist-btn-full">${fullCta}</span>
            <span class="hist-btn-short">${shortCta}</span>
          </button>
          <button type="button" class="mini-btn hist-dup-btn" data-act="dup">Duplicate</button>
          <button type="button" class="hist-del-icon-btn" data-act="del" aria-label="Delete document #${escAttr(h.docNumber)}" title="Delete #${escAttr(h.docNumber)}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>
      </div>`;
      })
      .join('');

    historyListEl.querySelectorAll('.hist-item').forEach((card) => {
      const id = card.dataset.id;
      const primaryBtn = card.querySelector('[data-act="load"], [data-act="return"]');
      primaryBtn?.addEventListener('click', () => {
        if (primaryBtn.dataset.act === 'return') {
          closeDrawer(false);
          (sheetColEl || sheet).scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const found = loadHistory().find((x) => x.id === id);
        resumeSnapshot(found, false);
      });
      card.querySelector('[data-act="dup"]').addEventListener('click', () => {
        const found = loadHistory().find((x) => x.id === id);
        resumeSnapshot(found, true);
      });
      card.querySelector('[data-act="del"]').addEventListener('click', () => {
        deleteHistoryItem(id);
      });
    });
  }

  let drawerOpenTimer = null;
  let drawerCloseTimer = null;
  let drawerHideTimer = null;
  let drawerPinned = false;
  let drawerOpenedAt = 0;
  let lastFocusedBeforeDrawer = null;

  function cancelDrawerTimers() {
    clearTimeout(drawerOpenTimer);
    clearTimeout(drawerCloseTimer);
    clearTimeout(drawerHideTimer);
  }

  function getDrawerFocusables() {
    if (!drawer) return [];
    return Array.from(
      drawer.querySelectorAll(
        'button:not([disabled]):not([hidden]), a[href], input:not([type="hidden"]):not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null && !el.closest('[hidden]'));
  }

  const openHistBtn = document.getElementById('open-history-btn');
  const closeHistBtn = document.getElementById('close-history-btn');

  function openDrawer(fromHover = false) {
    cancelDrawerTimers();
    if (!fromHover) drawerPinned = true;
    const wasOpen = drawer.classList.contains('is-open');
    if (!wasOpen) {
      drawerOpenedAt = Date.now();
      lastFocusedBeforeDrawer = document.activeElement;
    }
    renderHistoryList();
    drawer.hidden = false;
    backdrop.hidden = false;
    requestAnimationFrame(() => {
      drawer.classList.add('is-open');
      syncUndoVisibility();
      if (!wasOpen) {
        if (fromHover) {
          drawer.focus({ preventScroll: true });
        } else {
          (closeHistBtn || drawer).focus({ preventScroll: true });
        }
      }
    });
  }

  function closeDrawer(restoreFocus = true) {
    cancelDrawerTimers();
    drawerPinned = false;
    const wasOpen = drawer.classList.contains('is-open');
    drawer.classList.remove('is-open');
    backdrop.hidden = true;
    syncUndoVisibility();
    drawerHideTimer = setTimeout(() => {
      if (!drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 280);
    if (wasOpen && restoreFocus) {
      const target = openHistBtn || lastFocusedBeforeDrawer;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
  }

  function scheduleCloseDrawer(delay = 320) {
    if (drawerPinned) return;
    clearTimeout(drawerOpenTimer);
    clearTimeout(drawerCloseTimer);
    drawerCloseTimer = setTimeout(() => {
      if (!drawerPinned) closeDrawer(false);
    }, delay);
  }

  if (openHistBtn && drawer) {
    openHistBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      drawerPinned = true;
      openDrawer(false);
    });
    // Desktop hover-to-open with smooth grace bridge into drawer (click always pins drawer open)
    openHistBtn.addEventListener('mouseenter', () => {
      if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
      clearTimeout(drawerCloseTimer);
      clearTimeout(drawerHideTimer);
      if (drawer.classList.contains('is-open')) return;
      drawerOpenTimer = setTimeout(() => openDrawer(true), 180);
    });
    openHistBtn.addEventListener('mouseleave', (e) => {
      if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
      clearTimeout(drawerOpenTimer);
      // Ignore synthetic mouseleave caused by backdrop appearing under cursor on open
      if (drawerPinned || e.relatedTarget === backdrop || drawer.contains(e.relatedTarget)) return;
      if (drawer.classList.contains('is-open')) scheduleCloseDrawer(360);
    });
    drawer.addEventListener('mouseenter', () => {
      clearTimeout(drawerCloseTimer);
      clearTimeout(drawerHideTimer);
    });
    drawer.addEventListener('pointerdown', () => {
      // Interacting inside the drawer pins it so accidental mouse drift won't close it mid-action
      drawerPinned = true;
      clearTimeout(drawerCloseTimer);
    });
    drawer.addEventListener('mouseleave', () => {
      if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
      if (!drawerPinned) scheduleCloseDrawer(340);
    });
    backdrop?.addEventListener('mousemove', (e) => {
      if (drawerPinned || !drawer.classList.contains('is-open')) return;
      const btnRect = openHistBtn.getBoundingClientRect();
      // If user moves pointer well away to the left of History button & drawer, close smoothly
      if (e.clientX < btnRect.left - 28 || e.clientY > btnRect.bottom + 28) {
        scheduleCloseDrawer(220);
      }
    });
  }

  closeHistBtn?.addEventListener('click', () => closeDrawer(true));
  backdrop?.addEventListener('click', () => {
    // If user hovered History and clicked just as hover-open fired, pin the drawer instead of closing it
    if (!drawerPinned && Date.now() - drawerOpenedAt < 450) {
      drawerPinned = true;
      return;
    }
    closeDrawer(true);
  });
  document.addEventListener('keydown', (e) => {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrawer(true);
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getDrawerFocusables();
      if (!focusables.length) {
        e.preventDefault();
        drawer.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!drawer.contains(active) || active === drawer) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  exportJsonBtn?.addEventListener('click', () => {
    const hist = loadHistory();
    if (!hist.length) return;
    const blob = new Blob([JSON.stringify(hist, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `invoicepilot-backup-${todayISO(0)}.json`;
    a.click();
    if (backupStatusHint) {
      backupStatusHint.textContent = `Exported ${hist.length} ${hist.length === 1 ? 'document' : 'documents'} (.json) ✓`;
      setTimeout(() => {
        backupStatusHint.textContent = 'Saves or restores your local archive as a .json file';
      }, 2600);
    }
  });

  importJsonBtn?.addEventListener('click', () => {
    importJsonInput?.click();
  });

  importJsonInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (Array.isArray(parsed)) {
          saveHistory(parsed);
          renderHistoryList();
          if (backupStatusHint) {
            backupStatusHint.textContent = `Restored ${parsed.length} ${parsed.length === 1 ? 'document' : 'documents'} ✓`;
            setTimeout(() => {
              backupStatusHint.textContent = 'Saves or restores your local archive as a .json file';
            }, 2600);
          }
        }
      } catch {
        if (backupStatusHint) backupStatusHint.textContent = 'Invalid backup file. Please choose an InvoicePilot .json backup.';
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  // ==========================================
  // SAVE / LOAD MY COMPANY PROFILE
  // ==========================================
  function loadProfile() {
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
      if (!p) return;
      if (p.from) fromEl.value = p.from;
      if (p.logo) setLogo(p.logo);
      if (p.sig) setSignature(p.sig);
      if (p.qrUrl && qrInput) {
        qrInput.value = p.qrUrl;
        updateQR(p.qrUrl);
      }
      if (p.currency && currencySel) currencySel.value = p.currency;
      if (p.theme) applyTheme(p.theme);
      if (p.accent) applyAccent(p.accent);
      autoResize(fromEl);
    } catch {}
  }

  const saveDefBtn = document.getElementById('save-defaults-btn');
  if (saveDefBtn) {
    saveDefBtn.addEventListener('click', () => {
      try {
        localStorage.setItem(
          PROFILE_KEY,
          JSON.stringify({
            from: fromEl.value,
            logo: currentLogoData,
            sig: currentSigData,
            qrUrl: qrInput ? qrInput.value : '',
            currency: getCur(),
            theme: currentTheme,
            accent: currentAccent,
          })
        );
        saveDefBtn.textContent = 'Company Info Saved ✓';
        setTimeout(() => (saveDefBtn.textContent = 'Save My Company Info'), 1800);
      } catch {}
    });
  }

  document.getElementById('reset-defaults-btn')?.addEventListener('click', () => {
    docTitleEl.value = DEFAULTS.docTitle;
    docNumEl.value = DEFAULTS.docNumber;
    fromEl.value = DEFAULTS.from;
    toEl.value = DEFAULTS.to;
    notesEl.value = DEFAULTS.notes;
    if (currencySel) currencySel.value = DEFAULTS.currency || '$';
    if (discountEl) discountEl.value = DEFAULTS.discount || 0;
    if (taxEl) taxEl.value = DEFAULTS.taxRate || 0;
    if (shippingEl) shippingEl.value = DEFAULTS.shipping || 0;
    if (paidEl) paidEl.value = DEFAULTS.amountPaid || 0;
    if (stampSel) {
      stampSel.value = DEFAULTS.stamp || '';
      applyStamp(stampSel.value);
    }
    if (qrInput) {
      qrInput.value = '';
      updateQR('');
    }
    setLogo('');
    setSignature('');
    applyTheme('theme-swiss');
    applyAccent('#14532d');
    setItems(DEFAULTS.items);
    [fromEl, toEl, notesEl].forEach(autoResize);
    activeDraftId = null;
    activeDraftDocNumber = null;
    hasUserEdits = false;
    setDraftStatus('Sample data prefilled', false);
  });

  // ==========================================
  // DOWNLOAD VECTOR PDF (CLEAN PRINT)
  // ==========================================
  function triggerPrint() {
    trackPilot('pdf_exported', false);
    const oldTitle = document.title;
    document.title = `${docTitleEl.value || 'Document'}-${docNumEl.value || '001'}`.replace(/\s+/g, '-');
    window.print();
    setTimeout(() => {
      document.title = oldTitle;
    }, 300);
  }
  document.getElementById('download-pdf-btn')?.addEventListener('click', triggerPrint);
  document.getElementById('mbb-download-btn')?.addEventListener('click', triggerPrint);

  // ==========================================
  // CUSTOM SWISS EDITORIAL DROPDOWNS & CALENDAR
  // ==========================================
  const STAMP_DOTS = {
    '': '#a8a29e',
    PAID: '#15803d',
    APPROVED: '#1d4ed8',
    DRAFT: '#64748b',
    URGENT: '#dc2626',
  };
  const customSelectSyncs = [];
  const openPopovers = new Set();

  function closeAllPopovers(except = null) {
    openPopovers.forEach((closeFn) => {
      if (closeFn !== except) closeFn();
    });
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.csel-wrap') && !e.target.closest('.cdate-wrap')) {
      closeAllPopovers();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllPopovers();
  });

  function enhanceSelect(sel) {
    if (!sel || sel.dataset.enhanced === '1') return;
    sel.dataset.enhanced = '1';
    const isStamp = sel.id === 'stamp-select';

    const wrap = document.createElement('div');
    wrap.className = 'csel-wrap';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('csel-native');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'csel-trigger';
    trigger.innerHTML = `<span class="csel-val-row"></span><svg class="csel-chev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;
    const valRow = trigger.querySelector('.csel-val-row');

    const menu = document.createElement('div');
    menu.className = 'csel-menu';
    menu.hidden = true;

    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    const close = () => {
      wrap.classList.remove('is-open');
      menu.hidden = true;
    };
    openPopovers.add(close);

    function render() {
      const curOpt = sel.options[sel.selectedIndex] || sel.options[0];
      const dotHtml = isStamp
        ? `<span class="csel-dot" style="background:${STAMP_DOTS[curOpt.value] || '#a8a29e'}"></span>`
        : '';
      valRow.innerHTML = `${dotHtml}<span>${escAttr(curOpt ? curOpt.textContent : '')}</span>`;

      menu.innerHTML = '';
      Array.from(sel.options).forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSel = opt.value === sel.value;
        btn.className = `csel-opt${isSel ? ' is-selected' : ''}`;
        const optDot = isStamp
          ? `<span class="csel-dot" style="background:${STAMP_DOTS[opt.value] || '#a8a29e'}"></span>`
          : '';
        btn.innerHTML = `<span class="csel-val-row">${optDot}<span>${escAttr(opt.textContent)}</span></span>${isSel ? '<span class="csel-check">✓</span>' : ''}`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          sel.value = opt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          render();
          close();
        });
        menu.appendChild(btn);
      });
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeAllPopovers(close);
      if (willOpen) {
        render();
        wrap.classList.add('is-open');
        menu.hidden = false;
      } else {
        close();
      }
    });

    sel.addEventListener('change', render);
    customSelectSyncs.push(render);
    render();
  }

  function enhanceDateInput(inp) {
    if (!inp || inp.dataset.enhanced === '1') return;
    inp.dataset.enhanced = '1';
    const initialVal = inp.value || todayISO(0);
    inp.type = 'text';
    inp.readOnly = true;
    inp.value = initialVal;

    const wrap = document.createElement('div');
    wrap.className = 'cdate-wrap';
    const row = document.createElement('div');
    row.className = 'cdate-input-row';
    inp.parentNode.insertBefore(wrap, inp);
    row.appendChild(inp);

    const iconBtn = document.createElement('span');
    iconBtn.className = 'cdate-icon-btn';
    iconBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
    row.appendChild(iconBtn);
    wrap.appendChild(row);

    const pop = document.createElement('div');
    pop.className = 'cdate-pop';
    pop.hidden = true;
    wrap.appendChild(pop);

    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    let viewY = 2026;
    let viewM = 0;

    function parseISO(str) {
      const m = String(str || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return new Date();
      return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }
    function toISO(y, m, d) {
      return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }

    const close = () => {
      wrap.classList.remove('is-open');
      pop.hidden = true;
    };
    openPopovers.add(close);

    function renderCal() {
      const selDate = parseISO(inp.value);
      const selISO = toISO(selDate.getFullYear(), selDate.getMonth(), selDate.getDate());
      const nowD = new Date();
      const todayStr = toISO(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());

      const firstDay = new Date(viewY, viewM, 1).getDay();
      const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
      const prevMonthDays = new Date(viewY, viewM, 0).getDate();

      let cells = '';
      for (let i = firstDay - 1; i >= 0; i--) {
        const d = prevMonthDays - i;
        const py = viewM === 0 ? viewY - 1 : viewY;
        const pm = viewM === 0 ? 11 : viewM - 1;
        cells += `<button type="button" class="cdate-day is-out" data-iso="${toISO(py, pm, d)}">${d}</button>`;
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = toISO(viewY, viewM, d);
        const cls = ['cdate-day'];
        if (iso === todayStr) cls.push('is-today');
        if (iso === selISO) cls.push('is-selected');
        cells += `<button type="button" class="${cls.join(' ')}" data-iso="${iso}">${d}</button>`;
      }
      const totalCells = firstDay + daysInMonth;
      const trail = (7 - (totalCells % 7)) % 7;
      for (let d = 1; d <= trail; d++) {
        const ny = viewM === 11 ? viewY + 1 : viewY;
        const nm = viewM === 11 ? 0 : viewM + 1;
        cells += `<button type="button" class="cdate-day is-out" data-iso="${toISO(ny, nm, d)}">${d}</button>`;
      }

      pop.innerHTML = `
        <div class="cdate-head">
          <span class="cdate-month-lbl">${MONTHS[viewM]} ${viewY}</span>
          <div class="cdate-nav-btns">
            <button type="button" class="cdate-nav-btn" data-dir="-1" aria-label="Previous month">‹</button>
            <button type="button" class="cdate-nav-btn" data-dir="1" aria-label="Next month">›</button>
          </div>
        </div>
        <div class="cdate-wk"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div>
        <div class="cdate-grid">${cells}</div>
        <div class="cdate-foot">
          <button type="button" class="cdate-quick" data-off="0">Today</button>
          <button type="button" class="cdate-quick" data-off="14">Net 14</button>
          <button type="button" class="cdate-quick" data-off="30">Net 30</button>
        </div>
      `;

      pop.querySelectorAll('.cdate-nav-btn').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          viewM += Number(b.dataset.dir);
          if (viewM < 0) { viewM = 11; viewY--; }
          if (viewM > 11) { viewM = 0; viewY++; }
          renderCal();
        });
      });
      pop.querySelectorAll('.cdate-day').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          inp.value = b.dataset.iso;
          inp.dispatchEvent(new Event('change', { bubbles: true }));
          close();
        });
      });
      pop.querySelectorAll('.cdate-quick').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          inp.value = todayISO(Number(b.dataset.off));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
          close();
        });
      });
    }

    inp.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = pop.hidden;
      closeAllPopovers(close);
      if (willOpen) {
        const d = parseISO(inp.value);
        viewY = d.getFullYear();
        viewM = d.getMonth();
        renderCal();
        wrap.classList.add('is-open');
        pop.hidden = false;
      } else {
        close();
      }
    });
  }

  // ==========================================
  // EDIT / PREVIEW PDF MODE & START BLANK CONTROLS
  // ==========================================
  const sheetColEl = document.getElementById('sheet-col');
  const modeSwitchEl = document.getElementById('mode-switch');
  const sampleBarEl = document.getElementById('sample-bar');
  const previewBadgeEl = document.getElementById('preview-badge');
  const modeEditBtn = document.getElementById('mode-edit-btn');
  const modePreviewBtn = document.getElementById('mode-preview-btn');
  const startBlankBtn = document.getElementById('start-blank-btn');
  const restoreSampleBtn = document.getElementById('restore-sample-btn');
  const sampleStatusEl = document.getElementById('sample-status');
  const poRowEl = document.getElementById('meta-row-po');
  const paidRowEl = document.getElementById('row-paid');
  const notesColEl = document.querySelector('.notes-col');
  const sigPaperBlockEl = document.getElementById('sig-paper-block');

  function syncPreviewVisibility() {
    if (poRowEl) poRowEl.classList.toggle('preview-empty', !(poNumEl && poNumEl.value.trim()));
    if (notesColEl) notesColEl.classList.toggle('preview-empty', !(notesEl && notesEl.value.trim()));
    if (sigPaperBlockEl) sigPaperBlockEl.classList.toggle('preview-empty', !currentSigData);
    if (paidRowEl) {
      const paidNum = paidEl ? parseFloat(paidEl.value) || 0 : 0;
      paidRowEl.classList.toggle('preview-empty', paidNum <= 0);
    }
    const discRow = document.getElementById('row-discount');
    if (discRow && discountEl) discRow.classList.toggle('preview-empty', (parseFloat(discountEl.value) || 0) <= 0);
    const taxRow = document.getElementById('row-tax');
    if (taxRow && taxEl) taxRow.classList.toggle('preview-empty', (parseFloat(taxEl.value) || 0) <= 0);
    const shipRow = document.getElementById('row-shipping');
    if (shipRow && shippingEl) shipRow.classList.toggle('preview-empty', (parseFloat(shippingEl.value) || 0) <= 0);
  }

  function setSheetMode(mode, animate = true) {
    const isPreview = mode === 'preview';
    const wasPreview = sheet.classList.contains('is-preview');
    if (isPreview) {
      syncPreviewVisibility();
      closeAllPopovers();
    }
    sheet.classList.toggle('is-preview', isPreview);
    if (sheetColEl) sheetColEl.classList.toggle('is-preview-stage', isPreview);
    if (modeSwitchEl) modeSwitchEl.classList.toggle('is-preview', isPreview);
    if (sampleBarEl) sampleBarEl.hidden = isPreview;
    if (previewBadgeEl) previewBadgeEl.hidden = !isPreview;
    if (modeEditBtn) {
      modeEditBtn.classList.toggle('active', !isPreview);
      modeEditBtn.setAttribute('aria-checked', !isPreview ? 'true' : 'false');
    }
    if (modePreviewBtn) {
      modePreviewBtn.classList.toggle('active', isPreview);
      modePreviewBtn.setAttribute('aria-checked', isPreview ? 'true' : 'false');
    }
    sheet.querySelectorAll('input, textarea').forEach((el) => {
      if (el.type === 'file') return;
      el.readOnly = isPreview;
      if (isPreview) el.setAttribute('tabindex', '-1');
      else el.removeAttribute('tabindex');
    });

    if (animate && wasPreview !== isPreview) {
      if (isPreview) trackPilot('preview_toggled', true);
      sheet.classList.remove('anim-to-preview', 'anim-to-edit');
      void sheet.offsetWidth;
      const cls = isPreview ? 'anim-to-preview' : 'anim-to-edit';
      sheet.classList.add(cls);
      setTimeout(() => sheet.classList.remove(cls), 840);
    }
  }

  modeEditBtn?.addEventListener('click', () => setSheetMode('edit'));
  modePreviewBtn?.addEventListener('click', () => setSheetMode('preview'));

  // Keep print output 1:1 with Preview visibility even if user prints from Edit mode
  window.addEventListener('beforeprint', syncPreviewVisibility);

  // Saved company profile check (ensures Start blank NEVER wipes user's saved profile or local history!)
  function getSavedProfile() {
    try {
      return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    } catch {
      return null;
    }
  }

  let sampleBackup = null;
  let hasUserEdits = false;
  const blankConfirmModal = document.getElementById('blank-confirm-modal');
  const closeBlankConfirmBtn = document.getElementById('close-blank-confirm-btn');
  const cancelBlankBtn = document.getElementById('cancel-blank-btn');
  const confirmBlankBtn = document.getElementById('confirm-blank-btn');

  function performStartBlank() {
    sampleBackup = captureSnapshot();
    const wasUserEdited = hasUserEdits;
    const savedProfile = getSavedProfile();

    // Preserve user's own saved company profile if present; otherwise clear sample From text
    if (savedProfile && savedProfile.from) {
      fromEl.value = savedProfile.from;
    } else {
      fromEl.value = '';
    }
    toEl.value = '';
    poNumEl.value = '';
    notesEl.value = '';
    if (discountEl) discountEl.value = '0';
    if (taxEl) taxEl.value = '0';
    if (shippingEl) shippingEl.value = '0';
    if (paidEl) paidEl.value = '0';

    // Hide optional totals rows that were zeroed
    ['row-discount', 'row-tax', 'row-shipping'].forEach((id) => {
      const r = document.getElementById(id);
      if (r) r.hidden = true;
    });
    ['toggle-discount', 'toggle-tax', 'toggle-shipping'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) b.hidden = false;
    });

    // Clear sample items down to 1 clean blank row (preserve date, due date, currency, doc title & number!)
    setItems([{ desc: '', qty: 1, rate: 0, weight: 0 }]);
    [fromEl, toEl, notesEl].forEach(autoResize);
    recalc();
    syncPreviewVisibility();
    hasUserEdits = false;
    activeDraftId = null;
    activeDraftDocNumber = null;

    setDraftStatus(
      savedProfile && savedProfile.from
        ? 'Blank invoice ready (your saved company profile kept)'
        : 'Blank invoice ready',
      false
    );
    if (startBlankBtn) startBlankBtn.hidden = true;
    if (restoreSampleBtn) {
      restoreSampleBtn.textContent = wasUserEdited ? 'Undo clear' : 'Restore sample';
      restoreSampleBtn.hidden = false;
    }
    setSheetMode('edit', false);
    (savedProfile && savedProfile.from ? toEl : fromEl)?.focus();
  }

  function closeBlankModal() {
    if (blankConfirmModal) blankConfirmModal.hidden = true;
  }

  startBlankBtn?.addEventListener('click', () => {
    if (hasUserEdits && blankConfirmModal) {
      blankConfirmModal.hidden = false;
      cancelBlankBtn?.focus();
    } else {
      performStartBlank();
    }
  });

  closeBlankConfirmBtn?.addEventListener('click', closeBlankModal);
  cancelBlankBtn?.addEventListener('click', closeBlankModal);
  blankConfirmModal?.addEventListener('click', (e) => {
    if (e.target === blankConfirmModal) closeBlankModal();
  });
  confirmBlankBtn?.addEventListener('click', () => {
    closeBlankModal();
    performStartBlank();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && blankConfirmModal && !blankConfirmModal.hidden) closeBlankModal();
  });

  restoreSampleBtn?.addEventListener('click', () => {
    if (sampleBackup) {
      applySnapshot(sampleBackup);
    } else {
      fromEl.value = DEFAULTS.from || '';
      toEl.value = DEFAULTS.to || '';
      notesEl.value = DEFAULTS.notes || '';
      setItems(DEFAULTS.items);
      [fromEl, toEl, notesEl].forEach(autoResize);
    }
    recalc();
    syncPreviewVisibility();
    if (sampleStatusEl) sampleStatusEl.textContent = hasUserEdits ? 'Previous edits restored' : 'Sample data prefilled';
    if (startBlankBtn) startBlankBtn.hidden = false;
    restoreSampleBtn.hidden = true;
  });

  // Track any real user edits inside the invoice sheet so Start blank triggers safety confirmation
  sheet.addEventListener('input', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      hasUserEdits = true;
      schedulePilotTrack('invoice_edited', 1800);
      if (sampleStatusEl && (sampleStatusEl.textContent === 'Sample data prefilled' || sampleStatusEl.textContent.startsWith('Blank invoice'))) {
        sampleStatusEl.textContent = 'Editing draft · auto-calculated locally';
      }
      if (startBlankBtn && startBlankBtn.hidden) {
        startBlankBtn.hidden = false;
      }
      syncPreviewVisibility();
    }
  });

  // Initialize!
  setItems(DEFAULTS.items);
  loadProfile();
  enhanceSelect(currencySel);
  enhanceSelect(langSel);
  enhanceSelect(stampSel);
  enhanceDateInput(issueDateEl);
  enhanceDateInput(dueDateEl);

  // Resume cross-template draft if navigated from History drawer
  try {
    const pendingResume = sessionStorage.getItem(RESUME_KEY);
    if (pendingResume) {
      sessionStorage.removeItem(RESUME_KEY);
      const snap = JSON.parse(pendingResume);
      if (snap) {
        applySnapshot(snap);
        hasUserEdits = true;
        if (snap._isDuplicate) {
          activeDraftId = null;
          activeDraftDocNumber = null;
          setDraftStatus(`Duplicated as #${snap.docNumber} · unsaved`, false);
        } else {
          activeDraftId = snap.id || null;
          activeDraftDocNumber = snap.docNumber || null;
          setDraftStatus(`Editing saved draft #${snap.docNumber}`, false);
        }
      }
    }
  } catch {}

  recalc();
  syncPreviewVisibility();
})();
