const fs = require('fs');
const path = require('path');
const { SITE, TEMPLATES, LANGUAGES } = fs.existsSync(path.join(__dirname, 'data', 'templates.js'))
  ? require('./data/templates')
  : require('./templates');

const DIST = path.join(__dirname, 'dist');
const ASSETS = fs.existsSync(path.join(__dirname, 'assets', 'styles.css'))
  ? path.join(__dirname, 'assets')
  : __dirname;
const BUILD_VER = Date.now().toString(36);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}
function writeOut(relPath, content) {
  const full = path.join(DIST, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content, 'utf8');
}
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="18" fill="#14532d"/>
  <rect x="16.5" y="16" width="9.5" height="32" rx="4.75" fill="#f7f5ef"/>
  <path d="M30.5 16H38.5C44.575 16 49 20.325 49 26.25C49 32.175 44.575 36.5 38.5 36.5H30.5V16Z" fill="#f7f5ef"/>
  <circle cx="35.25" cy="43.5" r="4.5" fill="#86efac"/>
</svg>`;

const TOP_NAV_SLUGS = [
  'quote-estimate-generator',
  'payment-receipt-generator',
  'commercial-invoice-generator',
  'proforma-invoice-generator',
  'purchase-order-generator',
  'timesheet-invoice-generator',
  'packing-slip-generator',
  'vat-invoice-generator',
];

function renderLayout({ title, description, canonicalPath, activeSlug, jsonLd, bodyHtml }) {
  const navTemplates = TOP_NAV_SLUGS.map((s) => TEMPLATES.find((t) => t.slug === s)).filter(Boolean);
  const navLinks = [
    `<a href="/" class="${activeSlug === '' ? 'active' : ''}">Invoice</a>`,
    ...navTemplates.map(
      (t) => `<a href="/${t.slug}/" class="${activeSlug === t.slug ? 'active' : ''}">${esc(t.shortName)}</a>`
    ),
    `<a href="/vat-rate-calculator/" class="${activeSlug === 'vat-rate-calculator' ? 'active' : ''}">Tax &amp; Rate Calc</a>`,
  ].join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${SITE.domain}${canonicalPath}" />
  <link rel="icon" href="/favicon.svg?v=${BUILD_VER}" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400;1,6..72,500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/styles.css?v=${BUILD_VER}" />
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body>
  <header class="top-nav">
    <div class="top-nav-inner">
      <a href="/" class="brand">
        <span class="brand-badge"><img src="/favicon.svg?v=${BUILD_VER}" alt="${esc(SITE.name)}" width="32" height="32" /></span>
        <span class="brand-wordmark">Invoice<em>Pilot</em></span>
      </a>
      <nav class="nav-links" aria-label="Document Types">${navLinks}</nav>
      <button type="button" class="nav-history-btn" id="open-history-btn" title="Saved local documents">
        <span>History</span>
        <span class="hist-count" id="hist-count">0</span>
      </button>
    </div>
  </header>

  <main class="page-wrap">${bodyHtml}</main>

  <!-- History Slide-Over Drawer -->
  <div class="drawer-backdrop" id="history-backdrop" hidden></div>
  <aside class="history-drawer" id="history-drawer" role="dialog" aria-modal="true" aria-labelledby="history-drawer-title" tabindex="-1" hidden>
    <div class="drawer-head">
      <div>
        <h3 id="history-drawer-title">Saved Documents</h3>
        <p>Stored 100% locally in your browser</p>
      </div>
      <button type="button" class="drawer-close" id="close-history-btn" aria-label="Close saved documents">×</button>
    </div>
    <div class="drawer-backup-bar">
      <div class="drawer-footer-btns">
        <button type="button" class="mini-btn drawer-backup-btn" id="export-json-btn">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>Export Backup</span>
        </button>
        <button type="button" class="mini-btn drawer-backup-btn" id="import-json-btn">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          <span>Restore Backup</span>
        </button>
        <input type="file" id="import-json-input" accept="application/json,.json" hidden />
      </div>
      <span class="drawer-footer-hint" id="backup-status-hint">Saves or restores your local archive as a .json file</span>
    </div>
    <div class="hist-undo-bar" id="hist-undo-bar" role="status" aria-live="polite" hidden>
      <div class="hist-undo-row">
        <span class="hist-undo-text" id="hist-undo-text">Deleted document</span>
        <button type="button" class="hist-undo-btn" id="hist-undo-btn">Undo</button>
      </div>
      <div class="hist-undo-track"><div class="hist-undo-progress" id="hist-undo-progress"></div></div>
    </div>
    <div class="history-list" id="history-list"></div>
  </aside>
  <div class="hist-undo-toast" id="hist-undo-toast" role="status" aria-live="polite" hidden>
    <span id="hist-toast-text">Deleted document</span>
    <button type="button" class="hist-undo-btn" id="hist-toast-undo-btn">Undo</button>
  </div>

  <!-- Handwritten E-Signature Modal -->
  <div class="modal-backdrop" id="sig-modal" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="sig-modal-title">
      <div class="modal-head">
        <h3 id="sig-modal-title">Draw Your Signature</h3>
        <button type="button" class="drawer-close" id="close-sig-btn" aria-label="Close">×</button>
      </div>
      <div class="sig-pad-wrap">
        <canvas id="sig-canvas" width="520" height="180"></canvas>
        <div class="sig-baseline"></div>
      </div>
      <div class="sig-controls">
        <div class="sig-inks">
          <span>Ink:</span>
          <button type="button" class="ink-dot active" data-ink="#111827" style="background:#111827" aria-label="Black ink"></button>
          <button type="button" class="ink-dot" data-ink="#1d4ed8" style="background:#1d4ed8" aria-label="Navy ink"></button>
          <button type="button" class="ink-dot" data-ink="#14532d" style="background:#14532d" aria-label="Forest ink"></button>
        </div>
        <div class="sig-actions">
          <button type="button" class="mini-btn" id="clear-sig-canvas">Clear</button>
          <button type="button" class="btn-apply-sig" id="apply-sig-btn">Apply to Document</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Start Blank Safety Confirmation Modal -->
  <div class="modal-backdrop" id="blank-confirm-modal" hidden>
    <div class="modal-card confirm-card" role="dialog" aria-modal="true" aria-labelledby="blank-confirm-title">
      <div class="modal-head">
        <div class="confirm-head-left">
          <span class="confirm-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </span>
          <h3 id="blank-confirm-title">Clear current edits?</h3>
        </div>
        <button type="button" class="drawer-close" id="close-blank-confirm-btn" aria-label="Close">×</button>
      </div>
      <p class="confirm-desc">
        You have unsaved edits on this document. Starting blank will clear the current client, line items, and notes—while keeping your date, invoice number, currency, saved company profile, and History archive intact.
      </p>
      <div class="confirm-actions">
        <button type="button" class="confirm-cancel-btn" id="cancel-blank-btn">Keep Editing</button>
        <button type="button" class="confirm-danger-btn" id="confirm-blank-btn">Yes, Start Blank</button>
      </div>
    </div>
  </div>

  <footer class="site-footer">
    <div>© ${SITE.year} ${esc(SITE.name)} · Free Browser Document Suite · 100% Local &amp; Private · Zero Watermark</div>
    <div class="footer-links">
      <a href="/">Invoice</a>
      ${navTemplates.map((t) => `<a href="/${t.slug}/">${esc(t.shortName)}</a>`).join('')}
      <a href="/vat-rate-calculator/">Tax &amp; Rate Calc</a>
    </div>
  </footer>

  <script id="lang-dict" type="application/json">${JSON.stringify(LANGUAGES)}</script>
  <script src="/assets/qr.js?v=${BUILD_VER}" defer></script>
  <script src="/assets/app.js?v=${BUILD_VER}" defer></script>
  <!-- Cloudflare Web Analytics -->
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "02ad493138164a958e1698196bff8fcf"}'></script>
  <!-- End Cloudflare Web Analytics -->
</body>
</html>`;
}

