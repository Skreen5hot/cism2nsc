import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {NSCGen} from '../src/nsc-gen.mjs';

export default function main(argv) {
  const args = argv.slice(2);
  let file = null;
  const options = {};
  let pretty = false;
  let generatedAt = null;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--key' || a === '--record-set' || a === '--system' || a === '--delimiter' || a === '--generated-at') {
      if (i + 1 >= args.length) {
        process.stderr.write('Missing value for ' + a + '\n');
        process.exitCode = 64;
        return;
      }
      const v = args[++i];
      if (a === '--key') options.key = v;
      else if (a === '--record-set') options.recordSet = v;
      else if (a === '--system') options.system = v;
      else if (a === '--delimiter') options.delimiter = v;
      else generatedAt = v;
    } else if (a === '--sample') {
      options.sample = true;
    } else if (a === '--pretty') {
      pretty = true;
    } else if (a.startsWith('--')) {
      process.stderr.write('Unknown option: ' + a + '\n');
      process.exitCode = 64;
      return;
    } else if (file === null) {
      file = a;
    } else {
      process.stderr.write('Unexpected argument: ' + a + '\n');
      process.exitCode = 64;
      return;
    }
  }

  if (file === null) {
    process.stderr.write('Usage: nsc-gen <file> [options]\n');
    process.exitCode = 64;
    return;
  }

  let bytes;
  try {
    bytes = new Uint8Array(readFileSync(file));
  } catch (e) {
    process.stderr.write('Could not read file: ' + file + '\n');
    process.exitCode = 64;
    return;
  }

  options.name = basename(file);
  options.generatedAt = generatedAt !== null ? generatedAt : new Date().toISOString();

  const result = NSCGen.fromSource(bytes, options);

  const notices = Array.isArray(result && result.notices) ? result.notices : [];
  for (const n of notices) {
    const suffix = n && n.items && n.items.length ? ' ' + n.items.join(', ') : '';
    process.stderr.write(n.code + suffix + '\n');
  }

  if (!result || !result.ok) {
    const err = (result && result.error) || {code: 'NSC-GEN-E99', message: 'Unknown failure.'};
    process.stderr.write(err.code + ' ' + err.message + '\n');
    process.exitCode = err.code === 'NSC-GEN-E99' ? 3 : 1;
    return;
  }

  const out = pretty
    ? JSON.stringify(result.contract, null, 2)
    : NSCGen.serialize(result.contract);
  process.stdout.write(out + '\n');
  process.exitCode = 0;
}

main(process.argv);
