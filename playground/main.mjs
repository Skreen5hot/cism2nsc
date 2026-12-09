import { NSCGen } from '../src/nsc-gen.mjs';
import { toViewModel } from './view-model.mjs';

const $ = id => document.getElementById(id);
const sourceInput = $('source-input');
const sourceFile = $('source-file');
const delimiterInput = $('delimiter-input');
const systemInput = $('system-input');
const contractIdInput = $('contract-id-input');
const entityNameInput = $('entity-name-input');
const decidedByInput = $('decided-by-input');
const entitiesInput = $('entities-input');
const generateButton = $('generate-button');
const verdictEl = $('verdict');
const summaryEl = $('summary');
const attributesEl = $('attributes');
const noticesEl = $('notices');
const keySelect = $('key-select');
const recordSetSelect = $('record-set-select');
const recordSetField = $('record-set-field');
const rawOutput = $('raw-output');
const showContractBtn = $('show-contract');
const showReportBtn = $('show-report');
const copyBtn = $('copy-output');
const downloadBtn = $('download-output');

let currentBytes = null;
let currentText = '';
let currentName = 'pasted';
let lastViewModel = null;
let lastResult = null;
let shown = 'contract';
let wasSampled = false;

function resetSelects() {
  keySelect.innerHTML = '<option value="none">none</option>';
  keySelect.value = 'none';
  recordSetSelect.innerHTML = '<option value="">(auto)</option>';
  recordSetSelect.value = '';
  hideRecordSet();
}

function hideRecordSet() {
  recordSetField.classList.add('hidden');
}

function showRecordSet() {
  recordSetField.classList.remove('hidden');
}

function buildOptions() {
  const opts = { name: currentName, generatedAt: new Date().toISOString() };
  if (delimiterInput.value !== '') opts.delimiter = delimiterInput.value;
  if (systemInput.value !== '') opts.system = systemInput.value;
  if (contractIdInput.value !== '') opts.contractId = contractIdInput.value;
  if (entityNameInput.value !== '') opts.entityName = entityNameInput.value;
  if (decidedByInput.value !== '') opts.decidedBy = decidedByInput.value;
  // FR-73: JSON is passed parsed; text that is not JSON is passed as it is, and the library refuses it (E02).
  if (entitiesInput.value.trim() !== '') {
    try { opts.entities = JSON.parse(entitiesInput.value); } catch { opts.entities = entitiesInput.value; }
  }
  const k = keySelect.value;
  if (k && k !== 'none') opts.key = k;
  const r = recordSetSelect.value;
  if (r && r !== '') opts.recordSet = r;
  opts.sample = false;
  return opts;
}

function generate() {
  if (currentBytes === null && currentText === '') return;
  const input = currentBytes !== null ? currentBytes : currentText;
  let result;
  try {
    result = NSCGen.fromSource(input, buildOptions());
  } catch (e) {
    result = { ok: false, contract: null, report: null, notices: [], error: { code: 'NSC-GEN-E99', message: String(e && e.message || e) } };
  }
  lastResult = result;
  wasSampled = false;
  render(result);
}

