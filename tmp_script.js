
'use strict';

/* ─── STATE ─── */
let currentUser = { name:'Demo User', email:'demo@company.com', initials:'DU' };
let uploadedFile = null;
let extractedJSON = null;
let isDark = true;

/* ─── PAGE NAVIGATION ─── */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function showAuth(tab) {
  showPage('page-auth');
  switchAuthTab(tab);
}

function switchAuthTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  document.getElementById('form-login').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('form-signup').style.display = tab === 'signup' ? 'block' : 'none';
}

function doLogin() {
  const email = document.getElementById('login-email').value || 'demo@company.com';
  const name = email.split('@')[0].split('.').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  currentUser = { name, email, initials: name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() };
  setUserUI();
  showPage('page-dashboard');
  showSubPage('overview');
  showToast('✅', `Welcome back, ${currentUser.name}!`);
}

function doSignup() {
  const name = document.getElementById('signup-name').value || 'New User';
  const email = document.getElementById('signup-email').value || 'user@company.com';
  currentUser = { name, email, initials: name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() };
  setUserUI();
  showPage('page-dashboard');
  showSubPage('overview');
  showToast('🎉', `Account created! Welcome, ${currentUser.name}!`);
}

function doLogout() {
  showPage('page-home');
  showToast('👋', 'You have been signed out');
}

function setUserUI() {
  document.getElementById('user-display-name').textContent = currentUser.name;
  document.getElementById('user-avatar').textContent = currentUser.initials;
  document.getElementById('settings-email').textContent = currentUser.email;
}

/* ─── SUB-PAGES ─── */
const subTitles = { overview:'Dashboard Overview', upload:'Upload Invoice', history:'Invoice History', suppliers:'Supplier Master', settings:'Settings' };
function showSubPage(id) {
  document.querySelectorAll('.sub-page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById('subpage-' + id);
  if (el) el.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const nav = document.getElementById('nav-' + id);
  if (nav) nav.classList.add('active');
  document.getElementById('topbar-title').textContent = subTitles[id] || '';
  if (id === 'history') renderHistory();
}

/* ─── WIZARD NAVIGATION ─── */
function showWizPage(id) {
  document.querySelectorAll('.wiz-page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
  // Hide dashboard page, show wizard
  document.getElementById('page-dashboard').classList.remove('active');
}

function goWizStep(step) {
  const pages = ['wiz-ocr','wiz-confidence','wiz-correction','wiz-json'];
  showWizPage(pages[step - 1]);
  if (step === 2) buildConfidenceCircles();
  if (step === 4) buildJSONDisplay();
  syncThemeBtns();
  window.scrollTo(0, 0);
}

function goBackToDashboard() {
  document.querySelectorAll('.wiz-page').forEach(p => p.classList.remove('active'));
  showPage('page-dashboard');
  showSubPage('upload');
}

function processAnother() {
  goBackToDashboard();
  removeFile();
}

/* ─── THEME ─── */
function toggleTheme() {
  isDark = !isDark;
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  syncThemeBtns();
  const dt = document.getElementById('dark-toggle');
  if (dt) dt.classList.toggle('on', isDark);
}

function syncThemeBtns() {
  const icon = isDark ? '🌙' : '☀️';
  ['theme-btn','theme-btn2','wiz-theme-btn','wiz-theme-btn2','wiz-theme-btn3','wiz-theme-btn4'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = icon;
  });
}

function toggleFromSettings() {
  toggleTheme();
}

/* ─── FILE UPLOAD ─── */
function handleDragOver(e) { e.preventDefault(); document.getElementById('upload-zone').classList.add('drag-over'); }
function handleDragLeave() { document.getElementById('upload-zone').classList.remove('drag-over'); }
function handleDrop(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) processFileSelection(file);
}
function handleFileSelect(e) { if (e.target.files[0]) processFileSelection(e.target.files[0]); }