function renderPaperWorkspace(t) {
  const d = t.defaults;
  const mode = t.mode || 'standard';
  const swatches = ['#14532d', '#1c1917', '#1e3a8a', '#0f766e', '#9a3412', '#881337'];
  const showTrade = mode === 'commercial';
  const isPacking = mode === 'packing';
  const isTimesheet = mode === 'timesheet';
  const isPO = mode === 'po';
  const isConvertible = mode === 'quote' || t.id === 'proforma';

  const fromLabel = isPO ? 'Buyer / Ordered By' : 'From';
  const toLabel = isPO ? 'Vendor / Supplier' : isPacking ? 'Ship To' : 'Bill To';

  const thItem = isTimesheet ? 'Date & Task Description' : isPacking ? 'SKU & Item Description' : 'Description';
  const thQty = isTimesheet ? 'Hours' : isPacking ? 'Ordered' : 'Qty';
  const thRate = isTimesheet ? 'Hourly Rate' : isPacking ? 'Shipped' : 'Rate';
  const thAmt = isPacking ? 'Weight (kg)' : 'Amount';

  const trade = d.trade || { incoterms: 'DDP', origin: 'United States', reason: 'Commercial Sale', weight: '10 kg · 1 Box' };

  return `
    <div class="workspace" data-mode="${esc(mode)}">
      <!-- Left Column: Paper Mode Bar + Direct-on-Paper Editable A4 Sheet -->
      <div class="sheet-col" id="sheet-col">
        <div class="sheet-mode-bar" role="toolbar" aria-label="Document editor mode and sample controls">
          <div class="mode-switch" id="mode-switch" role="radiogroup" aria-label="Editor Mode">
            <span class="mode-slider" aria-hidden="true"></span>
            <button type="button" class="mode-tab active" id="mode-edit-btn" role="radio" aria-checked="true" data-mode="edit">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              <span>Edit</span>
            </button>
            <button type="button" class="mode-tab" id="mode-preview-btn" role="radio" aria-checked="false" data-mode="preview">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>Preview</span>
            </button>
          </div>
          <div class="sample-bar" id="sample-bar">
            <span class="sample-status" id="sample-status">Sample data prefilled</span>
            <button type="button" class="sample-action-btn" id="start-blank-btn">Start blank</button>
            <button type="button" class="sample-action-btn is-subtle" id="restore-sample-btn" hidden>Restore sample</button>
          </div>
          <div class="preview-badge" id="preview-badge" hidden>
            <span class="preview-badge-dot" aria-hidden="true"></span>
            <span>A4 Paper Preview · Ready to export PDF</span>
          </div>
        </div>

      <section class="invoice-sheet theme-swiss" id="invoice-sheet" aria-label="Editable Document Sheet">
        <!-- Optional Ink Stamp -->
        <div class="doc-stamp" id="doc-stamp" hidden>PAID</div>

        <div class="sheet-top">
          <div class="logo-box" id="logo-box" title="Click to add your company logo">
            <input type="file" id="logo-input" accept="image/*" hidden />
            <img id="logo-img" alt="Company Logo" />
            <div class="logo-placeholder">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <strong>+ Add Your Logo</strong>
              <span>PNG, JPG or SVG</span>
            </div>
            <button type="button" class="logo-remove" id="logo-remove" title="Remove logo" hidden>×</button>
          </div>

          <div class="doc-title-col">
            <input id="doc-title" class="ghost-inp doc-title-inp" type="text" value="${esc(d.docTitle)}" aria-label="Document Title" />
            <div class="doc-num-wrap">
              <span class="doc-num-prefix">#</span>
              <input id="doc-number" class="doc-num-inp" type="text" value="${esc(d.docNumber)}" aria-label="Document Number" />
            </div>
          </div>
        </div>

        <div class="sheet-mid">
          <div>
            <div class="party-block">
              <label class="party-lbl" id="lbl-from" for="from-text">${fromLabel}</label>
              <textarea id="from-text" class="paper-txt">${esc(d.from)}</textarea>
            </div>
            <div class="party-block" style="margin-bottom:0">
              <label class="party-lbl" id="lbl-to" for="to-text">${toLabel}</label>
              <textarea id="to-text" class="paper-txt">${esc(d.to)}</textarea>
            </div>
          </div>

          <div class="meta-rows">
            <div class="meta-row">
              <label id="lbl-date" for="issue-date">Date</label>
              <input id="issue-date" class="paper-inp" type="date" />
            </div>
            <div class="meta-row">
              <label id="lbl-due" for="due-date">${isPacking ? 'Ship Date' : 'Due Date'}</label>
              <input id="due-date" class="paper-inp" type="date" />
            </div>
            <div class="meta-row meta-row-po" id="meta-row-po">
              <label id="lbl-po" for="po-number">${isPO ? 'Ref / Dept' : 'PO Number'}</label>
              <input id="po-number" class="paper-inp" type="text" placeholder="Optional" />
            </div>
            ${!isPacking ? `
            <div class="meta-balance-box">
              <span id="lbl-balance-top">Balance Due</span>
              <strong id="out-balance-top">$0.00</strong>
            </div>` : `
            <div class="meta-balance-box">
              <span>Total Shipped</span>
              <strong id="out-units-top">0 units</strong>
            </div>`}
          </div>
        </div>

        ${showTrade ? `
        <div class="trade-strip" id="trade-strip">
          <div class="trade-cell">
            <label for="trade-incoterms">Incoterms</label>
            <input id="trade-incoterms" type="text" value="${esc(trade.incoterms)}" />
          </div>
          <div class="trade-cell">
            <label for="trade-origin">Country of Origin</label>
            <input id="trade-origin" type="text" value="${esc(trade.origin)}" />
          </div>
          <div class="trade-cell">
            <label for="trade-reason">Reason for Export</label>
            <input id="trade-reason" type="text" value="${esc(trade.reason)}" />
          </div>
          <div class="trade-cell">
            <label for="trade-weight">Gross Weight &amp; Packages</label>
            <input id="trade-weight" type="text" value="${esc(trade.weight)}" />
          </div>
        </div>` : ''}

        <!-- Editable Line Items Table -->
        <table class="items-table">
          <thead>
            <tr>
              <th class="col-item" id="th-item">${thItem}</th>
              <th class="col-qty" id="th-qty">${thQty}</th>
              <th class="col-rate" id="th-rate">${thRate}</th>
              <th class="col-amt" id="th-amt">${thAmt}</th>
              <th class="col-del"></th>
            </tr>
          </thead>
          <tbody id="items-body"></tbody>
        </table>

        <button type="button" class="add-line-btn" id="add-item-btn">+ Add Line Item</button>

        <!-- Bottom Balanced Split: Notes + Signature + QR (Left) | Totals Summary (Right) -->
        <div class="sheet-bottom">
          <div class="bottom-left-col">
            <div class="notes-col">
              <label class="party-lbl" id="lbl-notes" for="notes-text">Notes &amp; Payment Instructions</label>
              <textarea id="notes-text" class="paper-txt">${esc(d.notes)}</textarea>
            </div>

            <div class="left-extras-row">
              <!-- Handwritten E-Signature Card on Left Bottom (Balances Totals on Right) -->
              <div class="sig-paper-block" id="sig-paper-block">
                <div class="sig-img-stage" id="sig-img-stage">
                  <img id="sig-img" alt="Authorized Signature" hidden />
                  <button type="button" class="sig-add-trigger" id="sig-paper-trigger">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>
                    <span>+ Add Signature</span>
                  </button>
                </div>
                <div class="sig-line"></div>
                <input id="sig-label-inp" class="sig-label-inp" type="text" value="Authorized Signature" aria-label="Signature label" />
              </div>

              <!-- Live Offline Scannable Payment QR Box -->
              <div class="qr-box" id="qr-box" hidden>
                <canvas id="qr-canvas" width="108" height="108"></canvas>
                <div class="qr-meta">
                  <strong id="lbl-qr-title">Scan to Pay Online</strong>
                  <span id="qr-url-display"></span>
                </div>
              </div>
            </div>
          </div>

          <div class="bottom-right-col">
            ${!isPacking ? `
            <div class="totals-col">
              ${isTimesheet ? `
              <div class="tot-row hours-row">
                <span>Total Hours Worked</span>
                <strong id="out-total-hours">0.0 hrs</strong>
              </div>` : ''}
              <div class="tot-row">
                <span id="lbl-subtotal">Subtotal</span>
                <span class="tot-val" id="out-subtotal">$0.00</span>
              </div>

              <div class="tot-row" id="row-discount" ${d.discount ? '' : 'hidden'}>
                <span id="lbl-discount">Discount (%)</span>
                <div class="tot-input-wrap">
                  <input id="discount-rate" type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${d.discount || 0}" />
                  <span>%</span>
                </div>
              </div>

              <div class="tot-row" id="row-tax" ${d.taxRate ? '' : 'hidden'}>
                <span id="lbl-tax">Tax / VAT (%)</span>
                <div class="tot-input-wrap">
                  <input id="tax-rate" type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${d.taxRate || 0}" />
                  <span>%</span>
                </div>
              </div>

              <div class="tot-row" id="row-shipping" ${d.shipping ? '' : 'hidden'}>
                <span id="lbl-shipping">Shipping</span>
                <div class="tot-input-wrap">
                  <span class="cur-sym">${esc(d.currency || '$')}</span>
                  <input id="shipping-val" type="number" inputmode="decimal" min="0" step="1" value="${d.shipping || 0}" />
                </div>
              </div>

              <div class="tot-toggles">
                <button type="button" class="tot-toggle-chip" id="toggle-discount" ${d.discount ? 'hidden' : ''}>+ Discount</button>
                <button type="button" class="tot-toggle-chip" id="toggle-tax" ${d.taxRate ? 'hidden' : ''}>+ Tax</button>
                <button type="button" class="tot-toggle-chip" id="toggle-shipping" ${d.shipping ? 'hidden' : ''}>+ Shipping</button>
              </div>

              <div class="tot-row grand">
                <span id="lbl-total">Total</span>
                <span class="tot-val" id="out-total">$0.00</span>
              </div>

              <div class="tot-row tot-row-paid" id="row-paid">
                <span id="lbl-paid">Amount Paid</span>
                <div class="tot-input-wrap">
                  <span class="cur-sym">${esc(d.currency || '$')}</span>
                  <input id="amount-paid" type="number" inputmode="decimal" min="0" step="1" value="${d.amountPaid || 0}" />
                </div>
              </div>

              <div class="tot-row balance-row">
                <span id="lbl-balance">Balance Due</span>
                <span class="tot-val" id="out-balance">$0.00</span>
              </div>
            </div>` : `
            <div class="totals-col">
              <div class="tot-row">
                <span>Total Units Ordered</span>
                <span class="tot-val" id="out-qty-ordered">0</span>
              </div>
              <div class="tot-row">
                <span>Total Units Shipped</span>
                <span class="tot-val" id="out-qty-shipped">0</span>
              </div>
              <div class="tot-row grand">
                <span>Total Weight</span>
                <span class="tot-val" id="out-weight-total">0.0 kg</span>
              </div>
            </div>`}
          </div>
        </div>
      </section>
      </div>

      <!-- Right: Sticky SaaS Action & Customization Sidebar -->
      <aside class="action-sidebar" aria-label="Document Controls">
        <button type="button" class="btn-download" id="download-pdf-btn">
          <span>↓</span> Download PDF
        </button>

        <div class="side-quick-row">
          <button type="button" class="btn-side-soft" id="save-history-btn">Save Draft</button>
          <button type="button" class="btn-side-soft" id="next-num-btn">+ Next #</button>
        </div>

        ${isConvertible ? `
        <button type="button" class="btn-convert-inv" id="convert-invoice-btn">
          Convert to Formal Invoice →
        </button>` : ''}

        <div class="side-card">
          <div class="side-group">
            <label class="side-label">Paper Theme</label>
            <div class="theme-pills" id="theme-pills">
              <button type="button" class="theme-pill active" data-theme="theme-swiss">Swiss</button>
              <button type="button" class="theme-pill" data-theme="theme-executive">Blue</button>
              <button type="button" class="theme-pill" data-theme="theme-noir">Noir</button>
            </div>
          </div>

          <div class="side-group">
            <label class="side-label">Accent Color</label>
            <div class="swatch-row" id="swatch-row">
              ${swatches.map((hex, i) => `<button type="button" class="swatch${i === 0 ? ' active' : ''}" data-color="${hex}" style="background:${hex}" aria-label="Accent color ${hex}"></button>`).join('')}
            </div>
          </div>

          ${!isPacking ? `
          <div class="side-group side-row-2">
            <div>
              <label class="side-label" for="currency-select">Currency</label>
              <select id="currency-select" class="side-select">
                <option value="$" ${d.currency === '$' ? 'selected' : ''}>$ USD</option>
                <option value="€" ${d.currency === '€' ? 'selected' : ''}>€ EUR</option>
                <option value="£" ${d.currency === '£' ? 'selected' : ''}>£ GBP</option>
                <option value="C$" ${d.currency === 'C$' ? 'selected' : ''}>C$ CAD</option>
                <option value="A$" ${d.currency === 'A$' ? 'selected' : ''}>A$ AUD</option>
                <option value="¥" ${d.currency === '¥' ? 'selected' : ''}>¥ JPY/CNY</option>
                <option value="CHF " ${d.currency === 'CHF ' ? 'selected' : ''}>CHF</option>
                <option value="₹" ${d.currency === '₹' ? 'selected' : ''}>₹ INR</option>
              </select>
            </div>
            <div>
              <label class="side-label" for="lang-select">Language</label>
              <select id="lang-select" class="side-select">
                <option value="en" selected>English</option>
                <option value="de">Deutsch</option>
                <option value="fr">Français</option>
                <option value="es">Español</option>
                <option value="ja">日本語</option>
                <option value="zh">简体中文</option>
              </select>
            </div>
          </div>` : `
          <div class="side-group">
            <label class="side-label" for="lang-select">Language</label>
            <select id="lang-select" class="side-select">
              <option value="en" selected>English</option>
              <option value="de">Deutsch</option>
              <option value="fr">Français</option>
              <option value="es">Español</option>
              <option value="ja">日本語</option>
              <option value="zh">简体中文</option>
            </select>
          </div>`}

          <div class="side-group">
            <label class="side-label" for="stamp-select">Ink Stamp</label>
            <select id="stamp-select" class="side-select">
              <option value="" ${!d.stamp ? 'selected' : ''}>No Stamp</option>
              <option value="PAID" ${d.stamp === 'PAID' ? 'selected' : ''}>PAID (Green)</option>
              <option value="APPROVED" ${d.stamp === 'APPROVED' ? 'selected' : ''}>APPROVED (Navy)</option>
              <option value="DRAFT" ${d.stamp === 'DRAFT' ? 'selected' : ''}>DRAFT (Slate)</option>
              <option value="URGENT" ${d.stamp === 'URGENT' ? 'selected' : ''}>URGENT (Red)</option>
            </select>
          </div>

          <div class="side-group">
            <label class="side-label">E-Signature</label>
            <div class="side-quick-row">
              <button type="button" class="btn-side-soft" id="open-sig-btn">Draw Signature</button>
              <button type="button" class="btn-side-soft" id="clear-sig-btn">Clear</button>
            </div>
          </div>

          ${!isPacking ? `
          <div class="side-group">
            <div class="side-label-row">
              <label class="side-label" for="qr-url-input">Payment QR Link</label>
              <button type="button" class="side-tiny-link" id="demo-qr-btn">Try Demo</button>
            </div>
            <input id="qr-url-input" class="side-input" type="url" placeholder="https://paypal.me/you or Stripe link" />
          </div>` : ''}

          <div class="side-divider"></div>

          <div class="side-group" style="margin-bottom:0">
            <button type="button" class="btn-save-default" id="save-defaults-btn">Save My Company Info</button>
            <button type="button" class="btn-reset-link" id="reset-defaults-btn">Reset to Template Default</button>
          </div>
        </div>

        <div class="side-note">
          <strong>100% Local &amp; Private</strong><br />
          Zero signup, zero watermark, vector PDF print. All logos, signatures, and saved drafts stay inside your browser.
        </div>
      </aside>
    </div>

    <!-- Mobile Sticky Bottom Download Bar -->
    <div class="mobile-bottom-bar" id="mobile-bottom-bar">
      <div>
        <span class="mbb-lbl">${isPacking ? 'Shipped' : 'Balance Due'}</span>
        <strong class="mbb-val" id="mbb-val">$0.00</strong>
      </div>
      <button type="button" class="mbb-btn" id="mbb-download-btn">↓ Download PDF</button>
    </div>

    <script id="template-defaults" type="application/json">${JSON.stringify({
      id: t.id,
      mode,
      templateName: t.h1.replace(/^Free\s+/i, '').replace(/\s+Generator.*$/i, ''),
      templateSlug: t.slug,
      templateColor: t.color,
      ...d,
    })}</script>
  `;
}