function render(result) {
  const vm = toViewModel(result, { sampled: wasSampled });
  lastViewModel = vm;

  verdictEl.textContent = vm.verdict;
  verdictEl.setAttribute('data-verdict', vm.verdictKey);
  summaryEl.textContent = vm.summary;

  attributesEl.innerHTML = '';
  if (vm.rows.length > 0) {
    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    for (const h of ['entity', 'name', 'kind', 'max', 'locator', 'present', 'multi-line']) {
      const th = document.createElement('th');
      th.textContent = h;
      htr.appendChild(th);
    }
    thead.appendChild(htr);
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    for (const row of vm.rows) {
      const tr = document.createElement('tr');
      for (const cell of row) {
        const td = document.createElement('td');
        td.textContent = cell;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    attributesEl.appendChild(table);
  }

  noticesEl.innerHTML = '';
  if (!vm.notices || vm.notices.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'No notices';
    noticesEl.appendChild(p);
  } else {
    const ul = document.createElement('ul');
    for (const n of vm.notices) {
      const li = document.createElement('li');
      const code = document.createElement('span');
      code.className = 'code';
      code.textContent = n.code;
      li.appendChild(code);
      li.appendChild(document.createTextNode(' ' + n.message));
      if (n.items && n.items.length > 0) {
        li.appendChild(document.createTextNode(' \u2014 ' + n.items.join(', ')));
      }
      ul.appendChild(li);
    }
    noticesEl.appendChild(ul);
  }

  if (result.ok && result.contract) {
    const prevKey = keySelect.value;
    keySelect.innerHTML = '';
    for (const name of vm.keyOptions) {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      keySelect.appendChild(opt);
    }
    if ([...keySelect.options].some(o => o.value === prevKey)) keySelect.value = prevKey;
    else keySelect.value = 'none';

    if (vm.recordSetOptions && vm.recordSetOptions.length > 0) {
      const prevRs = recordSetSelect.value;
      recordSetSelect.innerHTML = '<option value="">(auto)</option>';
      for (const id of vm.recordSetOptions) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = id;
        recordSetSelect.appendChild(opt);
      }
      if ([...recordSetSelect.options].some(o => o.value === prevRs)) recordSetSelect.value = prevRs;
      else recordSetSelect.value = '';
      showRecordSet();
    } else {
      hideRecordSet();
    }
  }

  showRaw();
}

function showRaw() {
  if (!lastViewModel) { rawOutput.textContent = ''; return; }
  rawOutput.textContent = shown === 'contract' ? lastViewModel.contractText : lastViewModel.reportText;
}

showContractBtn.addEventListener('click', () => { shown = 'contract'; showRaw(); });
showReportBtn.addEventListener('click', () => { shown = 'report'; showRaw(); });

copyBtn.addEventListener('click', async () => {
  const text = rawOutput.textContent || '';
  try {
    await navigator.clipboard.writeText(text);
    const prev = copyBtn.textContent;
    copyBtn.textContent = 'Copied';
    setTimeout(() => { copyBtn.textContent = prev; }, 2000);
  } catch {}
});

downloadBtn.addEventListener('click', () => {
  const text = rawOutput.textContent || '';
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (shown === 'contract' ? 'contract' : 'report') + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

generateButton.addEventListener('click', generate);
keySelect.addEventListener('change', generate);
recordSetSelect.addEventListener('change', generate);

sourceInput.addEventListener('input', () => {
  currentText = sourceInput.value;
  currentBytes = null;
  currentName = 'pasted';
  resetSelects();
});

sourceFile.addEventListener('change', async () => {
  const file = sourceFile.files && sourceFile.files[0];
  if (!file) return;
  const bytes = new Uint8Array(await file.arrayBuffer());
  currentBytes = bytes;
  currentName = file.name;
  try { currentText = new TextDecoder('utf-8').decode(bytes); } catch { currentText = ''; }
  sourceInput.value = currentText;
  entitiesInput.value = '';
  resetSelects();
  generate();
});

// FR-72: jira-users.json comes with its declarations, so the button shows Annex C.
const FIXTURE_ENTITIES = { 'jira-users.json': 'jira-users.entities.json' };

async function loadFixture(name) {
  resetSelects();
  entitiesInput.value = '';
  let path = 'test/fixtures/' + name;
  try {
    const resp = await fetch(path);
    if (!resp.ok) throw new Error(resp.statusText);
    const bytes = new Uint8Array(await resp.arrayBuffer());
    currentBytes = bytes;
    currentName = name;
    currentText = new TextDecoder('utf-8').decode(bytes);
    sourceInput.value = currentText;
    if (FIXTURE_ENTITIES[name]) {
      path = 'test/fixtures/' + FIXTURE_ENTITIES[name];
      const decl = await fetch(path);
      if (!decl.ok) throw new Error(decl.statusText);
      entitiesInput.value = await decl.text();
    }
    generate();
  } catch {
    verdictEl.textContent = '';
    verdictEl.removeAttribute('data-verdict');
    summaryEl.textContent = '';
    attributesEl.innerHTML = '';
    noticesEl.innerHTML = '';
    rawOutput.textContent = 'Could not load ' + path;
  }
}

for (const btn of document.querySelectorAll('button[data-fixture]')) {
  btn.addEventListener('click', () => loadFixture(btn.getAttribute('data-fixture')));
}

resetSelects();