function processFileSelection(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['pdf','png','jpg','jpeg'].includes(ext)) { showToast('❌', 'Invalid file type. Use PDF, PNG, JPG, or JPEG.'); return; }
  if (file.size > 15 * 1024 * 1024) { showToast('❌', 'File exceeds 15 MB limit.'); return; }
  uploadedFile = file;
  const icons = { pdf:'📄', png:'🖼️', jpg:'🖼️', jpeg:'🖼️' };
  document.getElementById('file-thumb').textContent = icons[ext] || '📄';
  document.getElementById('file-name-display').textContent = file.name;
  document.getElementById('file-size-display').textContent = (file.size / 1024 / 1024).toFixed(2) + ' MB';
  document.getElementById('file-preview').classList.add('visible');
  document.getElementById('quality-warn').classList.toggle('visible', file.size < 100000 && ext !== 'pdf');
  const btn = document.getElementById('process-btn');
  btn.style.opacity = '1'; btn.style.pointerEvents = 'auto';
  document.getElementById('upload-zone').classList.add('has-file');
  document.getElementById('upload-title').textContent = 'File Ready ✓';
  document.getElementById('upload-desc').textContent = 'Click "Process Invoice" to begin AI extraction';
  // Set filenames in wizard bar
  const fname = file.name;
  ['ocr-filename','conf-filename','corr-filename','json-wiz-filename'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = fname;
  });
  document.getElementById('json-display-filename').textContent = '// ' + fname.replace(/\.[^.]+$/, '') + '_extracted.json';
}

function removeFile() {
  uploadedFile = null;
  document.getElementById('file-preview').classList.remove('visible');
  document.getElementById('quality-warn').classList.remove('visible');
  document.getElementById('file-input').value = '';
  const btn = document.getElementById('process-btn');
  btn.style.opacity = '0.45'; btn.style.pointerEvents = 'none';
  document.getElementById('upload-zone').classList.remove('has-file');
  document.getElementById('upload-title').textContent = 'Drop Invoice Here';
  document.getElementById('upload-desc').textContent = 'Drag & drop or click to browse. Supported formats below.';
  extractedJSON = null;
}

/* ─── PROCESSING ─── */
const STEPS = ['pd1','pd2','pd3','pd4','pd5'];
const LABELS = ['pl1','pl2','pl3','pl4','pl5'];

async function startProcessing() {
  if (!uploadedFile) return;
  const btn = document.getElementById('process-btn');
  btn.disabled = true;
  btn.textContent = '⏳ Processing...';

  // Animate pipeline dots
  STEPS.forEach((s, i) => {
    document.getElementById(s).className = 'prog-dot';
    document.getElementById(s).textContent = i + 1;
    document.getElementById(LABELS[i]).className = 'prog-label-txt';
  });

  for (let i = 0; i < STEPS.length; i++) {
    document.getElementById(STEPS[i]).className = 'prog-dot active';
    document.getElementById(LABELS[i]).className = 'prog-label-txt active';
    await sleep(700 + Math.random() * 400);
    document.getElementById(STEPS[i]).className = 'prog-dot done';
    document.getElementById(STEPS[i]).textContent = '✓';
    document.getElementById(LABELS[i]).className = 'prog-label-txt done';
  }

  await sleep(300);
  btn.disabled = false;
  btn.textContent = '⚡ Process Invoice';
  buildOCRText();
  buildLineItems();
  buildJSONLive();
  showToast('✅', 'Processing complete! Opening results wizard...');
  await sleep(700);
  goWizStep(1);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/* ─── OCR TEXT ─── */
const OCR_TEXT_TEMPLATE = `PURCHASE INVOICE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Supplier : ABC Suppliers Pvt. Ltd
GSTIN    : 27AABCA1234B1Z5
Address  : Plot 45, MIDC Industrial Area,
           Andheri East, Mumbai - 400093
           Maharashtra
Phone    : +91 98765 43210
Email    : billing@abcsuppliers.com

INVOICE DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Invoice No   : INV-2024-0891
Invoice Date : 12/03/2025
Due Date     : 27/03/2025
PO Number    : PO-2025-00234

BILL TO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
XYZ Manufacturing Co.
GSTIN  : 27XYZMC5678D1Z2
Address: 456 Industrial Zone, Pune - 411001

ITEMS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Description                  HSN   Qty  Rate      Basic Amt
1. Industrial Grade Steel Pipes 7304   50  1,800.00  90,000.00
   CGST @9% = ₹8,100  SGST @9% = ₹8,100
2. Flanges & Fittings           7307  100    180.00  18,000.00
   CGST @9% = ₹1,620  SGST @9% = ₹1,620
3. Welding Electrodes           8311  200     45.00   9,000.00
   CGST @9% =   ₹810  SGST @9% =   ₹810

SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Subtotal        :  ₹1,17,000.00
CGST @9%        :  ₹   10,530.00
SGST @9%        :  ₹   10,530.00
IGST            :  ₹        0.00
Grand Total     :  ₹1,38,060.00

Amount in Words : One Lakh Thirty Eight Thousand
                  Sixty Rupees Only

BANK DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Bank   : HDFC Bank Ltd
A/C No : 50100234567890
IFSC   : HDFC0001234
Branch : Andheri East, Mumbai`;

function buildOCRText() {
  const el = document.getElementById('ocr-raw-text');
  if (!el) return;
  // Highlight key tokens
  let html = OCR_TEXT_TEMPLATE
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/(INV-2024-0891|INV\S*)/g, '<span class="ocr-highlight">$1</span>')
    .replace(/(27AABCA1234B1Z5|27XYZMC5678D1Z2)/g, '<span class="ocr-highlight green">$1</span>')
    .replace(/(₹[\d,]+\.?\d*|Grand Total\s*:\s*₹[\d,]+)/g, '<span class="ocr-highlight warn">$&</span>')
    .replace(/(7304|7307|8311)/g, '<span class="ocr-highlight">$1</span>');
  el.innerHTML = html;
}

