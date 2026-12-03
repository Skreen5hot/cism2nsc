// Pinned module ids: FR-15, FR-22, FR-57; public exports of spec §11 only.
import { assert } from './_assert.mjs';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const SRC = new URL('../src/ids.mjs', import.meta.url);
if (existsSync(fileURLToPath(SRC))) {
  const { encodeId, isProfileName, propertyStep, isWellFormed, writeNodeId } = await import(SRC.href);
  for (const [s, expected] of [
    ['#/Team ID', '#/Team%20ID'], ['#/%20', '#/%2520'], ['% %', '%25%20%25'],
    ['#/a\u00a0b\ufeff', '#/a%C2%A0b%EF%BB%BF'], ['\t\r\n', '%09%0D%0A'],
    ['\u2028\u2029', '%E2%80%A8%E2%80%A9'], ['#/~0/~1/[]/é/😀', '#/~0/~1/[]/é/😀'],
    ["a'b\\c.d:!", "a'b\\c.d:!"], ['\u0000\u0085', '\u0000\u0085'], ['\ud800', '\ud800'],
  ]) assert(encodeId(s) === expected, `FR-22: encodeId ${JSON.stringify(s)} changes only percent and whitespace`);
  for (const cp of [0x0b,0x0c,0x1680,0x2000,0x2001,0x2002,0x2003,0x2004,0x2005,0x2006,0x2007,0x2008,0x2009,0x200a,0x202f,0x205f,0x3000]) {
    const s=String.fromCodePoint(cp), expected=[...new TextEncoder().encode(s)].map(b=>'%'+b.toString(16).toUpperCase().padStart(2,'0')).join('');
    assert(encodeId(s) === expected, `FR-22: ECMAScript whitespace U+${cp.toString(16)} is encoded as UTF-8 bytes`);
  }
  for (const name of ['a','_x9','é','😀','a\u00a0b','\ufeff']) {
    assert(isProfileName(name) === true, `FR-15: ${JSON.stringify(name)} is a profile name`);
    assert(propertyStep(name) === '.'+name, `FR-15: a profile name uses a dot step ${JSON.stringify(name)}`);
  }
  for (const [name, step] of [['',"['']"],['1a',"['1a']"],['Team ID',"['Team ID']"],['a.b',"['a.b']"],['a/b',"['a/b']"],['a~b',"['a~b']"],["it's","['it\\'s']"],['a\\b',"['a\\\\b']"],['"',"['\"']"]]) {
    assert(isProfileName(name) === false, `FR-15: ${JSON.stringify(name)} needs a quoted step`);
    assert(propertyStep(name) === step, `FR-15: the property step escapes quote and backslash ${JSON.stringify(name)}`);
  }
  for (const name of ['a\n','\u0000','\u001f','a\ud800','\udc00']) assert(propertyStep(name) === null, `FR-15: unwritable name ${JSON.stringify(name)} returns null`);
  for (const s of ['', 'plain', '😀', '\ud800\udc00', 'x\udbff\udfffy']) assert(isWellFormed(s) === true, `FR-15: well-formed UTF-16 ${JSON.stringify(s)}`);
  for (const s of ['\ud800','\udfff','x\ud800y','\udc00\ud800','\ud800\ud800']) assert(isWellFormed(s) === false, `FR-15: unpaired surrogate ${JSON.stringify(s)} is detected`);
  for (const [s, expected] of [['#/a%20','#/a%2520'],['#/\ud800','#/%uD800'],['\udc00%uD800','%uDC00%25uD800'],['\ud800a\udfff','%uD800a%uDFFF'],['#/é/😀/\n','#/é/😀/\n'],['\ud800\udc00','\ud800\udc00']]) {
    assert(writeNodeId(s) === expected, `FR-57: writeNodeId ${JSON.stringify(s)} escapes only percent and unpaired surrogates`);
  }
}
