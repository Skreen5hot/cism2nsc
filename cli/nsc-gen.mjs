#!/usr/bin/env node
// cli/nsc-gen.mjs -- NSC-GEN's command line (NSC-GEN v0.5 §10, FR-80 to FR-83).
//
//   node cli/nsc-gen.mjs <file> [options]
//
// A thin wrapper over NSCGen.fromSource. It reads the source file as bytes, passes the
// options of FR-81 and FR-83, prints the contract to standard output (canonical, or
// indented by two spaces with --pretty), writes notices and errors to standard error, and
// sets the exit code of FR-82. Generation, validation and serialization are the library's;
// this script only parses arguments and reads files. Node-only APIs, and the clock when
// --generated-at is absent (FR-81), are confined to this file.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import process from 'node:process';
import { NSCGen } from '../src/nsc-gen.mjs';

// Exit codes (FR-82).
const EXIT_OK = 0;        // a contract was printed
const EXIT_REFUSED = 1;   // NSC-GEN-E01 to NSC-GEN-E16
const EXIT_INTERNAL = 3;  // NSC-GEN-E99
const EXIT_USAGE = 64;    // a usage error, an unreadable file, or a JSON option file that is not JSON

const SYNOPSIS = 'usage: node cli/nsc-gen.mjs <file> [--key <name>] [--record-set <id>] [--system <name>]'
  + ' [--delimiter <character>] [--contract-id <id>] [--entity-name <name>] [--decided-by <name>]'
  + ' [--entities <file>] [--references <file>] [--target <file>]... [--sample] [--pretty]'
  + ' [--generated-at <date-time>]';

// Options taking a string, passed to fromSource as the member named (FR-81).
const STRING_OPTIONS = new Map([
  ['--key', 'key'],
  ['--record-set', 'recordSet'],
  ['--system', 'system'],
  ['--delimiter', 'delimiter'],
  ['--contract-id', 'contractId'],
  ['--entity-name', 'entityName'],
  ['--decided-by', 'decidedBy'],
  ['--generated-at', 'generatedAt'],
]);

// Options naming a JSON file, read as UTF-8, parsed, and passed as the member named (FR-81, FR-83).
const JSON_OPTIONS = new Map([
  ['--entities', 'entities'],
  ['--references', 'references'],
]);

// The one repeatable option: each file is a target contract, passed in the order given (FR-83).
const TARGET_OPTION = '--target';

const FLAGS = new Set(['--sample', '--pretty']);

// A failure of the command line itself, before the library is called: exit 64 (FR-82).
class CliError extends Error {
  constructor(message, usage = false) {
    super(message);
    this.usage = usage;
  }
}

// Fatal, so a file that is not UTF-8 is refused rather than read with replacement characters.
// A leading byte order mark is dropped, as RFC 8259 §8.1 permits a JSON parser to do.
const utf8 = new TextDecoder('utf-8', { fatal: true });

function oneLine(text) {
  return String(text).replace(/\s*[\r\n]+\s*/g, ' ').trim();
}

function parseArgs(argv) {
  const parsed = { files: [], strings: new Map(), json: [], targets: [], flags: new Set() };
  const seen = new Set();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      parsed.files.push(arg);
      continue;
    }
    const known = STRING_OPTIONS.has(arg) || JSON_OPTIONS.has(arg) || arg === TARGET_OPTION || FLAGS.has(arg);
    if (!known) throw new CliError(`unknown option ${arg}`, true);
    if (arg !== TARGET_OPTION && seen.has(arg)) throw new CliError(`${arg} is given more than once`, true);
    seen.add(arg);
    if (FLAGS.has(arg)) {
      parsed.flags.add(arg);
      continue;
    }
    if (i + 1 >= argv.length) throw new CliError(`${arg} needs a value`, true);
    const value = argv[++i];
    if (arg === TARGET_OPTION) parsed.targets.push(value);
    else if (JSON_OPTIONS.has(arg)) parsed.json.push([arg, value]);
    else parsed.strings.set(STRING_OPTIONS.get(arg), value);
  }
  if (parsed.files.length === 0) throw new CliError('no input file', true);
  if (parsed.files.length > 1) throw new CliError(`one input file expected, ${parsed.files.length} given`, true);
  return parsed;
}