/* ─── CONFIDENCE CIRCLES (SVG) ─── */
const CONF_DATA = [
  { label:'Supplier Name', pct:98 },
  { label:'GSTIN Supplier', pct:99 },
  { label:'Invoice No.', pct:99 },
  { label:'Invoice Date', pct:97 },
  { label:'Line Items', pct:88 },
  { label:'HSN Codes', pct:91 },
  { label:'Tax Values', pct:98 },
  { label:'Grand Total', pct:99 },
];

function confColor(pct) {
  if (pct >= 90) return 'var(--success)';
  if (pct >= 70) return 'var(--accent)';
  if (pct >= 50) return 'var(--warn)';
  return 'var(--danger)';
}

function makeSVGCircle(pct, size, strokeW) {
  const r = (size - strokeW) / 2;
  const cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = confColor(pct);
  const trackColor = isDark ? '#1E2534' : '#DCE4F5';

  const wrap = document.createElement('div');
  wrap.className = 'svg-circle-wrap';
  wrap.style.cssText = `width:${size}px;height:${size}px;`;

  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('width', size); svg.setAttribute('height', size);
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.style.transform = 'rotate(-90deg)';

  const track = document.createElementNS('http://www.w3.org/2000/svg','circle');
  track.setAttribute('cx', cx); track.setAttribute('cy', cy); track.setAttribute('r', r);
  track.setAttribute('fill','none'); track.setAttribute('stroke', trackColor);
  track.setAttribute('stroke-width', strokeW);
  svg.appendChild(track);

  const fill = document.createElementNS('http://www.w3.org/2000/svg','circle');
  fill.setAttribute('cx', cx); fill.setAttribute('cy', cy); fill.setAttribute('r', r);
  fill.setAttribute('fill','none'); fill.setAttribute('stroke', color);
  fill.setAttribute('stroke-width', strokeW); fill.setAttribute('stroke-linecap','round');
  fill.setAttribute('stroke-dasharray', `0 ${circ}`);
  fill.classList.add('circle-fill');
  svg.appendChild(fill);

  const innerDiv = document.createElement('div');
  innerDiv.className = 'circle-text';
  innerDiv.innerHTML = `<div class="circle-pct" style="color:${color}">${pct}%</div>`;

  wrap.appendChild(svg);
  wrap.appendChild(innerDiv);

  // Animate
  setTimeout(() => { fill.setAttribute('stroke-dasharray', `${dash} ${circ}`); }, 150);
  return wrap;
}