const TEMPLATE_VISUALS = {
  freelance: {
    bg: '#ecfdf5',
    tag: '$2,940',
    stamp: '',
    extra: '<div class="mp-qr"></div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>',
  },
  quote: {
    bg: '#f0fdfa',
    tag: 'ESTIMATE',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#ccfbf1;color:#0f766e">→ Invoice</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/></svg>',
  },
  receipt: {
    bg: '#f0fdf4',
    tag: '$0 DUE',
    stamp: '<div class="mp-stamp mp-stamp-paid">PAID</div>',
    extra: '',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  },
  commercial: {
    bg: '#eff6ff',
    tag: 'HS · DDP',
    stamp: '',
    extra: '<div class="mp-trade-bar"><span>DDP</span><span>CN</span><span>42kg</span></div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  },
  proforma: {
    bg: '#f1f5f9',
    tag: '50% DEP',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#e2e8f0;color:#0f172a">PRE-SALE</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="13" y2="13"/></svg>',
  },
  po: {
    bg: '#f3f4f6',
    tag: 'PO #309',
    stamp: '<div class="mp-stamp mp-stamp-app">APPROVED</div>',
    extra: '',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>',
  },
  timesheet: {
    bg: '#eef2ff',
    tag: '34.0 HRS',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#e0e7ff;color:#3730a3">⏱ Auto Sum</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  },
  packing: {
    bg: '#fffbeb',
    tag: '6 UNITS',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#fef3c7;color:#92400e">Qty Only</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  },
  vat: {
    bg: '#eff6ff',
    tag: 'VAT 20%',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#dbeafe;color:#1e3a8a">£ / € Tax ID</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
  },
  contractor: {
    bg: '#f1f5f9',
    tag: '1099 JOB',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#e2e8f0;color:#334155">Labor + Mat</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  },
  creator: {
    bg: '#fff1f2',
    tag: '90D RIGHTS',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#ffe4e6;color:#be123c">UGC Deal</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
  },
  consulting: {
    bg: '#f5f5f4',
    tag: '$5,700',
    stamp: '',
    extra: '<div class="mp-pill" style="background:#1c1917;color:#f4f1ea">Retainer</div>',
    icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  },
};

function renderTemplateDirectory() {
  return `
    <section class="seo-section">
      <div class="seo-sec-head">
        <div>
          <h2>All 12 Free Business Document Templates (${SITE.year})</h2>
          <p class="dir-sub">Every template shares your saved company logo, signature, and local history—switch document types in one click.</p>
        </div>
      </div>
      <div class="dir-grid">
        ${TEMPLATES.map((t) => {
          const v = TEMPLATE_VISUALS[t.id] || TEMPLATE_VISUALS.freelance;
          return `
          <a href="/${t.slug}/" class="dir-card" style="--tpl-color:${t.color};--tpl-bg:${v.bg}">
            <div class="dir-preview-stage">
              <div class="mini-paper">
                <div class="mp-bar"></div>
                <div class="mp-top">
                  <span class="mp-logo-dot"></span>
                  <span class="mp-doc-lbl">${esc(t.docLabel)}</span>
                </div>
                ${v.extra}
                <div class="mp-lines">
                  <span style="width:82%"></span>
                  <span style="width:64%"></span>
                </div>
                <div class="mp-foot">
                  <span class="mp-tag">${esc(v.tag)}</span>
                </div>
                ${v.stamp}
              </div>
            </div>
            <div class="dir-body">
              <div class="dir-card-top">
                <span class="dir-icon-wrap">${v.icon}</span>
                <span class="dir-badge">${esc(t.badge)}</span>
              </div>
              <strong>${esc(t.h1)}</strong>
              <span>${esc(t.subtitle)}</span>
              <div class="dir-foot-link">Use template <span>→</span></div>
            </div>
          </a>`;
        }).join('')}
      </div>
    </section>
  `;
}

function renderTemplateGuide(t) {
  const byId = Object.fromEntries(TEMPLATES.map((item) => [item.id, item]));
  const relatedTemplates = (t.relatedIds || [])
    .map((id) => byId[id])
    .filter(Boolean);
  const fieldsHtml = (t.keyFields || [])
    .map((item) => `<li>${esc(item)}</li>`)
    .join('');

  return `
    <section class="seo-section doc-guide-section" aria-label="Document Checklist and Related Templates">
      <div class="doc-guide-grid">
        <div class="doc-guide-card">
          <span class="doc-guide-eyebrow">${esc(t.category)} Document Guide</span>
          <h2>When to Use a ${esc(t.shortName)} Template</h2>
          <p class="doc-guide-desc">${esc(t.whenToUse || t.subtitle)}</p>
          ${fieldsHtml ? `<h3>Key Fields Included</h3><ul class="doc-checklist">${fieldsHtml}</ul>` : ''}
        </div>
        <div class="doc-guide-card">
          <span class="doc-guide-eyebrow">Connected Workflow</span>
          <h2>Related Templates &amp; Tools</h2>
          <p class="doc-guide-desc">Your saved logo, signature, and History follow you seamlessly across every InvoicePilot template.</p>
          <div class="related-strip-list">
            ${relatedTemplates
              .map(
                (rel) => `
              <a class="related-strip-item" href="/${rel.slug}/">
                <span><strong>${esc(rel.h1)}</strong><small>${esc(rel.badge)}</small></span>
                <span aria-hidden="true">→</span>
              </a>`
              )
              .join('')}
            <a class="related-strip-item" href="/vat-rate-calculator/">
              <span><strong>VAT / GST &amp; Hourly Rate Calculator</strong><small>Tax &amp; Pricing</small></span>
              <span aria-hidden="true">→</span>
            </a>
            <a class="related-strip-item related-strip-all" href="/">
              <span><strong>Browse All 12 Document Templates</strong><small>InvoicePilot Home</small></span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderFaqs(t) {
  return `
    <section class="seo-section">
      <h2>Frequently Asked Questions</h2>
      ${t.faqs
        .map(
          (f) => `
        <details class="faq-item" open>
          <summary>${esc(f.q)}</summary>
          <p>${esc(f.a)}</p>
        </details>`
        )
        .join('')}
    </section>
  `;
}

function buildHomeAndTemplates() {
  const defaultTpl = TEMPLATES[0];

  // Homepage with Warm Human Editorial Hero + Direct-on-Paper Workspace + Story Section
  const homeBody = `
    <section class="editorial-hero" aria-label="InvoicePilot Editorial Introduction">
      <div class="eh-left">
        <div class="eh-left-top">
          <span class="eh-kicker">Independent Billing Suite · ${SITE.year}</span>
          <h1>Send invoices that feel as <mark class="hl-butter">thoughtful</mark> as your work.</h1>
          <div class="eh-privacy-note">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
            <span><strong>Never uploaded to any server:</strong> Your client details, logo, signature &amp; invoice history stay 100% private on your own device.</span>
          </div>
        </div>
        <div class="eh-actions">
          <div class="eh-mini-stats">
            <div class="eh-stat-free"><strong>$0</strong><span>100% Free Forever</span></div>
            <div class="eh-stat-item"><strong>12</strong><span>Doc Templates</span></div>
            <div class="eh-stat-item"><strong>100%</strong><span>Local Privacy</span></div>
          </div>
        </div>
      </div>

      <div class="eh-right">
        <div class="eh-photo-card">
          <img src="/assets/hero-founder.jpg?v=${BUILD_VER}" alt="Independent studio founder reviewing a clean paper invoice in morning sunlight" />
          <div class="eh-float-pill">
            <span class="eh-dot"></span>
            <span>Invoice #014 · <strong>$2,940</strong></span>
          </div>
          <div class="eh-float-butter">
            <strong>60s PDF</strong>
            <span>E-Signature &amp; Payment QR ready</span>
          </div>
        </div>
      </div>
    </section>

    ${renderPaperWorkspace(defaultTpl)}
    ${renderTemplateDirectory('')}

    <!-- Warm Human Manifesto & Story Block (Gentiva Editorial Inspiration) -->
    <section class="editorial-manifesto">
      <blockquote>
        Built for independent work—<mark class="hl-butter">effortless, private, and human.</mark>
      </blockquote>

      <div class="story-split">
        <div class="story-photo-wrap">
          <img src="/assets/studio-warmth.jpg?v=${BUILD_VER}" alt="Two small studio founders collaborating warmly over coffee and laptop" />
        </div>
        <div class="story-copy">
          <h3>Zero bloat. Just clean billing.</h3>
          <p>No signups, paywalls, or watermarks—your logo, signature, and history stay locally in your browser.</p>
          <div class="story-stats">
            <div class="story-stat-box">
              <strong>60 sec</strong>
              <span>Signed vector PDF</span>
            </div>
            <div class="story-stat-box">
              <strong>0 bytes</strong>
              <span>Uploaded to servers</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    ${renderFaqs(defaultTpl)}
  `;

  writeOut(
    'index.html',
    renderLayout({
      title: `Free Invoice, Quote & Receipt Generator (${SITE.year}) — Instant PDF | ${SITE.name}`,
      description: SITE.description,
      canonicalPath: '/',
      activeSlug: '',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: SITE.name,
        url: `${SITE.domain}/`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      bodyHtml: homeBody,
    })
  );

  // All 12 Template Pages (each with unique guide, checklist, semantic links & rich Schema)
  TEMPLATES.forEach((t) => {
    const body = `
      <div class="page-head">
        <div class="page-head-left">
          <h1>${esc(t.h1)}</h1>
          <p>${esc(t.subtitle)}</p>
        </div>
        <div class="page-head-badges">
          <span>✓ ${esc(t.badge)}</span>
          <span>✓ Zero Watermark</span>
          <span class="badge-privacy">🔒 Never Uploaded · 100% Local</span>
        </div>
      </div>
      ${renderPaperWorkspace(t)}
      ${renderTemplateGuide(t)}
      ${renderFaqs(t)}
    `;
    writeOut(
      `${t.slug}/index.html`,
      renderLayout({
        title: `${t.title} | ${SITE.name}`,
        description: t.metaDescription,
        canonicalPath: `/${t.slug}/`,
        activeSlug: t.slug,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: t.h1,
            url: `${SITE.domain}/${t.slug}/`,
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'InvoicePilot Home', item: `${SITE.domain}/` },
              { '@type': 'ListItem', position: 2, name: t.h1, item: `${SITE.domain}/${t.slug}/` },
            ],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: t.faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
        bodyHtml: body,
      })
    );
  });
}

function buildCalculatorsPage() {
  const body = `
    <div class="page-head">
      <div class="page-head-left">
        <h1>Free VAT / Sales Tax &amp; Freelance Rate Calculators</h1>
        <p>Calculate inclusive/exclusive VAT or GST in seconds, or price your freelance hourly &amp; day rate—then jump straight into an invoice.</p>
      </div>
      <div class="page-head-badges">
        <span>✓ UK · EU · AU · US</span>
        <span>✓ Instant Math</span>
      </div>
    </div>

    <div class="calc-suite-grid">
      <!-- VAT / GST Calculator -->
      <section class="calc-card">
        <div class="calc-card-head">
          <h2>VAT / GST &amp; Sales Tax Calculator</h2>
          <span class="dir-badge">Add or Remove Tax</span>
        </div>

        <div class="calc-presets" id="vat-presets">
          <button type="button" class="calc-chip active" data-rate="20">UK 20%</button>
          <button type="button" class="calc-chip" data-rate="19">DE 19%</button>
          <button type="button" class="calc-chip" data-rate="10">AU 10%</button>
          <button type="button" class="calc-chip" data-rate="5">CA 5%</button>
          <button type="button" class="calc-chip" data-rate="8.25">US 8.25%</button>
        </div>

        <div class="calc-mode-tabs">
          <button type="button" class="calc-tab active" data-vatmode="add">Add Tax (Net → Gross)</button>
          <button type="button" class="calc-tab" data-vatmode="remove">Remove Tax (Gross → Net)</button>
        </div>

        <div class="calc-field-row">
          <div>
            <label for="vat-amount">Amount ($ / £ / €)</label>
            <input id="vat-amount" type="number" inputmode="decimal" value="1000" min="0" step="10" />
          </div>
          <div>
            <label for="vat-rate">Tax Rate (%)</label>
            <input id="vat-rate" type="number" inputmode="decimal" value="20" min="0" max="100" step="0.25" />
          </div>
        </div>

        <div class="calc-results-box">
          <div class="calc-res-row"><span>Net Amount (Excl. Tax)</span><strong id="vat-out-net">$1,000.00</strong></div>
          <div class="calc-res-row"><span>Tax / VAT Amount</span><strong id="vat-out-tax">$200.00</strong></div>
          <div class="calc-res-row grand"><span>Gross Total (Incl. Tax)</span><strong id="vat-out-gross">$1,200.00</strong></div>
        </div>

        <a href="/vat-invoice-generator/" class="btn-download" style="margin-top:16px;text-decoration:none">Create VAT Invoice →</a>
      </section>

      <!-- Freelance Hourly Rate Calculator -->
      <section class="calc-card">
        <div class="calc-card-head">
          <h2>Freelance Hourly &amp; Day Rate Calculator</h2>
          <span class="dir-badge">2026 Pricing</span>
        </div>

        <div class="calc-field-row">
          <div>
            <label for="hr-income">Target Annual Income ($)</label>
            <input id="hr-income" type="number" inputmode="decimal" value="95000" min="0" step="1000" />
          </div>
          <div>
            <label for="hr-expenses">Annual Expenses ($)</label>
            <input id="hr-expenses" type="number" inputmode="decimal" value="12000" min="0" step="500" />
          </div>
        </div>

        <div class="calc-field-row">
          <div>
            <label for="hr-hours">Billable Hours / Week</label>
            <input id="hr-hours" type="number" inputmode="decimal" value="28" min="1" max="80" step="1" />
          </div>
          <div>
            <label for="hr-weeks">Working Weeks / Year</label>
            <input id="hr-weeks" type="number" inputmode="decimal" value="46" min="1" max="52" step="1" />
          </div>
        </div>

        <div class="calc-results-box">
          <div class="calc-res-row grand"><span>Recommended Hourly Rate</span><strong id="hr-out-hour">$83.07 / hr</strong></div>
          <div class="calc-res-row"><span>Suggested Day Rate (8h)</span><strong id="hr-out-day">$665 / day</strong></div>
          <div class="calc-res-row"><span>Monthly Revenue Target</span><strong id="hr-out-month">$8,917 / mo</strong></div>
        </div>

        <a href="/timesheet-invoice-generator/" class="btn-download" style="margin-top:16px;text-decoration:none">Bill This Rate in Timesheet →</a>
      </section>
    </div>

    <section class="seo-section doc-guide-section">
      <div class="doc-guide-grid">
        <div class="doc-guide-card">
          <span class="doc-guide-eyebrow">Tax &amp; Rate Formulas</span>
          <h2>Add vs. Remove VAT / GST Explained</h2>
          <p class="doc-guide-desc">To <strong>add VAT</strong> to a net price, multiply by <code>1 + rate</code> (e.g. £100 × 1.20 = £120). To <strong>remove VAT</strong> from a tax-inclusive total, divide by <code>1 + rate</code> (£120 ÷ 1.20 = £100 net, £20 tax).</p>
          <h3>Common Regional Standard Rates</h3>
          <ul class="doc-checklist">
            <li>United Kingdom VAT: 20% standard (5% reduced)</li>
            <li>Germany VAT (MwSt): 19% standard · France TVA: 20%</li>
            <li>Australia GST: 10% · Canada federal GST: 5%</li>
          </ul>
        </div>
        <div class="doc-guide-card">
          <span class="doc-guide-eyebrow">Next Step</span>
          <h2>Turn Your Rate into an Invoice</h2>
          <p class="doc-guide-desc">Once you know your tax split or target hourly rate, open the matching template pre-configured for tax or time tracking.</p>
          <div class="related-strip-list">
            <a class="related-strip-item" href="/vat-invoice-generator/">
              <span><strong>Free VAT / GST Tax Invoice Generator</strong><small>UK / EU / AU</small></span>
              <span aria-hidden="true">→</span>
            </a>
            <a class="related-strip-item" href="/timesheet-invoice-generator/">
              <span><strong>Hourly Timesheet &amp; Invoice Generator</strong><small>Auto Hours</small></span>
              <span aria-hidden="true">→</span>
            </a>
            <a class="related-strip-item related-strip-all" href="/">
              <span><strong>Browse All 12 Document Templates</strong><small>InvoicePilot Home</small></span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;

  writeOut(
    'vat-rate-calculator/index.html',
    renderLayout({
      title: `Free VAT / Sales Tax & Freelance Hourly Rate Calculator (${SITE.year}) | ${SITE.name}`,
      description:
        'Add or remove VAT/GST/sales tax instantly and calculate your ideal freelance hourly and day rate based on annual income goals and billable hours.',
      canonicalPath: '/vat-rate-calculator/',
      activeSlug: 'vat-rate-calculator',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Free VAT / Sales Tax & Freelance Hourly Rate Calculator',
          url: `${SITE.domain}/vat-rate-calculator/`,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'InvoicePilot Home', item: `${SITE.domain}/` },
            { '@type': 'ListItem', position: 2, name: 'Tax & Rate Calculator', item: `${SITE.domain}/vat-rate-calculator/` },
          ],
        },
      ],
      bodyHtml: body,
    })
  );
}