function readBytes(path, what) {
  try {
    return new Uint8Array(readFileSync(path));
  } catch (e) {
    throw new CliError(`cannot read ${what} ${path}: ${e && e.message ? e.message : e}`);
  }
}

function readJson(path, option) {
  const bytes = readBytes(path, `the ${option} file`);
  let text;
  try {
    text = utf8.decode(bytes);
  } catch {
    throw new CliError(`the ${option} file ${path} is not UTF-8`);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new CliError(`the ${option} file ${path} is not JSON: ${e && e.message ? e.message : e}`);
  }
}

// The source bytes and the fromSource options (FR-80, FR-81, FR-83). A member is passed
// only when its option is given, so the library's defaults apply otherwise.
function buildOptions(parsed) {
  const file = parsed.files[0];
  const input = readBytes(file, 'the input file');
  const options = { name: basename(file) };
  for (const [member, value] of parsed.strings) options[member] = value;
  for (const [option, path] of parsed.json) options[JSON_OPTIONS.get(option)] = readJson(path, option);
  if (parsed.targets.length > 0) options.targets = parsed.targets.map((path) => readJson(path, TARGET_OPTION));
  if (parsed.flags.has('--sample')) options.sample = true;
  if (!Object.hasOwn(options, 'generatedAt')) options.generatedAt = new Date().toISOString();
  return { input, options };
}

// FR-80: the code, then a space and the items joined by ", " when there are any.
function noticeLine(notice) {
  const items = Array.isArray(notice?.items) ? notice.items : [];
  return items.length > 0 ? `${notice.code} ${items.join(', ')}` : String(notice?.code);
}

// FR-82: 1 for E01 to E16; 3 for E99 and for anything else unexpected.
function exitCodeFor(code) {
  const m = /^NSC-GEN-E(\d{2})$/.exec(code);
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 16 ? EXIT_REFUSED : EXIT_INTERNAL;
}

function main(argv) {
  let parsed;
  let input;
  let options;
  try {
    parsed = parseArgs(argv);
    ({ input, options } = buildOptions(parsed));
  } catch (e) {
    if (!(e instanceof CliError)) throw e;
    process.stderr.write(`nsc-gen: ${oneLine(e.message)}${e.usage ? ` (${SYNOPSIS})` : ''}\n`);
    return EXIT_USAGE;
  }

  const result = NSCGen.fromSource(input, options);
  let diagnostics = '';
  for (const notice of Array.isArray(result?.notices) ? result.notices : []) diagnostics += noticeLine(notice) + '\n';

  if (result?.ok === true && result.contract != null) {
    const text = parsed.flags.has('--pretty')
      ? JSON.stringify(result.contract, null, 2)
      : NSCGen.serialize(result.contract);
    if (diagnostics) process.stderr.write(diagnostics);
    process.stdout.write(text + '\n');
    return EXIT_OK;
  }

  const error = result?.error;
  if (error && typeof error.code === 'string') {
    process.stderr.write(diagnostics + `${error.code} ${error.message ?? ''}\n`);
    return exitCodeFor(error.code);
  }
  process.stderr.write(diagnostics + 'nsc-gen: the library returned neither a contract nor an error\n');
  return EXIT_INTERNAL;
}

// process.exitCode, not process.exit(), so output written to a pipe is flushed before exit.
try {
  process.exitCode = main(process.argv.slice(2));
} catch (e) {
  process.stderr.write(`nsc-gen: internal error: ${oneLine(e && e.message ? e.message : e)}\n`);
  process.exitCode = EXIT_INTERNAL;
}
