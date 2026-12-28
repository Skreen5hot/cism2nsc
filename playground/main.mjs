import { NSCGen } from '../src/nsc-gen.mjs';
import { toViewModel, toTargetsView } from './view-model.mjs';

// playground/main.mjs -- NSC-GEN v0.5.1 §10, FR-70 to FR-79 and FR-110 to FR-114. The only file of the playground that
// touches the DOM, and with the command line the only place a clock is read. Everything shown about a result or a
// target comes from toViewModel and toTargetsView.

const $ = id => document.getElementById(id);
const sourceInput = $('source-input');
const sourceFile = $('source-file');
const delimiterInput = $('delimiter-input');
const systemInput = $('system-input');
const contractIdInput = $('contract-id-input');
const entityNameInput = $('entity-name-input');
const decidedByInput = $('decided-by-input');
const entitiesInput = $('entities-input');
const referencesInput = $('references-input');
const targetFiles = $('target-files');
const clearTargetsBtn = $('clear-targets');
const targetsEl = $('targets');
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

const FIXTURE_DIR = 'test/fixtures/';
// FR-72: jira-users.json comes with its declarations, so the button shows Annex C.
const FIXTURE_ENTITIES = { 'jira-users.json': 'jira-users.entities.json' };
// FR-72: orders.csv and lines.csv come with their declaration and target, so the buttons show Annex D.
const FIXTURE_REFERENCES = { 'orders.csv': 'orders.references.json', 'lines.csv': 'lines.references.json' };
const FIXTURE_TARGET = { 'orders.csv': 'customers.contract.json', 'lines.csv': 'accounts.contract.json' };
const COLUMNS = ['entity', 'name', 'kind', 'max', 'locator', 'present', 'multi-line'];
const COPY_LABEL = copyBtn.textContent || 'Copy';
// FR-78: the no-key option is the empty string, shown as none, and passes no key. Every other option is shown and
// valued as the field's name, so a field named none is an option of its own.
const NO_KEY = '';
const NO_KEY_LABEL = 'none';
// FR-78: the first record-set option, selected by default, passes no recordSet, so FR-12 chooses.
const AUTO = '';
const AUTO_LABEL = '(auto)';

// FR-71, FR-72: bytes are shown decoded as UTF-8 exactly as read, so a byte-order mark is kept, not stripped.
const decodeUtf8 = bytes => new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
// FR-110: a target is parsed from its bytes; bytes that are not UTF-8, or text that is not JSON, throw.
const parseTarget = bytes => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));

let currentBytes = null;
let currentText = '';
let currentName = 'pasted';
let lastViewModel = null;
let lastContract = null; // the contract of the result shown, or null when it was refused
let shown = 'contract';
let copyTimer = null;
// FR-110: the held targets, { name, contract } in the order held, and the message shown when a chosen file was unusable.
let heldTargets = [];
let targetsMessage = '';
// Counters of the latest source and target choices: a slower, earlier read never overwrites a later choice.
let sourceLoad = 0;
let targetsLoad = 0;

function hideRecordSet() {
  recordSetField.classList.add('hidden');
}

function showRecordSet() {
  recordSetField.classList.remove('hidden');
}

function addOption(select, value, label) {
  const opt = document.createElement('option');
  opt.value = value;
  opt.textContent = label === undefined ? value : label;
  select.appendChild(opt);
}

// FR-78: a choice made for one input is never applied to another.
function resetSelects() {
  keySelect.innerHTML = '';
  addOption(keySelect, NO_KEY, NO_KEY_LABEL);
  keySelect.value = NO_KEY;
  recordSetSelect.innerHTML = '';
  addOption(recordSetSelect, AUTO, AUTO_LABEL);
  recordSetSelect.value = AUTO;
  hideRecordSet();
}

// FR-73: JSON is passed parsed; text that is not JSON is passed as it is, and the library refuses it (E02).
function jsonOrText(value) {
  try { return JSON.parse(value); } catch { return value; }
}