function buildConfidenceCircles() {
  // Big overall
  const bigRing = document.getElementById('conf-big-ring');
  const bigPct = document.getElementById('conf-big-pct');
  const overall = 94;
  const color = confColor(overall);
  bigPct.textContent = overall + '%';
  bigPct.style.color = color;
  bigRing.style.cssText = `position:absolute;inset:0;border-radius:50%;background:conic-gradient(${color} ${overall * 3.6}deg, ${isDark?'#1E2534':'#DCE4F5'} 0deg);transition:all 0.8s ease;`;

  // Field circles
  const grid = document.getElementById('conf-fields-grid');
  if (!grid) return;
  grid.innerHTML = '';
  CONF_DATA.forEach(d => {
    const item = document.createElement('div');
    item.className = 'conf-field-item';
    const circle = makeSVGCircle(d.pct, 72, 7);
    const lbl = document.createElement('div');
    lbl.className = 'circle-lbl';
    lbl.textContent = d.label;
    item.appendChild(circle);
    item.appendChild(lbl);
    grid.appendChild(item);
  });

  // Sidebar bars
  const barsEl = document.getElementById('conf-bars');
  if (!barsEl) return;
  barsEl.innerHTML = '';
  CONF_DATA.forEach(d => {
    const c = confColor(d.pct);
    const div = document.createElement('div');
    div.className = 'conf-bar-item';
    div.innerHTML = `
      <div class="cbi-top">
        <span class="cbi-name">${d.label}</span>
        <span class="cbi-pct" style="color:${c}">${d.pct}%</span>
      </div>
      <div class="cbi-track">
        <div class="cbi-fill" style="width:0%;background:${c}" data-w="${d.pct}%"></div>
      </div>`;
    barsEl.appendChild(div);
    setTimeout(() => {
      div.querySelector('.cbi-fill').style.width = d.pct + '%';
    }, 200);
  });
}

/* ─── LINE ITEMS ─── */
const ITEMS = [
  ['Industrial Grade Steel Pipes','7304','50','1,800.00','90,000.00','8,100.00','8,100.00'],
  ['Flanges & Fittings','7307','100','180.00','18,000.00','1,620.00','1,620.00'],
  ['Welding Electrodes','8311','200','45.00','9,000.00','810.00','810.00'],
];

function buildLineItems() {
  const tbody = document.getElementById('items-body');
  if (!tbody) return;
  tbody.innerHTML = ITEMS.map((r, i) => `<tr>
    <td style="color:var(--text3);font-size:11px">${i+1}</td>
    <td><input class="td-inp" value="${r[0]}" style="min-width:160px" oninput="updateJSONLive()"></td>
    <td><input class="td-inp" value="${r[1]}" style="width:55px" oninput="updateJSONLive()"></td>
    <td><input class="td-inp" value="${r[2]}" style="width:45px" oninput="updateJSONLive()"></td>
    <td><input class="td-inp" value="${r[3]}" style="width:75px" oninput="updateJSONLive()"></td>
    <td><input class="td-inp" value="${r[4]}" style="width:80px" oninput="updateJSONLive()"></td>
    <td><input class="td-inp" value="${r[5]}" style="width:70px" oninput="updateJSONLive()"></td>
    <td><input class="td-inp" value="${r[6]}" style="width:70px" oninput="updateJSONLive()"></td>
  </tr>`).join('');
}

/* ─── JSON BUILD ─── */
function g(id) { const el = document.getElementById(id); return el ? el.value : ''; }

