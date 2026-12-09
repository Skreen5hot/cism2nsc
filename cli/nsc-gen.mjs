import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {NSCGen} from '../src/nsc-gen.mjs';

class UsageError extends Error {}

const VALUE_OPTIONS = {
  '--key': 'key',
  '--record-set': 'recordSet',
  '--system': 'system',
  '--delimiter': 'delimiter',
  '--contract-id': 'contractId',
  '--entity-name': 'entityName',
  '--decided-by': 'decidedBy',
};

export default function main(argv) {
  const args = argv.slice(2);
  const options = {};
  let file = null;
  let pretty = false;
  let sample = false;
  let generatedAt = null;

  try {
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === '--pretty') {
        pretty = true;
      } else if (arg === '--sample') {
        sample = true;
      } else if (arg === '--generated-at') {
        if (i + 1 >= args.length) throw new UsageError(`Option ${arg} requires a value`);
        generatedAt = args[++i];
      } else if (arg === '--entities') {
        // FR-81: a JSON file holding the entity declarations (§6.2).
        if (i + 1 >= args.length) throw new UsageError(`Option ${arg} requires a value`);
        const path = args[++i];
        let text;
        try {
          text = readFileSync(path, 'utf8');
        } catch {
          throw new UsageError(`Cannot read file: ${path}`);
        }
        try {
          options.entities = JSON.parse(text);
        } catch {
          throw new UsageError(`Not JSON: ${path}`);
        }
      } else if (Object.hasOwn(VALUE_OPTIONS, arg)) {
        if (i + 1 >= args.length) throw new UsageError(`Option ${arg} requires a value`);
        options[VALUE_OPTIONS[arg]] = args[++i];
      } else if (arg.startsWith('--')) {
        throw new UsageError(`Unknown option: ${arg}`);
      } else if (file === null) {
        file = arg;
      } else {
        throw new UsageError(`Unexpected argument: ${arg}`);
      }
    }

    if (file === null) throw new UsageError('Usage: nsc-gen <file> [options]');

    let bytes;
    try {
      bytes = new Uint8Array(readFileSync(file));
    } catch {
      throw new UsageError(`Cannot read file: ${file}`);
    }

    const sourceOptions = {
      name: basename(file),
      generatedAt: generatedAt ?? new Date().toISOString(),
      ...options,
    };
    if (sample) sourceOptions.sample = true;

    const result = NSCGen.fromSource(bytes, sourceOptions);

    for (const notice of result.notices ?? []) {
      const items = notice.items && notice.items.length > 0 ? ' ' + notice.items.join(', ') : '';
      process.stderr.write(notice.code + items + '\n');
    }

    if (!result.ok) {
      const {code, message} = result.error;
      process.stderr.write(`${code} ${message}\n`);
      process.exit(code === 'NSC-GEN-E99' ? 3 : 1);
      return;
    }

    const output = pretty
      ? JSON.stringify(result.contract, null, 2)
      : NSCGen.serialize(result.contract);
    process.stdout.write(output + '\n');
    process.exit(0);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(e.message + '\n');
      process.exit(64);
      return;
    }
    throw e;
  }
}

main(process.argv);