// FR-73: each member exactly as typed, and only when its input is not empty, so the library's default applies.
// No sample member: BIBSS sampling stays off (FR-6), so a result here is never sampled.
function buildOptions() {
  const opts = { name: currentName, generatedAt: new Date().toISOString() };
  if (delimiterInput.value !== '') opts.delimiter = delimiterInput.value;
  if (systemInput.value !== '') opts.system = systemInput.value;
  if (contractIdInput.value !== '') opts.contractId = contractIdInput.value;
  if (entityNameInput.value !== '') opts.entityName = entityNameInput.value;
  if (decidedByInput.value !== '') opts.decidedBy = decidedByInput.value;
  if (entitiesInput.value.trim() !== '') opts.entities = jsonOrText(entitiesInput.value);
  if (referencesInput.value.trim() !== '') opts.references = jsonOrText(referencesInput.value);
  if (heldTargets.length > 0) opts.targets = heldTargets.map(t => t.contract);
  const k = keySelect.value;
  if (k !== NO_KEY) opts.key = k;
  const r = recordSetSelect.value;
  if (r !== AUTO) opts.recordSet = r;
  return opts;
}

function generate() {
  if (currentBytes === null && currentText === '') return;
  const input = currentBytes !== null ? currentBytes : currentText;
  const options = buildOptions();
  let result;
  try {
    result = NSCGen.fromSource(input, options);
  } catch (e) {
    result = { ok: false, contract: null, report: null, notices: [], error: { code: 'NSC-GEN-E99', message: String((e && e.message) || e) } };
  }
  render(result, options.recordSet !== undefined);
}

