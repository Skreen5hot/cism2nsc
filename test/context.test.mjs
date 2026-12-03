// Pinned module context: FR-2, FR-3, FR-4, FR-34 (CISM csv admission).
import { assert } from './_assert.mjs';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const SRC = new URL('../src/context.mjs', import.meta.url);
if (existsSync(fileURLToPath(SRC))) {
  const { resolveContext, checkCism, sourceFormat } = await import(SRC.href);
  const { BIBSS } = await import('../vendor/bibss/src/bibss.mjs');
  const { canonicalize: canon } = await import('../vendor/nsc-validator/src/jcs.mjs');
  const base = () => ({name:'data.json',sha256:'0123456789abcdef'.repeat(4),generatedAt:'2026-12-02T00:00:00Z'});
  const call=(fn, args, id)=>{try{return fn(...args);}catch{assert(false,`${id}: public helper does not throw`);return null;}};
  const defaults={...base(),system:'unknown',contractId:'nsc:gen:0123456789abcdef',entityName:null,recordSet:null,key:null,decidedBy:'caller'};
  assert(canon(call(resolveContext,[base()],'FR-2')?.ctx) === canon(defaults), 'FR-2: context defaults match §4, with entityName left null');
  const all={...base(),system:'source',contractId:'urn:test',entityName:'Named',recordSet:'#/rows/[]',key:'ID',decidedBy:'reviewer'};
  assert(canon(call(resolveContext,[Object.freeze(all)],'FR-2')?.ctx) === canon(all), 'FR-2: explicit well-formed context values are retained');
  assert(call(resolveContext,[{...base(),name:'😀.json',system:'é😀'}],'FR-2')?.ctx?.name==='😀.json','FR-2: valid surrogate pairs are accepted unchanged');
  assert(call(resolveContext,[{...base(),name:' data.json ',system:' '}],'FR-2')?.ctx?.name===' data.json ','FR-2: non-empty strings are preserved without an extra trimming rule');
  class C {}
  for (const value of [null,undefined,[],1,'x',new C()]) assert(call(resolveContext,[value],'FR-2')?.error?.code==='NSC-GEN-E02', 'FR-2: non-plain context is E02');
  for (const field of ['name','sha256','generatedAt']) {
    const missing=base();delete missing[field];
    assert(call(resolveContext,[missing],'FR-2')?.error?.code==='NSC-GEN-E02', `FR-2: missing ${field} is E02`);
    for(const value of ['',null,1,true]) assert(call(resolveContext,[{...base(),[field]:value}],'FR-2')?.error?.code==='NSC-GEN-E02', `FR-2: invalid ${field} ${JSON.stringify(value)} is E02`);
  }
  for(const value of ['A'.repeat(64),'g'.repeat(64),'a'.repeat(63),'a'.repeat(65)]) assert(call(resolveContext,[{...base(),sha256:value}],'FR-2')?.error?.code==='NSC-GEN-E02','FR-2: digest is 64 lower-case hex characters');
  for(const field of ['system','contractId','entityName','recordSet','key','decidedBy']) for(const value of ['',null,undefined,1,false]) {
    assert(call(resolveContext,[{...base(),[field]:value}],'FR-2')?.error?.code==='NSC-GEN-E02',`FR-2: present optional ${field} must be a non-empty string`);
  }
  for(const id of ['plain',':x','1:x','a:has space','a:']) assert(call(resolveContext,[{...base(),contractId:id}],'FR-2')?.error?.code==='NSC-GEN-E02',`FR-2: contractId ${JSON.stringify(id)} must be stableId`);
  for(const field of Object.keys(all)) assert(call(resolveContext,[{...all,[field]:'x\ud800'}],'FR-2')?.error?.code==='NSC-GEN-E02',`FR-2: unpaired surrogate in ${field} is E02`);
  for(const dt of ['2024-02-29T00:00:00Z','2000-02-29T23:59:60Z','2026-12-31T23:59:59.123Z','2026-12-02T12:00:60Z','2026-01-01T00:00:00+23:59','2026-01-01T00:00:00-23:59']) {
    assert(call(resolveContext,[{...base(),generatedAt:dt}],'FR-2')?.ctx?.generatedAt===dt,`FR-2: date-time boundary ${dt} is accepted unchanged`);
  }
  for(const dt of ['2026-02-29T00:00:00Z','1900-02-29T00:00:00Z','2026-00-01T00:00:00Z','2026-13-01T00:00:00Z','2026-01-00T00:00:00Z','2026-04-31T00:00:00Z','2026-01-32T00:00:00Z','2026-01-01T24:00:00Z','2026-01-01T00:60:00Z','2026-01-01T00:00:61Z','2026-01-01T00:00:00+24:00','2026-01-01T00:00:00+12:60','2026-01-01t00:00:00Z','2026-01-01T00:00:00z','2026-01-01','2026-01-01T00:00:00']) {
    assert(call(resolveContext,[{...base(),generatedAt:dt}],'FR-2')?.error?.code==='NSC-GEN-E02',`FR-2: malformed or out-of-range date-time ${dt} is E02`);
  }
  let invoked=false;const accessor=base();Object.defineProperty(accessor,'name',{get(){invoked=true;throw Error('getter');},enumerable:true});
  const accessed=call(resolveContext,[accessor],'FR-2');assert(!invoked && accessed?.error?.code==='NSC-GEN-E02','FR-2: context accessors are refused without being invoked (§11 plan)');
  const j=()=>BIBSS.infer('{"id":1}',{sampleSize:Number.MAX_SAFE_INTEGER}).cism;
  assert(call(checkCism,[j()],'FR-3')===null,'FR-3: real v1.7 JSON CISM passes');
  assert(call(checkCism,[BIBSS.project(j(),'cism')],'FR-3')===null,'FR-3: cism adapter output passes');
  for(const x of [null,undefined,1,[],{}, {...j(),version:'1.6'}]) assert(call(checkCism,[x],'FR-3')?.code==='NSC-GEN-E01','FR-3: unusable CISM or earlier version is E01');
  for(const field of ['root','inputSource','sampling']) {const c=j();delete c[field];assert(call(checkCism,[c],'FR-3')?.code==='NSC-GEN-E01',`FR-3: missing ${field} is E01`);}
  for(const field of ['root','inputSource','sampling']) {const c={...j(),[field]:undefined};assert(call(checkCism,[c],'FR-3')?.code==='NSC-GEN-E01',`FR-3: ${field} present but undefined is no ${field}, E01`);}
  assert(call(checkCism,[{...j(),root:null}],'FR-3')?.code==='NSC-GEN-E01','FR-3: a null root is no root node, E01');
  const csv=()=>BIBSS.infer('id,name\n1,A\n',{format:'csv',sampleSize:Number.MAX_SAFE_INTEGER}).cism;
  assert(call(checkCism,[csv()],'FR-34')===null,'FR-34: real CSV dialect passes admission');
  {const c=csv();delete c.csv;assert(call(checkCism,[c],'FR-34')?.code==='NSC-GEN-E01','FR-34: CSV without csv metadata is E01');}
  for(const field of ['delimiter','quoteChar']) for(const value of [undefined,'',null,1]) {const c=csv();c.csv[field]=value;assert(call(checkCism,[c],'FR-34')?.code==='NSC-GEN-E01',`FR-34: unusable csv.${field} is E01`);}
  for(const inputSource of ['csv','json-array','json-object','json-value']) assert(sourceFormat({inputSource})===(inputSource==='csv'?'csv':'json'),`FR-4: format for ${inputSource}`);
}
