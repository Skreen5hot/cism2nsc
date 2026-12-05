import { NSCGen } from '../src/nsc-gen.mjs';
import { toViewModel } from './view-model.mjs';

const $ = (id) => document.getElementById(id);

const state = {
  bytes: null,
  name: 'pasted',
  sampled: false,
  vm: null,
  mode: 'contract'
};

function valueOf(id) {
  const el = $(id);
  return el ? el.value : '';
}

function buildOptions() {
  const now = new Date();
  const options = {
    name: state.name,
    generatedAt: now.toISOString().replace(/\.\d+Z$/, 'Z')
  };
  const delimiter = valueOf('delimiter-input');
  if (delimiter !== '') options.delimiter = delimiter;
  const system = valueOf('system-input');
  if (system !== '') options.system = system;
  const contractId = valueOf('contract-id-input');
  if (contractId !== '') options.contractId = contractId;
  const entityName = valueOf('entity-name-input');
  if (entityName !== '') options.entityName = entityName;
  const decidedBy = valueOf('decided-by-input');
  if (decidedBy !== '') options.decidedBy = decidedBy;
  const key = valueOf('key-select');
  if (key && key !== 'none') options.key = key;
  const recordSet = valueOf('record-set-select');
  if (recordSet) options.recordSet = recordSet;
  return options;
}

function generate() {
  const options = buildOptions();
  const input = state.bytes !== null ? state.bytes : $('source-input').value;
  let result;
  try {
    result = NSCGen.fromSource(input, options);
  } catch (e) {
    result = { ok: false, contract: null, report: null, notices: [], error: { code: 'NSC-GEN-E99', message: String(e && e.message || e) } };
  }
  state.vm = toViewModel(result, { sampled: state.sampled });
  render();
}

function render() {
  const vm = state.vm;
  if (!vm) return;

  const verdict = $('verdict');
  verdict.textContent = vm.verdict;
  verdict.setAttribute('data-verdict', vm.verdictKey);

  $('summary').textContent = vm.summary;

  const attrs = $('attributes');
  attrs.textContent = '';
  if (vm.rows.length > 0) {
    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    for (const h of ['name', 'kind', 'max', 'locator', 'present', 'multi-line']) {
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
    attrs.appendChild(table);
  }

  const notices = $('notices');
  notices.textContent = '';
  if (vm.notices.length === 0) {
    notices.textContent = 'No notices';
  } else {
    const ul = document.createElement('ul');
    for (const n of vm.notices) {
      const li = document.createElement('li');
      const items = n.items.length ? ' (' + n.items.join(', ') + ')' : '';
      li.textContent = n.code + ': ' + n.message + items;
      ul.appendChild(li);
    }
    notices.appendChild(ul);
  }

  refillSelect($('key-select'), vm.keyOptions);
  const rs = $('record-set-select');
  refillSelect(rs, vm.recordSetOptions);
  rs.style.display = vm.recordSetOptions.length >= 2 ? '' : 'none';

  updateRawOutput();
}

function refillSelect(select, options) {
  const previous = select.value;
  select.textContent = '';
  for (const o of options) {
    const opt = document.createElement('option');
    opt.value = o;
    opt.textContent = o;
    select.appendChild(opt);
  }
  if (options.includes(previous)) select.value = previous;
}

function updateRawOutput() {
  if (!state.vm) return;
  $('raw-output').textContent = state.mode === 'contract' ? state.vm.contractText : state.vm.reportText;
}

async function loadFixture(name) {
  const path = 'test/fixtures/' + name;
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error('status ' + response.status);
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    state.bytes = bytes;
    state.name = name;
    $('source-input').value = new TextDecoder().decode(bytes);
    generate();
  } catch (_e) {
    $('result').textContent = 'Could not load ' + path;
  }
}

function bind() {
  $('generate-button').addEventListener('click', () => {
    state.bytes = null;
    state.name = 'pasted';
    generate();
  });

  $('source-file').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    state.bytes = bytes;
    state.name = file.name;
    $('source-input').value = new TextDecoder().decode(bytes);
    generate();
  });

  for (const btn of document.querySelectorAll('[data-fixture]')) {
    btn.addEventListener('click', () => loadFixture(btn.getAttribute('data-fixture')));
  }

  $('source-input').addEventListener('input', () => {
    state.bytes = null;
    state.name = 'pasted';
  });

  $('key-select').addEventListener('change', generate);
  $('record-set-select').addEventListener('change', generate);

  $('show-contract').addEventListener('click', () => { state.mode = 'contract'; updateRawOutput(); });
  $('show-report').addEventListener('click', () => { state.mode = 'report'; updateRawOutput(); });

  $('copy-output').addEventListener('click', async () => {
    const btn = $('copy-output');
    const text = $('raw-output').textContent;
    try {
      await navigator.clipboard.writeText(text);
      const original = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = original; }, 2000);
    } catch (_e) {}
  });

  $('download-output').addEventListener('click', () => {
    const text = $('raw-output').textContent;
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = state.mode === 'contract' ? 'contract.json' : 'report.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
  });
}

bind();