function renderTable(rows) {
  attributesEl.innerHTML = '';
  if (rows.length === 0) return;
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  for (const h of COLUMNS) {
    const th = document.createElement('th');
    th.textContent = h;
    htr.appendChild(th);
  }
  thead.appendChild(htr);
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  for (const row of rows) {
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

function renderNotices(notices) {
  noticesEl.innerHTML = '';
  if (!notices || notices.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'No notices';
    noticesEl.appendChild(p);
    return;
  }
  const ul = document.createElement('ul');
  for (const n of notices) {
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

// FR-113: every held target, one item each, or why there is none.
function renderTargets(views) {
  targetsEl.innerHTML = '';
  if (views.length === 0) {
    const p = document.createElement('p');
    p.textContent = targetsMessage !== '' ? targetsMessage : 'No target contracts';
    targetsEl.appendChild(p);
    return;
  }
  const ul = document.createElement('ul');
  for (const v of views) {
    const li = document.createElement('li');
    const file = document.createElement('div');
    file.className = 'file';
    file.textContent = v.name;
    li.appendChild(file);
    const lines = [
      v.contractId !== '' ? v.contractId : '(no contractId)',
      v.sha256 !== '' ? 'sha256 ' + v.sha256 : 'sha256 unavailable',
      ...v.entities,
      v.pinnedBy.length > 0 ? 'pinned by ' + v.pinnedBy.join(', ') : 'not pinned',
    ];
    for (const line of lines) {
      const div = document.createElement('div');
      div.textContent = line;
      li.appendChild(div);
    }
    ul.appendChild(li);
  }
  targetsEl.appendChild(ul);
}

// FR-110: these targets take the place of any held before, and the list is rendered again.
function holdTargets(targets, message = '') {
  heldTargets = targets;
  targetsMessage = message;
  renderTargets(toTargetsView(heldTargets, lastContract));
}

function render(result, recordSetPassed) {
  const vm = toViewModel(result, { sampled: false, targets: heldTargets });
  lastViewModel = vm;
  lastContract = result && result.ok && result.contract ? result.contract : null;

  verdictEl.textContent = vm.verdict;
  verdictEl.setAttribute('data-verdict', vm.verdictKey);
  summaryEl.textContent = vm.summary;
  renderTable(vm.rows);
  renderNotices(vm.notices);
  renderTargets(vm.targets);

  // FR-78: the selects are filled after a successful run. The view model's first key option is the empty string,
  // standing for no key; it is shown as none.
  if (result && result.ok && result.contract) {
    const prevKey = keySelect.value;
    keySelect.innerHTML = '';
    for (const name of vm.keyOptions) addOption(keySelect, name, name === NO_KEY ? NO_KEY_LABEL : name);
    keySelect.value = vm.keyOptions.includes(prevKey) ? prevKey : NO_KEY;

    // FR-12 raises N03 only when no recordSet is passed, so a run with a chosen record set keeps the select as it
    // is, with its candidates and (auto), and the choice can still be changed back.
    if (!recordSetPassed) {
      if (vm.recordSetOptions.length > 0) {
        recordSetSelect.innerHTML = '';
        addOption(recordSetSelect, AUTO, AUTO_LABEL);
        for (const id of vm.recordSetOptions) addOption(recordSetSelect, id);
        recordSetSelect.value = AUTO;
        showRecordSet();
      } else {
        hideRecordSet();
      }
    }
  }

  showRaw();
}

function showFailure(message) {
  lastViewModel = null;
  lastContract = null;
  verdictEl.textContent = '';
  verdictEl.removeAttribute('data-verdict');
  summaryEl.textContent = message;
  attributesEl.innerHTML = '';
  noticesEl.innerHTML = '';
  rawOutput.textContent = '';
  renderTargets(toTargetsView(heldTargets, null));
}

// FR-79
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
  } catch {
    return;
  }
  copyBtn.textContent = 'Copied';
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { copyBtn.textContent = COPY_LABEL; }, 2000);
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
// A key chosen for one record set is not carried to another.
recordSetSelect.addEventListener('change', () => { keySelect.value = NO_KEY; generate(); });

sourceInput.addEventListener('input', () => {
  sourceLoad++;
  currentText = sourceInput.value;
  currentBytes = null;
  currentName = 'pasted';
  resetSelects();
});

// FR-78: a chosen source file empties both declarations and keeps the held targets.
sourceFile.addEventListener('change', async () => {
  const file = sourceFile.files && sourceFile.files[0];
  if (!file) return;
  const load = ++sourceLoad;
  let bytes;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    if (load === sourceLoad) showFailure('Could not read ' + file.name);
    return;
  }
  if (load !== sourceLoad) return;
  currentBytes = bytes;
  currentName = file.name;
  currentText = decodeUtf8(bytes);
  sourceInput.value = currentText;
  entitiesInput.value = '';
  referencesInput.value = '';
  resetSelects();
  generate();
});

// FR-110: all the chosen files are held, or none. Neither select is reset and no text area is emptied.
targetFiles.addEventListener('change', async () => {
  const files = Array.from(targetFiles.files || []);
  if (files.length === 0) return;
  const load = ++targetsLoad;
  let targets = [];
  let message = '';
  for (const file of files) {
    try {
      targets.push({ name: file.name, contract: parseTarget(new Uint8Array(await file.arrayBuffer())) });
    } catch {
      targets = [];
      message = 'Could not read ' + file.name;
      break;
    }
  }
  if (load !== targetsLoad) return;
  holdTargets(targets, message);
  generate();
});

clearTargetsBtn.addEventListener('click', () => {
  targetsLoad++;
  targetFiles.value = '';
  holdTargets([]);
  generate();
});

// FR-72: the only fetch calls in the page.
async function fetchOk(path) {
  const resp = await fetch(path);
  if (!resp.ok) throw new Error(String(resp.status));
  return resp;
}

async function loadFixture(name) {
  const load = ++sourceLoad;
  const targetLoad = ++targetsLoad;
  resetSelects();
  entitiesInput.value = '';
  referencesInput.value = '';
  targetFiles.value = '';
  holdTargets([]);
  let path = FIXTURE_DIR + name;
  try {
    const bytes = new Uint8Array(await (await fetchOk(path)).arrayBuffer());
    if (load !== sourceLoad) return;
    currentBytes = bytes;
    currentName = name;
    currentText = decodeUtf8(bytes);
    sourceInput.value = currentText;
    if (FIXTURE_ENTITIES[name]) {
      path = FIXTURE_DIR + FIXTURE_ENTITIES[name];
      const entities = await (await fetchOk(path)).text();
      if (load !== sourceLoad) return;
      entitiesInput.value = entities;
    }
    if (FIXTURE_REFERENCES[name]) {
      path = FIXTURE_DIR + FIXTURE_REFERENCES[name];
      const references = await (await fetchOk(path)).text();
      if (load !== sourceLoad) return;
      referencesInput.value = references;
    }
    if (FIXTURE_TARGET[name]) {
      path = FIXTURE_DIR + FIXTURE_TARGET[name];
      const contract = parseTarget(new Uint8Array(await (await fetchOk(path)).arrayBuffer()));
      if (load !== sourceLoad) return;
      if (targetLoad === targetsLoad) holdTargets([{ name: FIXTURE_TARGET[name], contract }]);
    }
  } catch {
    if (load === sourceLoad) showFailure('Could not load ' + path);
    return;
  }
  generate();
}

for (const btn of document.querySelectorAll('button[data-fixture]')) {
  btn.addEventListener('click', () => loadFixture(btn.getAttribute('data-fixture')));
}

resetSelects();
holdTargets([]);
