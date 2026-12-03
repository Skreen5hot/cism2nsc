import { NSCGen } from '../src/nsc-gen.mjs';
import { toViewModel } from './view-model.mjs';

const $ = (id) => document.getElementById(id);

const state = {
  bytes: null,
  name: 'pasted',
  key: 'none',
  recordSet: 'none',
  showing: 'contract',
  sampled: false,
  lastResult: null
};

function nowIso() {
  return new Date().toISOString().replace(/\.\d+Z$/, 'Z');
}

async function loadFixture(name) {
  const path = 'test/fixtures/' + name;
  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error(String(res.status));
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    state.bytes = bytes;
    state.name = name;
    $('source-input').value = new TextDecoder('utf-8').decode(bytes);
    runGenerate();
  } catch {
    showLoadError(path);
  }
}

function showLoadError(path) {
  const v = $('verdict');
  v.setAttribute('data-verdict', 'refused');
  v.textContent = 'Could not load ' + path;
  $('summary').textContent = '';
  $('attributes').innerHTML = '';
  $('notices').innerHTML = '';
  $('raw-output').textContent = '';
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(file);
  });
}

function currentInput() {
  if (state.bytes) return state.bytes;
  return $('source-input').value;
}

function runGenerate() {
  const input = currentInput();
  const options = { name: state.name, generatedAt: nowIso() };
  const delim = $('delimiter-input').value;
  if (delim) options.delimiter = delim;
  if (state.key && state.key !== 'none') options.key = state.key;
  if (state.recordSet && state.recordSet !== 'none') options.recordSet = state.recordSet;
  if (state.sampled) options.sample = true;
  const result = NSCGen.fromSource(input, options);
  state.lastResult = result;
  render(result);
}

function render(result) {
  const vm = toViewModel(result, { sampled: state.sampled });
  const v = $('verdict');
  v.textContent = vm.verdict;
  v.setAttribute('data-verdict', vm.verdictKey);
  $('summary').textContent = vm.summary;
  renderAttributes(vm.rows);
  renderNotices(vm.notices);
  updateSelects(vm);
  renderRaw(vm);
}

function renderAttributes(rows) {
  const host = $('attributes');
  host.innerHTML = '';
  if (!rows.length) return;
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  for (const h of ['name', 'kind', 'max', 'locator', 'present', 'multi-line']) {
    const th = document.createElement('th');
    th.textContent = h;
    hr.appendChild(th);
  }
  thead.appendChild(hr);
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
  host.appendChild(table);
}

function renderNotices(notices) {
  const host = $('notices');
  host.innerHTML = '';
  if (!notices.length) {
    const li = document.createElement('li');
    li.textContent = 'No notices';
    host.appendChild(li);
    return;
  }
  for (const n of notices) {
    const li = document.createElement('li');
    const suffix = n.items.length ? ' \u2014 ' + n.items.join(', ') : '';
    li.textContent = n.code + ': ' + n.message + suffix;
    host.appendChild(li);
  }
}

function updateSelects(vm) {
  const keySel = $('key-select');
  const prevKey = state.key;
  keySel.innerHTML = '';
  for (const name of vm.keyOptions) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    keySel.appendChild(opt);
  }
  keySel.value = vm.keyOptions.includes(prevKey) ? prevKey : 'none';

  const rsSel = $('record-set-select');
  rsSel.innerHTML = '';
  const auto = document.createElement('option');
  auto.value = 'none';
  auto.textContent = '(auto)';
  rsSel.appendChild(auto);
  for (const id of vm.recordSetOptions) {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = id;
    rsSel.appendChild(opt);
  }
  rsSel.hidden = vm.recordSetOptions.length < 2;
}

function renderRaw(vm) {
  $('raw-output').textContent = state.showing === 'report' ? vm.reportText : vm.contractText;
}

function setShowing(which) {
  state.showing = which;
  if (state.lastResult) render(state.lastResult);
}

function copyOutput() {
  const text = $('raw-output').textContent;
  if (!navigator.clipboard) return;
  navigator.clipboard.writeText(text).then(() => {
    const btn = $('copy-output');
    const prev = btn.textContent;
    btn.textContent = 'Copied';
    setTimeout(() => { btn.textContent = prev; }, 2000);
  }).catch(() => {});
}

function downloadOutput() {
  const text = $('raw-output').textContent;
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = state.showing + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

for (const btn of document.querySelectorAll('button[data-fixture]')) {
  btn.addEventListener('click', () => loadFixture(btn.getAttribute('data-fixture')));
}
$('source-file').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const bytes = await readFile(file);
  state.bytes = bytes;
  state.name = file.name;
  $('source-input').value = new TextDecoder('utf-8').decode(bytes);
  runGenerate();
});
$('source-input').addEventListener('input', () => {
  state.bytes = null;
  state.name = 'pasted';
});
$('generate-button').addEventListener('click', runGenerate);
$('key-select').addEventListener('change', (e) => { state.key = e.target.value; runGenerate(); });
$('record-set-select').addEventListener('change', (e) => { state.recordSet = e.target.value; runGenerate(); });
$('show-contract').addEventListener('click', () => setShowing('contract'));
$('show-report').addEventListener('click', () => setShowing('report'));
$('copy-output').addEventListener('click', copyOutput);
$('download-output').addEventListener('click', downloadOutput);
