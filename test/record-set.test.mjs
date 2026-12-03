// Pinned module record-set: FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18.
import { assert } from './_assert.mjs';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const SRC=new URL('../src/record-set.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {selectRecordSet}=await import(SRC.href);
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const infer=(text,format)=>BIBSS.infer(text,{sampleSize:Number.MAX_SAFE_INTEGER,...(format?{format}:{})}).cism;
  const run=(c,id=null)=>{try{return selectRecordSet(c,id);}catch{assert(false,'FR-13: selectRecordSet returns a result, not an exception');return {};}};
  for(const [text,format,id,language,expression,size,req] of [
    ['id,name\n1,A\n2,B\n','csv','#','rows','*',2,'FR-10'],
    ['[{"id":1},{"id":2}]',null,'#','jsonpath','$[*]',2,'FR-11'],
    ['{"startAt":0,"issues":[{"id":1},{"id":2}]}',null,'#/issues/[]','jsonpath','$.issues[*]',2,'FR-12'],
    ['{"id":1}',null,'#','jsonpath','$',1,'FR-12'],
  ]) {
    const c=infer(text,format),r=run(c),before=canon(c);
    assert(r.node?.id===id,`${req}: source shape selects record node ${id}`);
    assert(canon(r.collectionLocator)===canon({language,expression}),`FR-14: source shape has locator ${expression}`);
    assert(r.sampleSize===size,`FR-17: source shape sample size is ${size}`);
    run(c);assert(canon(c)===before,`${req}: selecting records does not modify the CISM`);
  }
  for(const text of ['[1,2]','[[1],[2]]','[{"a":1},5]']) assert(run(infer(text))?.error?.code==='NSC-GEN-E03','FR-11: a non-object root is E03');
  assert(run(infer('1','json'))?.error?.code==='NSC-GEN-E03','FR-11: json-value scalar root is E03');
  {const c=infer('id\n1\n','csv');c.root.kind='primitive';assert(run(c)?.error?.code==='NSC-GEN-E03','FR-10: CSV root must be an object node');}
  const choice=infer('{"meta":0,"small":[{"id":1}],"large":[{"id":1},{"id":2}],"tail":9}');
  const chosen=run(choice);
  assert(chosen.node?.id==='#/large/[]','FR-12: candidate with most item occurrences wins');
  assert(canon(chosen.candidates)===canon(['#/small/[]','#/large/[]']),'FR-12: all candidate item ids retain CISM order');
  assert(canon(chosen.envelope)===canon(['#/meta','#/small','#/tail']),'FR-16: off-path root targets are envelope members');
  assert(run(infer('{"first":[{"id":1}],"second":[{"id":2}]}')).node?.id==='#/first/[]','FR-12: first candidate wins a tie');
  assert(run(infer('{"wrapper":{"rows":[{"id":1}]},"id":2}')).node?.id==='#','FR-12: nested arrays are not automatic candidates');
  const deep=infer('{"before":0,"payload":{"pre":1,"items":[{"id":1},{"id":2}],"next":"n"},"after":9}');
  const d=run(deep,'#/payload/items/[]');
  assert(d.node?.id==='#/payload/items/[]','FR-13: explicit deep recordSet selects the reachable object');
  assert(d.collectionLocator?.expression==='$.payload.items[*]','FR-14: deep locator follows property and item edges');
  assert(canon(d.envelope)===canon(['#/before','#/payload/pre','#/payload/next','#/after']),'FR-16: envelope includes off-path siblings at every depth, in CISM depth-first order');
  const nestedRoot=infer('[{"children":[{"id":1},{"id":2}]}]');
  assert(run(nestedRoot,'#/children/[]').collectionLocator?.expression==='$[*].children[*]','FR-14: a root JSON array contributes its initial wildcard');
  assert(run(infer('{"nested":{"id":1}}'),'#/nested').collectionLocator?.expression==='$.nested','FR-13: an explicit object property may be the record set');
  for(const id of ['#/missing','#/payload/items','#/before']) assert(run(deep,id)?.error?.code==='NSC-GEN-E04',`FR-13: ${id} is not a reachable object record set`);
  assert(run(infer('id\n1\n','csv'),'#')?.error?.code==='NSC-GEN-E04','FR-13: explicit recordSet is unavailable for CSV');
  const union=infer('{"v":[{"a":1},5]}');
  const member=union.root.properties[0].target.itemType.members.find(n=>n.kind==='object');
  assert(run(union,member.id)?.error?.code==='NSC-GEN-E04','FR-13: union-member edges cannot be traversed for recordSet');
  for(const [name,step] of [['Team ID',"['Team ID']"],["it's","['it\\'s']"],['a\\b',"['a\\\\b']"],['é','.é'],['a/b',"['a/b']"]]) {
    const c=infer(JSON.stringify({[name]:[{id:1}]}));
    assert(run(c).collectionLocator?.expression==='$'+step+'[*]',`FR-15: record-set property ${JSON.stringify(name)} uses the specified step`);
  }
  for(const name of ['bad\nname','\ud800']) {
    const c=infer(JSON.stringify({[name]:[{id:1}]}));
    assert(run(c)?.error?.code==='NSC-GEN-E04','FR-15: unwritable name on automatically selected path is E04');
  }
  const nullable=infer('[null,{"id":1},{"id":2}]');
  assert(run(nullable).sampleSize===2,'FR-17: null root values are subtracted from the record population');
  assert(!run(nullable).error,'FR-18: root occurrences including nulls agree with sampling.sampleSize');
  const mismatch=infer('[{"id":1}]');mismatch.sampling.sampleSize=2;
  assert(run(mismatch)?.error?.code==='NSC-GEN-E01','FR-18: inconsistent root count is E01');
  assert(!run(deep,'#/payload/items/[]').error,'FR-18: nested record count is not compared with the root sampling count');
}