function buildJSONLive() {
  const invNo = g('f-invoice-no') || 'INV-2024-0891';
  extractedJSON = {
    invoice: {
      invoice_number: invNo,
      invoice_date: g('f-invoice-date') || '2025-03-12',
      po_number: g('f-po-number') || 'PO-2025-00234',
      place_of_supply: g('f-supply') || '27 - Maharashtra'
    },
    supplier: {
      name: g('f-supplier-name') || 'ABC Suppliers Pvt Ltd',
      gstin: g('f-gstin-supplier') || '27AABCA1234B1Z5',
      address: g('f-supplier-addr') || 'Plot 45, MIDC, Andheri East, Mumbai - 400093',
      rag_matched: true,
      rag_similarity: 0.982
    },
    buyer: {
      name: g('f-buyer-name') || 'XYZ Manufacturing Co.',
      gstin: g('f-gstin-buyer') || '27XYZMC5678D1Z2',
      address: g('f-buyer-addr') || '456 Industrial Zone, Pune - 411001'
    },
    line_items: [
      { sl:1, description:'Industrial Grade Steel Pipes', hsn_code:'7304', qty:50, unit_rate:1800.00, basic_amount:90000.00, cgst:8100.00, sgst:8100.00, igst:0 },
      { sl:2, description:'Flanges & Fittings', hsn_code:'7307', qty:100, unit_rate:180.00, basic_amount:18000.00, cgst:1620.00, sgst:1620.00, igst:0 },
      { sl:3, description:'Welding Electrodes', hsn_code:'8311', qty:200, unit_rate:45.00, basic_amount:9000.00, cgst:810.00, sgst:810.00, igst:0 }
    ],
    financials: {
      subtotal: parseFloat((g('f-subtotal') || '117000').replace(/,/g,'')) || 117000,
      cgst_total: parseFloat((g('f-cgst') || '10530').replace(/,/g,'')) || 10530,
      sgst_total: parseFloat((g('f-sgst') || '10530').replace(/,/g,'')) || 10530,
      igst_total: 0,
      grand_total: parseFloat((g('f-grand-total') || '138060').replace(/,/g,'')) || 138060
    },
    confidence_scores: {
      overall: 0.947, supplier_name:0.98, gstin_supplier:0.99,
      invoice_number:0.99, invoice_date:0.97, line_items:0.88,
      hsn_codes:0.91, tax_values:0.98, grand_total:0.99
    },
    anomalies: [
      { type:'supplier_name_variation', severity:'info', detail:'ABC Suppliers Pvt. Ltd → ABC Suppliers Pvt Ltd (RAG normalized, 98.2% similarity)' },
      { type:'tax_verification', severity:'info', detail:'CGST+SGST ₹21,060 = 18% of ₹1,17,000 ✓ verified' }
    ],
    metadata: {
      processed_at: new Date().toISOString(),
      ocr_engine: 'PaddleOCR v2.7',
      llm_model: 'gemini-1.5-pro',
      rag_db: 'ChromaDB',
      processing_time_seconds: 6.2,
      anomalies_detected: 2,
      fields_extracted: 18,
      fields_total: 18
    }
  };
  return extractedJSON;
}

function updateJSONLive() { buildJSONLive(); }

function buildJSONDisplay() {
  buildJSONLive();
  const disp = document.getElementById('json-display');
  if (disp) disp.innerHTML = syntaxHighlight(JSON.stringify(extractedJSON, null, 2));
  // Update summary sidebar
  const inv = extractedJSON.invoice;
  const fin = extractedJSON.financials;
  const sup = extractedJSON.supplier;
  setText('sum-inv-no', inv.invoice_number);
  setText('sum-date', inv.invoice_date);
  setText('sum-supplier', sup.name);
  setText('sum-total', '₹' + (fin.grand_total || 0).toLocaleString('en-IN'));
}

function setText(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }

/* ─── SYNTAX HIGHLIGHT ─── */
function syntaxHighlight(json) {
  return json.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/("(\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, m => {
      if (/^"/.test(m)) return /:$/.test(m) ? `<span class="jk">${m}</span>` : `<span class="js">${m}</span>`;
      if (/true|false/.test(m)) return `<span class="jb">${m}</span>`;
      if (/null/.test(m)) return `<span class="jnull">${m}</span>`;
      return `<span class="jn">${m}</span>`;
    });
}

/* ─── COPY / DOWNLOAD JSON ─── */
function copyJSON() {
  buildJSONLive();
  if (!extractedJSON) { showToast('❌','No JSON to copy — process an invoice first'); return; }
  const text = JSON.stringify(extractedJSON, null, 2);

  // Method 1: modern clipboard API
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text)
      .then(() => { onCopySuccess(); })
      .catch(() => { fallbackCopy(text); });
    return;
  }
  fallbackCopy(text);
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok) onCopySuccess();
    else showToast('⚠','Copy unavailable — use Download instead');
  } catch(e) {
    showToast('⚠','Copy failed — use Download instead');
  }
}