function buildSitemapAndAssets() {
  writeOut('favicon.svg', FAVICON_SVG);
  writeOut('assets/styles.css', fs.readFileSync(path.join(ASSETS, 'styles.css'), 'utf8'));
  writeOut('assets/qr.js', fs.readFileSync(path.join(ASSETS, 'qr.js'), 'utf8'));
  writeOut('assets/app.js', fs.readFileSync(path.join(ASSETS, 'app.js'), 'utf8'));
  for (const img of ['hero-founder.jpg', 'studio-warmth.jpg']) {
    const src = path.join(ASSETS, img);
    if (fs.existsSync(src)) {
      ensureDir(path.join(DIST, 'assets'));
      fs.copyFileSync(src, path.join(DIST, 'assets', img));
    }
  }

  const urls = [
    `${SITE.domain}/`,
    ...TEMPLATES.map((t) => `${SITE.domain}/${t.slug}/`),
    `${SITE.domain}/vat-rate-calculator/`,
  ];
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n') +
    `\n</urlset>\n`;
  writeOut('sitemap.xml', xml);
  writeOut('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE.domain}/sitemap.xml\n`);
  writeOut('ads.txt', `google.com, pub-8390624930424307, DIRECT, f08c47fec0942fa0\n`);
}

fs.rmSync(DIST, { recursive: true, force: true });
ensureDir(DIST);
buildHomeAndTemplates();
buildCalculatorsPage();
buildSitemapAndAssets();
console.log(`Built InvoicePilot Suite (${TEMPLATES.length + 2} pages) into ${DIST}`);