function onCopySuccess() {
  const btn = document.getElementById('copy-json-btn');
  if (btn) { btn.textContent = '✅ Copied!'; btn.classList.add('copied'); }
  showToast('📋', 'JSON copied to clipboard!');
  setTimeout(() => { if (btn) { btn.textContent = '📋 Copy'; btn.classList.remove('copied'); } }, 2000);
}

function downloadJSON() {
  buildJSONLive();
  if (!extractedJSON) { showToast('❌','No JSON to download — process an invoice first'); return; }
  const text = JSON.stringify(extractedJSON, null, 2);
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const invNo = (extractedJSON.invoice?.invoice_number || 'invoice').replace(/[^a-zA-Z0-9\-_]/g,'_');
  a.download = `${invNo}_extracted.json`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  showToast('⬇️', 'JSON file downloaded!');
}

/* ─── HISTORY ─── */
const historyData = [
  { inv:'INV-2024-0891', supplier:'ABC Suppliers Pvt Ltd', date:'12 Mar 2025', amount:'₹1,38,060', gstin:'27AABCA1234B1Z5', status:'Processed', conf:97 },
  { inv:'INV-2024-0890', supplier:'Reliance Industries', date:'11 Mar 2025', amount:'₹89,240', gstin:'27ZZZZZ1234A1Z5', status:'Processed', conf:94 },
  { inv:'INV-2024-0889', supplier:'TechMart Solutions', date:'11 Mar 2025', amount:'₹2,15,600', gstin:'29AABCT5678C1Z3', status:'Review', conf:71 },
  { inv:'INV-2024-0888', supplier:'Global Imports Co.', date:'10 Mar 2025', amount:'₹67,320', gstin:'07AABCG9012D1Z1', status:'Anomaly', conf:58 },
  { inv:'INV-2024-0887', supplier:'Kumar Electronics', date:'10 Mar 2025', amount:'₹45,100', gstin:'24AABCK3456E1Z2', status:'Processed', conf:99 },
  { inv:'INV-2024-0886', supplier:'ABC Suppliers Pvt Ltd', date:'09 Mar 2025', amount:'₹72,000', gstin:'27AABCA1234B1Z5', status:'Processed', conf:96 },
  { inv:'INV-2024-0885', supplier:'IndoTech Corp', date:'08 Mar 2025', amount:'₹1,10,500', gstin:'27AABCI9876F1Z8', status:'Processed', conf:91 },
];

function renderHistory(filter) {
  const sf = document.getElementById('status-filter');
  const status = sf ? sf.value : '';
  const q = typeof filter === 'string' ? filter : '';
  const pillMap = { Processed:'pill-success', Review:'pill-warn', Anomaly:'pill-danger' };
  const rows = historyData.filter(r =>
    (!q || r.inv.toLowerCase().includes(q.toLowerCase()) || r.supplier.toLowerCase().includes(q.toLowerCase())) &&
    (!status || r.status === status)
  );
  const cc = r => r.conf >= 90 ? 'var(--success)' : r.conf >= 70 ? 'var(--accent)' : 'var(--danger)';
  document.getElementById('history-body').innerHTML = rows.map(r => `
    <tr>
      <td><span style="font-family:'JetBrains Mono',monospace;font-size:11px">${r.inv}</span></td>
      <td>${r.supplier}</td><td>${r.date}</td><td>${r.amount}</td>
      <td><span style="font-family:'JetBrains Mono',monospace;font-size:11px">${r.gstin}</span></td>
      <td><span class="status-pill ${pillMap[r.status]}">${r.status}</span></td>
      <td><span style="color:${cc(r)};font-weight:700">${r.conf}%</span></td>
      <td><span style="cursor:pointer;font-size:12px;color:var(--accent)" onclick="showToast('📄','Opening invoice ${r.inv}...')">View →</span></td>
    </tr>`).join('');
}

/* ─── TOAST ─── */
let toastTimer = null;
function showToast(icon, msg) {
  const el = document.getElementById('toast');
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-msg').textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('show'); }, 3200);
}

/* ─── INIT ─── */
(function init() {
  // Build demo JSON so download works even without uploading
  buildJSONLive();
})();
