// Pinned nsc-gen: FR-1, FR-5..FR-9, FR-54, FR-55, FR-60..FR-63, FR-99, FR-107, FR-109; T-1..T-12, T-15, T-16, T-19, T-21..T-24.
// NSC-GEN v0.4.1 (docs/NSC-GEN-V0.4.1-SPEC.md at 4ce6595): null objects at a declared path are accepted (G13, D22) and
// E12 means only a sampled CISM; each multiline entry names its attribute (G14).
// NSC-GEN v0.5 (docs/NSC-GEN-V0.5-SPEC.md): build nsc-gen/1.3.0 (G25, FR-109); declared references to another contract
// (§6.3), checked after the identity (FR-9), with E14 to E16 and N11 (§9); the exit check passes the targets (FR-107).
// As clarified at 1098539: FR-62's notices on E14 to E16, FR-63's N11 items, FR-100's admit, FR-103's converted-and-matched pair.
import {assert} from './_assert.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const SRC=new URL('../src/nsc-gen.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {NSCGen:G}=await import(SRC.href);
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {NSCValidator:V}=await import('../vendor/nsc-validator/src/nsc-validator.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const {sha256Hex}=await import('../vendor/nsc-validator/vendor/sha256.mjs');
  const {evaluate,isPresent}=await import('./jsonpath-eval.mjs');
  const AT='2026-12-02T00:00:00Z',enc=new TextEncoder();
  const read=n=>readFileSync(new URL('./fixtures/'+n,import.meta.url));
  const ctx=(input,extra={})=>({name:'data.json',sha256:sha256Hex(typeof input==='string'?enc.encode(input):input),generatedAt:AT,...extra});
  const infer=t=>BIBSS.infer(t,{sampleSize:Number.MAX_SAFE_INTEGER}).cism;
  const seen=[];
  const call=(fn,args,id)=>{try{const r=fn(...args);if(r)seen.push(r);return r||{};}catch{assert(false,`${id}: NSCGen never throws`);return {};}};
  const generate=(c,context,id='FR-8')=>call(G.generate,[c,context],id);
  const from=(input,options={},id='FR-8')=>call(G.fromSource,[input,{name:'data.json',generatedAt:AT,...options}],id);
  const pairs=r=>(r.notices||[]).map(n=>[n.code,n.items??null]);
  const ser=c=>{try{return G.serialize(c);}catch{assert(false,'FR-55: serialization of a generated contract does not throw');return null;}};
  assert(G.build==='nsc-gen/1.3.0','FR-54 FR-109: NSCGen.build is the specified generator version');
  for(const [file,group] of [['teams.csv','T-1'],['jira-search.json','T-2']]) {
    const input=read(file),expected=JSON.parse(read(file.replace(/\.(csv|json)$/,'.contract.json'))),r=from(input,{name:file},group);
    assert(r.ok===true && canon(r.contract)===canon(expected),`${group}: fromSource matches the complete worked-example contract`);
    assert(r.error===null && r.report?.valid===true && r.report?.readiness?.status==='ready',`FR-60: ${file} returns a valid ready contract and its report`);
    assert(r.report?.computedSha256===expected.provenance.contractSha256 && r.contract?.provenance?.contractSha256===V.hash(expected),`FR-54: ${file} records the vendored contract digest`);
    assert(ser(r.contract)===canon(expected),`FR-55: ${file} serialization is vendored canonical JSON`);
    assert(canon(pairs(r))===canon(file==='teams.csv'?[['NSC-GEN-N08',['#/App Codes']]]:[['NSC-GEN-N01',['#/startAt','#/total']],['NSC-GEN-N02',['#/issues/[]/fields/resolution']],['NSC-GEN-N05',['#/issues/[]/fields/components']]]),`FR-63: ${file} notices and ordered items match §16/§17`);
    const info=BIBSS.infer(input,{sampleSize:Number.MAX_SAFE_INTEGER}),direct=generate(info.cism,ctx(input,{name:file}));
    assert(canon(direct.contract)===canon(expected),`FR-5: ${file} fromSource hashes complete bytes and delegates with the source context`);
    assert(canon(r.bibssDiagnostics)===canon(info.diagnostics),`FR-7: ${file} carries BIBSS diagnostics through`);
    const projected=generate(BIBSS.project(info.cism,'cism'),ctx(input,{name:file}));
    assert(canon(projected.contract)===canon(expected),`T-9: ${file} in-memory and adapter CISMs give identical contracts`);
    if(file.endsWith('.json')) {
      const records=evaluate(expected.collections[0].locator.expression,JSON.parse(input.toString('utf8')));
      for(const a of expected.entities[0].attributes) assert(records.filter(row=>isPresent(a.source.locator.expression,row)).length===a.evidence.occurrences,`T-12: ${a.name} locator presence equals evidence`);
    } else {
      const node=info.cism.root;
      for(const a of expected.entities[0].attributes) assert(node.properties.find(e=>e.name===a.source.locator.expression)?.occurrences===a.evidence.occurrences,`T-12: CSV locator ${a.name} matches its trimmed header and presence count`);
    }
  }
  const unicode=JSON.stringify({é:'😀',id:1}),utf8=enc.encode(unicode),padded=new Uint8Array(utf8.length+8);padded.set(utf8,4);
  const textForm=from(unicode),byteForm=from(utf8),viewForm=from(new Uint8Array(padded.buffer,4,utf8.length));
  assert(textForm.ok===true && canon(textForm.contract)===canon(byteForm.contract),'FR-5: text is encoded as UTF-8 and agrees with the same source bytes');
  assert(textForm.contract?.source?.artifacts?.[0]?.sha256===sha256Hex(utf8),'FR-5: non-ASCII source text is hashed as UTF-8 bytes');
  assert(viewForm.ok===true && canon(viewForm.contract)===canon(byteForm.contract),'FR-5: a Uint8Array view reads and hashes only its byteOffset and byteLength');
  const canonical=JSON.parse(read('jira-search.contract.json'));canonical.extensions['x:canonical']={'2':'two','10':'ten',nested:{b:[-0,1e-7],a:'é😀\n'}};canonical.provenance.contractSha256=V.hash(canonical);
  const canonicalBefore=canon(canonical);
  assert(ser(canonical)===canonicalBefore && canon(canonical)===canonicalBefore,'FR-55: serialization preserves input and orders integer-like names lexically at every depth');
  const shapeCases=[['[{"id":1}]','$[*]'],['{"id":1}','$'],['{"meta":0,"items":[{"id":1}]}','$.items[*]']];
  for(const [text,expr] of shapeCases) assert(from(text).contract?.collections?.[0]?.locator?.expression===expr,`T-3: source shape selects ${expr}`);
  const deep=from('{"before":1,"payload":{"children":[{"id":1}],"next":"n"},"after":2}',{recordSet:'#/payload/children/[]'});
  assert(canon(deep.contract?.extensions?.['nsc-gen:generation']?.omitted)===canon(['#/before','#/payload/next','#/after']),'T-3: deep off-path members are reported in omitted');
  const precedence=from(JSON.stringify({id:1,'bad\nname':null,empty:null,['\ud800']:null,['%uD800']:null}));
  assert(precedence.ok===true,'T-5: unwritable names are omitted without causing E99');
  assert(canon(pairs(precedence))===canon([['NSC-GEN-N02',['#/empty','#/%25uD800']],['NSC-GEN-N06',['#/bad\nname','#/%uD800']]]),'FR-63: notices are sorted by code with raw CISM item order and FR-57 escaping');
  assert(canon(precedence.contract?.extensions?.['nsc-gen:generation']?.omitted)===canon(['#/bad\nname','#/empty','#/%uD800','#/%25uD800']),'FR-63: encoded omitted ids are unique and preserve CISM traversal order');
  const duplicate=from('a,a,b\n,,3\n',{name:'duplicates.csv'});
  assert(duplicate.ok===true && canon(pairs(duplicate))===canon([['NSC-GEN-N10',['#/a','#/a_1']]]),'T-4: repeated empty headers use N10 only');
  const strings=from(JSON.stringify({id:1,lines:['a\nb','c']}));
  assert(strings.contract?.entities?.[0]?.attributes?.[1]?.value?.cardinality?.max==='*' && strings.notices?.some(n=>n.code==='NSC-GEN-N08'),'T-4: primitive string arrays retain list cardinality and multiline notice');
  assert(canon(strings.contract?.extensions?.['nsc-gen:generation']?.multiline)===canon([{node:'#/lines',attribute:'att:#/lines',count:1}]),'T-21 FR-52: the multiline entry names the array node, its attribute and the item count');
  const key=from('[{"objects":[{}],"id":1},{"objects":[],"id":2}]',{key:'id',decidedBy:'reviewer'});
  assert(key.ok===true && key.contract?.entities?.[0]?.identity?.strategy==='direct' && key.contract?.provenance?.decisions?.[0]?.by==='reviewer','T-6: a valid key overrides provisional identity with a decision');
  assert(from('{"a.b":1,"a":{"b":2}}',{key:'a.b'}).error?.code==='NSC-GEN-E07','T-6: ambiguous attribute names refuse a key');
  const evidence=from('[{"id":1,"p":{"x":1},"list":[1,null,2]},{"id":2,"p":null,"list":[]}]');
  assert(evidence.ok===true && evidence.contract?.entities?.[0]?.attributes?.find(a=>a.name==='p.x')?.evidence?.occurrences===1 && !evidence.report?.diagnostics?.some(d=>d.code==='NSC-R20'),'T-7: nullable-parent and array evidence pass NSC-R20');
  const csv='id,name\n'+Array.from({length:3840},(_,i)=>`${i},row${i}`).join('\n')+'\n';
  const all=from(csv,{name:'rows.csv'}),sample=from(csv,{name:'rows.csv',sample:true});
  assert(all.contract?.source?.artifacts?.[0]?.sha256===sha256Hex(enc.encode(csv)),'FR-5: source digest covers the complete input beyond BIBSS inputHash prefix');
  assert(all.contract?.entities?.[0]?.attributes?.[0]?.evidence?.sampleSize===3840 && all.contract?.extensions?.['nsc-gen:generation']?.sampling?.applied===false,'FR-6: default fromSource disables BIBSS sampling');
  assert(canon(sample.contract?.extensions?.['nsc-gen:generation']?.sampling)===canon({applied:true,inputRootValues:3840,sampledRootValues:2000,sampledRecords:2000}) && sample.notices?.some(n=>n.code==='NSC-GEN-N07'),'T-8: sample true preserves the two sampling populations and raises N07');
  const parents=JSON.stringify(Array.from({length:2001},(_,i)=>({children:[{id:2*i},{id:2*i+1}]})));
  assert(canon(from(parents,{sample:true,recordSet:'#/children/[]'}).contract?.extensions?.['nsc-gen:generation']?.sampling)===canon({applied:true,inputRootValues:2001,sampledRootValues:2000,sampledRecords:4000}),'T-8: 2001 sampled parents yield 4000 child records');
  const configured=from('id;amount\n1;12,50\n2;3,25\n',{name:'europe.csv',delimiter:';'});
  assert(configured.ok===true && configured.contract?.entities?.[0]?.attributes?.length===2 && configured.contract?.source?.artifacts?.[0]?.dialect?.delimiter===';' && configured.contract?.extensions?.['nsc-gen:generation']?.delimiterSource==='configured','FR-6: configured delimiter reaches BIBSS and does not reach context admission');
  const invalid=BIBSS.infer('id,value\n1,x\n',{delimiter:''}),bad=from('id,value\n1,x\n',{delimiter:''});
  assert(bad.error?.code==='NSC-GEN-E08' && bad.contract===null && canon(bad.bibssDiagnostics)===canon(invalid.diagnostics),'FR-7: no CISM becomes E08 with the original BIBSS diagnostics');
  const input='[{"id":1}]',c=infer(input),context=ctx(input),before=canon([c,context]);
  const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
  const first=generate(freeze(c),freeze(context));
  assert(first.ok===true && canon([c,context])===before,'FR-1: frozen CISM and context are accepted unchanged');
  assert(ser(first.contract)===ser(generate(c,context).contract),'T-9: repeated inputs have byte-identical contracts');
  const changed=structuredClone(c);changed.generatedAt='ignored';changed.config={ignored:true};changed.inputHash='ignored';
  assert(ser(generate(changed,context).contract)===ser(first.contract),'FR-55: unrelated CISM metadata cannot change serialized contract bytes');
  const cases=[
    ['NSC-GEN-E02',()=>generate(c,{...context,name:''})],
    ['NSC-GEN-E01',()=>generate({...c,version:'1.6'},context)],
    ['NSC-GEN-E03',()=>from('[1,2]')], ['NSC-GEN-E04',()=>from(input,{recordSet:'#/missing'})],
    ['NSC-GEN-E05',()=>from('{"x":null}')], ['NSC-GEN-E06',()=>from(',id\n1,2\n')],
    ['NSC-GEN-E07',()=>from(input,{key:'missing'})], ['NSC-GEN-E08',()=>from('{')],
    ['NSC-GEN-E09',()=>from('[{"objects":[{"id":1}]}]')],
  ];
  for(const [code,fn] of cases) {const r=fn();assert(r.ok===false && r.error?.code===code && r.contract===null && r.report===null,`T-10: ${code} has the specified refused result shape`);assert(Array.isArray(r.notices),'FR-62: a refused result carries a notices array');}
  assert(generate({...c,version:'wrong'},{...context,name:''}).error?.code==='NSC-GEN-E02','FR-9: context error precedes CISM error');
  assert(generate({...c,version:'wrong'},{...context,recordSet:'#/missing'}).error?.code==='NSC-GEN-E01','FR-9: CISM error precedes record-set error');
  assert(from('{"x":null}',{recordSet:'#/missing',key:'missing'}).error?.code==='NSC-GEN-E04','FR-9: record-set error precedes mapping and identity errors');
  assert(from('{"x":null}',{key:'missing'}).error?.code==='NSC-GEN-E05','FR-9: mapping error precedes identity error');
  assert(from('[{"objects":[{}]}]',{key:'objects'}).error?.code==='NSC-GEN-E07','FR-9: supplied key is checked before provisional-component refusal');
  const gathered=from('{"total":9,"rows":[{"id":1,"empty":null}],"other":[{"id":2}]}',{key:'missing'});
  assert(gathered.error?.code==='NSC-GEN-E07' && gathered.report===null && canon(pairs(gathered))===canon([['NSC-GEN-N01',['#/total','#/other']],['NSC-GEN-N02',['#/rows/[]/empty']],['NSC-GEN-N03',['#/rows/[]','#/other/[]']]]),'FR-62: an identity refusal retains notices gathered during record selection and mapping');
  // v0.4: declared entities through the entry point.
  const users=read('jira-users.json'),usersDecl=JSON.parse(read('jira-users.entities.json')),usersExpected=JSON.parse(read('jira-users.contract.json'));
  {
    const r=from(users,{name:'jira-users.json',entityName:'issue',entities:usersDecl},'T-15');
    assert(r.ok===true && canon(r.contract)===canon(usersExpected),'T-15: fromSource with the declarations gives jira-users.contract.json');
    assert(r.report?.computedSha256===usersExpected.provenance.contractSha256 && r.contract?.provenance?.contractSha256===V.hash(usersExpected),'FR-54: the Annex C digest is computed last with the vendored hash');
    assert(r.contract?.provenance?.generatorVersion===G.build,'FR-54: generatorVersion equals NSCGen.build');
    assert(canon(pairs(r))===canon([['NSC-GEN-N01',['#/startAt','#/total']]]),'FR-63: Annex C notices');
    const direct=generate(infer(users.toString('utf8')),ctx(users,{name:'jira-users.json',entityName:'issue',entities:usersDecl}));
    assert(canon(direct.contract)===canon(usersExpected),'FR-5: generate on the CISM with the same context gives the same contract');
    const frozenDecl=JSON.parse(JSON.stringify(usersDecl)),c=infer(users.toString('utf8')),k=ctx(users,{name:'jira-users.json',entityName:'issue',entities:frozenDecl}),before=canon([c,k]);
    const freezeAll=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freezeAll);Object.freeze(v);}return v;};
    const f=generate(freezeAll(c),freezeAll(k));
    assert(f.ok===true && canon([c,k])===before && ser(f.contract)===canon(usersExpected),'FR-1: frozen CISM and declarations are accepted unchanged');
  }
  // FR-99: entities absent and entities [] give the same result as each other, and the fixed v0.3.6-derived contracts.
  for(const [file,input] of [['teams.csv',read('teams.csv')],['jira-search.json',read('jira-search.json')],['data.json','{"total":1,"rows":[{"id":1,"o":{"k":"x"},"n":null}],"other":[{"v":1}]}'],['data.json','[{"a":[{"v":1}]}]']]) {
    const absent=from(input,{name:file}),empty=from(input,{name:file,entities:[]});
    const strip=r=>({ok:r.ok,contract:r.contract,error:r.error?.code??null,notices:pairs(r),report:r.report&&{valid:r.report.valid,status:r.report.readiness?.status,codes:(r.report.diagnostics||[]).map(d=>d.code)}});
    assert(canon(strip(absent))===canon(strip(empty)),`FR-99: ${file} with entities [] gives the result of entities absent`);
    if(file!=='data.json') assert(canon(absent.contract)===canon(JSON.parse(read(file.replace(/\.(csv|json)$/,'.contract.json')))),`FR-99 FR-109: ${file} without declarations gives its fixed contract`);
    if(absent.contract) assert(absent.contract.validation?.failOnUnresolvedReference===true && absent.contract.entities?.length===1 && absent.contract.collections?.length===1 && !absent.contract.provenance?.decisions,`FR-99: ${file} has one entity, one collection, failOnUnresolvedReference true and no declaration decision`);
  }
  // FR-9's new step: the declared entities are checked after the record set and before the attributes.
  const searchText=read('jira-search.json').toString('utf8'),searchDecl=JSON.parse(read('jira-search.entities.json'));
  const nowhere=[{id:'x',key:'id',paths:['#/nowhere']}];
  // E12 now needs a sampled CISM (FR-92): a JSON array of more root values than BIBSS's default sample, with sample: true.
  const many=JSON.stringify(Array.from({length:2001},(_,i)=>({n:i,o:i%3?{id:i}:null}))),manyDecl=[{id:'o',key:'id',paths:['#/o']}];
  for(const [r,code,why] of [
    [generate({...c,version:'1.6'},{...context,entities:'not an array'}),'NSC-GEN-E02','FR-9: entities are part of the context, checked before the CISM'],
    [generate({...c,version:'1.6'},{...context,entities:nowhere}),'NSC-GEN-E01','FR-9: the CISM before the declared entities'],
    [from(input,{recordSet:'#/missing',entities:nowhere}),'NSC-GEN-E04','FR-9: the record set before the declared entities'],
    [from('[1,2]',{entities:nowhere}),'NSC-GEN-E03','FR-9: E03 before the declared entities'],
    [from(many,{sample:true,entities:[...manyDecl,...nowhere]}),'NSC-GEN-E10','FR-9: E10 before E12'],
    [from(many,{sample:true,entities:[{...manyDecl[0],key:'missing'}]}),'NSC-GEN-E12','FR-9: E12 before E11'],
    [from(many,{entities:[{...manyDecl[0],key:'missing'}]}),'NSC-GEN-E11','FR-93: the same key unsampled is E11'],
    [from(JSON.stringify([{a:{id:'x',m:1},b:{id:1,m:[1]}}]),{entities:[{id:'t',key:'id',paths:['#/a','#/b']}]}),'NSC-GEN-E11','FR-9: E11 before E13'],
    [from(JSON.stringify([{a:{id:'x',m:1},b:{id:'y',m:[1]}}]),{entities:[{id:'t',key:'id',paths:['#/a','#/b']}],key:'missing'}),'NSC-GEN-E13','FR-9: E13 before the identity'],
    [from('[{"u":{"id":null}},{"u":null}]',{entities:[{id:'u',key:'id',paths:['#/u']}]}),'NSC-GEN-E11','FR-9: the declared entities before the attributes (E11 before E05, a null object accepted)'],
    [from(JSON.stringify(Array.from({length:2001},()=>({n:null,u:{id:null}}))),{sample:true,entities:[{id:'u',key:'id',paths:['#/u']}]}),'NSC-GEN-E12','FR-9: E12 before E11 and E05'],
    [from('a,\n1,2\n',{name:'data.csv',entities:[{id:'a',key:'a',paths:['#/a']}]}),'NSC-GEN-E10','FR-9: the declared entities before the attributes (E06)'],
    [from(users,{entities:usersDecl,key:'fields.assignee'}),'NSC-GEN-E07','FR-45: a key naming a reference attribute'],
    [from(JSON.stringify([{a:{id:'x'}},{a:{n:1}},{a:null}]),{entities:[{id:'t',key:'id',paths:['#/a']}]}),'NSC-GEN-E11','FR-93: a key missing from an object that is not null'],
    [from(JSON.stringify([{a:null,k:1},{a:null,k:2}]),{entities:[{id:'t',key:'id',paths:['#/a']}]}),'NSC-GEN-E10','FR-91: a path null in every record is not an object node'],
  ]) assert(r.ok===false && r.error?.code===code && r.contract===null && r.report===null,why);
  {
    // T-22 (G13): jira-search.json with its declaration is accepted and gives jira-search-users.contract.json.
    const expected=JSON.parse(read('jira-search-users.contract.json'));
    const r=from(searchText,{name:'jira-search.json',entities:searchDecl},'T-22');
    assert(r.ok===true && canon(r.contract)===canon(expected),'T-22: fromSource with jira-search.entities.json gives jira-search-users.contract.json');
    assert(r.report?.valid===true && r.report?.readiness?.status==='ready' && canon((r.report?.diagnostics||[]).map(d=>[d.code,d.path]))===canon([['NSC-A05','/entities/0/identity']]),'FR-60: valid and ready with only NSC-A05 at /entities/0/identity');
    assert(r.report?.computedSha256===expected.provenance.contractSha256 && r.contract?.provenance?.contractSha256===V.hash(expected),'FR-54: the jira-search-users digest is computed last with the vendored hash');
    assert(canon(pairs(r))===canon([['NSC-GEN-N01',['#/startAt','#/total']],['NSC-GEN-N02',['#/issues/[]/fields/resolution']],['NSC-GEN-N05',['#/issues/[]/fields/components']]]),'FR-63 FR-99: the notices are Annex B\'s');
    const direct=generate(infer(searchText),ctx(searchText,{name:'jira-search.json',entities:searchDecl}));
    assert(canon(direct.contract)===canon(expected),'FR-5: generate on the CISM with the same context gives the same contract');
    const sampled=from(many,{sample:true,entities:manyDecl});
    assert(sampled.error?.code==='NSC-GEN-E12' && canon(pairs(sampled))===canon([]),'FR-62: E12 carries the record-set step\'s notices only (none for a root array; no N07)');
    const unsampled=from(many,{entities:manyDecl});
    assert(unsampled.ok===true && unsampled.contract?.entities?.[1]?.attributes?.[0]?.evidence?.sampleSize===1334,'FR-92 FR-96: the same array unsampled is accepted, counting only the 1334 objects that are not null');
    const n03=from('{"total":1,"rows":[{"id":1,"o":{"k":null}}],"other":[{"v":1}]}',{entities:[{id:'o',key:'k',paths:['#/rows/[]/o']}]});
    assert(n03.error?.code==='NSC-GEN-E11' && canon(pairs(n03))===canon([['NSC-GEN-N01',['#/total','#/other']],['NSC-GEN-N03',['#/rows/[]','#/other/[]']]]),'FR-62: E11 carries N01 and N03 from the record-set step and nothing from mapping');
  }
  {
    // FR-63 with declared entities: one notice per code, items in CISM depth-first order across the record and declared entities.
    const r=from(JSON.stringify([{a:null,o:{k:'x',n:null,l:[{v:1}]},z:null,y:[{v:2}]},{a:null,o:{k:'y',n:null,l:[]},z:null,y:[]}]),{entities:[{id:'o',key:'k',paths:['#/o']}]});
    assert(r.ok===true && canon(pairs(r))===canon([['NSC-GEN-N02',['#/a','#/o/n','#/z']],['NSC-GEN-N05',['#/o/l','#/y']]]),'FR-63: record and declared notices merge by code with items in CISM order');
    assert(canon(r.contract?.extensions?.['nsc-gen:generation']?.omitted)===canon(['#/a','#/o/n','#/z']),'FR-52: omitted merges record and declared omissions in CISM order');
  }
  // ---- v0.5: declared references (§6.3) through the entry point. ----
  const customers=JSON.parse(read('customers.contract.json')),accounts=JSON.parse(read('accounts.contract.json'));
  const ordersRefs=JSON.parse(read('orders.references.json')),linesRefs=JSON.parse(read('lines.references.json'));
  const ANNEX_D={
    'customers.csv':{key:'Customer ID',entityName:'customer',contractId:'nsc:example:customers'},
    'orders.csv':{key:'Order ID',entityName:'order',contractId:'nsc:example:orders',references:ordersRefs,targets:[customers]},
    'lines.csv':{key:'Line ID',entityName:'line',contractId:'nsc:example:lines',references:linesRefs,targets:[accounts]},
  };
  const annexD=(file,extra={})=>from(read(file),{name:file,...ANNEX_D[file],...extra},'T-23');
  const noMessages=report=>report&&{...report,diagnostics:(report.diagnostics||[]).map(({message,...d})=>d)};
  for(const file of Object.keys(ANNEX_D)) {
    const expected=JSON.parse(read(file.replace('.csv','.contract.json'))),r=annexD(file),declared=!!ANNEX_D[file].references;
    assert(r.ok===true && canon(r.contract)===canon(expected),`T-23: ${file} gives ${file.replace('.csv','.contract.json')}`);
    assert(r.report?.valid===true && r.report?.readiness?.status==='ready' && (r.report?.diagnostics||[]).length===0,`FR-60: ${file} is valid and ready with no diagnostics`);
    assert(r.report?.computedSha256===expected.provenance.contractSha256 && r.contract?.provenance?.contractSha256===V.hash(expected),`FR-54: ${file}: the digest is computed last with the vendored hash`);
    assert(canon(pairs(r))===canon([]),`FR-63: ${file} raises no notice`);
    if(!r.contract) continue;
    const text=G.serialize(r.contract);
    if(declared) {
      assert(canon(noMessages(r.report))===canon(noMessages(V.validate(text,{targets:ANNEX_D[file].targets}))),`FR-107: ${file}: the report in the result is the validator's report with the supplied targets`);
      const alone=V.validate(text);
      assert(alone.valid===true && alone.readiness?.status==='blocked' && (alone.diagnostics||[]).some(d=>d.code==='NSC-X08'),`FR-107: ${file} validated without its targets is blocked by NSC-X08`);
      const direct=generate(BIBSS.infer(read(file),{format:'csv',sampleSize:Number.MAX_SAFE_INTEGER}).cism,ctx(read(file),{name:file,...ANNEX_D[file]}));
      assert(canon(direct.contract)===canon(expected),`FR-5: ${file}: generate on the CISM with the same context gives the same contract`);
    }
    // T-12 for CSV: each attribute that has a source is a trimmed header present in the stated number of rows.
    const root=BIBSS.infer(read(file),{format:'csv',sampleSize:Number.MAX_SAFE_INTEGER}).cism.root;
    for(const a of r.contract.entities[0].attributes.filter(x=>x.source)) assert(root.properties.find(e=>e.name===a.source.locator.expression)?.occurrences===a.evidence.occurrences,`T-12: ${file}: CSV locator ${a.name} matches its header and presence count`);
    assert(r.contract.entities[0].attributes.filter(x=>!x.source).every(x=>x.value?.match&&!x.evidence),`T-12: ${file}: an attribute with no source is a match reference with no evidence, and is not checked`);
  }
  // FR-107: with a declaration the exit check passes { targets }, every supplied target in the order given; without one it
  // passes no option. Observed in an isolated child, through the documented NSCValidator export; no file is changed.
  {
    const vendor=new URL('../vendor/nsc-validator/src/nsc-validator.mjs',import.meta.url).href;
    const recorder=`import {NSCValidator as original} from ${JSON.stringify(vendor+'?original')}; globalThis.__calls=[]; export const NSCValidator={...original,validate(value,options){globalThis.__calls.push(options===undefined?'none':structuredClone(options));return original.validate(value,options);}};`;
    const loader=`export async function load(url,context,next){if(url===${JSON.stringify(vendor)})return {format:'module',shortCircuit:true,source:${JSON.stringify(recorder)}};return next(url,context);}`;
    const observe=(text,options)=>{
      const script=`import {NSCGen} from ${JSON.stringify(SRC.href)};const r=NSCGen.fromSource(${JSON.stringify(text)},${JSON.stringify({generatedAt:AT,...options})});console.log(JSON.stringify({ok:r.ok,calls:globalThis.__calls}));`;
      const child=spawnSync(process.execPath,['--no-warnings','--experimental-loader','data:text/javascript,'+encodeURIComponent(loader),'--input-type=module','-e',script],{encoding:'utf8',timeout:60000,maxBuffer:16*1024*1024});
      try{return JSON.parse(child.stdout);}catch{return {};}
    };
    const orders=read('orders.csv').toString('utf8'),teamsText=read('teams.csv').toString('utf8');
    const both=observe(orders,{name:'orders.csv',...ANNEX_D['orders.csv'],targets:[accounts,customers]});
    assert(both.ok===true && both.calls?.length>0 && both.calls.at(-1)!=='none' && canon(both.calls.at(-1))===canon({targets:[accounts,customers]}),'FR-107: with a declaration, the exit check passes { targets } holding every supplied target, in the order given');
    for(const [options,label] of [[{},'no references'],[{references:[]},'references: []'],[{targets:[customers]},'targets with no declaration']]) {
      const seen=observe(teamsText,{name:'teams.csv',...options});
      assert(seen.ok===true && seen.calls?.length>0 && seen.calls.every(o=>o==='none'||(o&&typeof o==='object'&&Object.keys(o).length===0)),`FR-107: with ${label}, validate receives no option`);
    }
  }
  // FR-109: with no declared reference, the result is v0.4.1's but for generatorVersion and the digest that follows from it.
  const V041={'teams.csv':'fdba971a2091ad64ec02457f833ae4e8b306760eac207fdf09d266e1b1b3cdcd','jira-search.json':'cfe447f6d123a03443fe0b7ed784fe44bdb4a8af3d60e4b4e098172753c123cf',
    'jira-users.json':'1ecf63deb5859bddbacd3dd31d928dd696abdbb6bed35e96376916e3790491ab','jira-users-collision.json':'f2ff28aae0bd738dc284422befc70b88aec2aa90391335c3c6507d0b1672d14f',
    'jira-search-users':'2e293e4eefe47712da536460c77947f88516b70f1a5a605cbd91084e54e726b2'};
  const strip109=r=>({ok:r.ok,contract:r.contract,error:r.error?.code??null,notices:pairs(r),report:r.report&&{valid:r.report.valid,status:r.report.readiness?.status,codes:(r.report.diagnostics||[]).map(d=>[d.code,d.path])}});
  for(const [label,file,options] of [['teams.csv','teams.csv',{}],['jira-search.json','jira-search.json',{}],['jira-users.json','jira-users.json',{entityName:'issue',entities:usersDecl}],
    ['jira-users-collision.json','jira-users-collision.json',{entityName:'issue',entities:usersDecl}],['jira-search-users','jira-search.json',{entities:searchDecl}]]) {
    const plainRun=from(read(file),{name:file,...options});
    const at041=plainRun.contract&&structuredClone(plainRun.contract);
    if(at041){at041.provenance.generatorVersion='nsc-gen/1.2.0';delete at041.provenance.contractSha256;}
    assert(plainRun.ok===true && plainRun.contract?.provenance?.generatorVersion==='nsc-gen/1.3.0' && at041 && V.hash(at041)===V041[label],`FR-109: ${label}: the contract is v0.4.1's with generatorVersion nsc-gen/1.3.0 and its digest recomputed`);
    for(const [extra,how] of [[{references:[]},'references: []'],[{targets:[customers]},'targets with no declaration'],[{references:[],targets:[customers,accounts]},'references: [] and two targets']])
      assert(canon(strip109(from(read(file),{name:file,...options,...extra})))===canon(strip109(plainRun)),`FR-109: ${label}: adding ${how} changes nothing`);
  }
  // FR-62: E14 to E16 come after the identity step and carry every notice gathered before them; report and contract null.
  const searchNotices=[['NSC-GEN-N01',['#/startAt','#/total']],['NSC-GEN-N02',['#/issues/[]/fields/resolution']],['NSC-GEN-N05',['#/issues/[]/fields/components']]];
  const pinOf=(t,entity='ent:#')=>({contractId:t.contractId,sha256:V.hash(t),entity});
  for(const [refs,targets,code] of [
    [[{attribute:'att:#/issues/[]/fields/nope',target:pinOf(customers)}],[customers],'NSC-GEN-E14'],
    [[{attribute:'att:#/issues/[]/key',target:pinOf(customers)}],[],'NSC-GEN-E15'],
    [[{attribute:'att:#/issues/[]/key',target:pinOf(accounts)}],[accounts],'NSC-GEN-E16'],
  ]) {
    const r=from(searchText,{name:'jira-search.json',references:refs,targets});
    assert(r.ok===false && r.error?.code===code && r.contract===null && r.report===null && canon(pairs(r))===canon(searchNotices),`FR-62: ${code} on jira-search.json carries Annex B's notices, and no contract or report`);
  }
  {
    const r=from(users,{name:'jira-users.json',entityName:'issue',entities:usersDecl,references:[{attribute:'att:user/accountId',target:pinOf(customers)}],targets:[customers]});
    assert(r.error?.code==='NSC-GEN-E14' && canon(pairs(r))===canon([['NSC-GEN-N01',['#/startAt','#/total']]]),'FR-62: E14 on a declared entity\'s key carries the notices gathered before it (N01)');
    const s=from(csv,{name:'rows.csv',sample:true,references:[{attribute:'att:#/name',target:pinOf(customers)}]});
    assert(s.error?.code==='NSC-GEN-E15' && canon(pairs(s))===canon([['NSC-GEN-N07',null]]),'FR-62: E15 on a sampled input carries N07, gathered before it');
    // FR-62 (1098539): E14 to E16 carry the notices of every step that finished, assembly's N09 included, but no N11.
    const f=from('a^b\n1^2\n3^4\n',{name:'fallback.csv',references:[{attribute:'att:#/a^b',target:pinOf(customers)}]});
    assert(f.error?.code==='NSC-GEN-E15' && canon(pairs(f))===canon([['NSC-GEN-N09',null]]),'FR-62: E15 on a CSV read with the fallback delimiter carries N09');
    const teamsRef={attribute:'att:#/Team%20ID',target:pinOf(customers)};
    const raised=from(read('teams.csv'),{name:'teams.csv',references:[teamsRef],targets:[customers]});
    assert(raised.ok===true && canon(pairs(raised))===canon([['NSC-GEN-N08',['#/App Codes']],['NSC-GEN-N11',['att:#/Team%20ID']]]),'FR-63 FR-103: control: teams.csv\'s integer Team ID declared to a string key raises N11, after N08');
    const later=from(read('teams.csv'),{name:'teams.csv',references:[teamsRef,{attribute:'att:#/Zzz',target:pinOf(customers)}],targets:[customers]});
    assert(later.error?.code==='NSC-GEN-E14' && canon(pairs(later))===canon([['NSC-GEN-N08',['#/App Codes']]]),'FR-62: when a later declaration fails (E14), the N11 an earlier one raised is not carried; N08 is');
  }
  // N11 (FR-103, FR-63): written, listed by attribute id, merged with the other notices in code order; valid and ready.
  {
    const text=JSON.stringify({total:2,items:[{id:'O-1',customer:1},{id:'O-2',customer:2}]});
    const r=from(text,{references:[{attribute:'att:#/items/[]/customer',target:pinOf(customers)}],targets:[customers]});
    assert(r.ok===true && r.report?.readiness?.status==='ready' && canon(pairs(r))===canon([['NSC-GEN-N01',['#/total']],['NSC-GEN-N11',['att:#/items/[]/customer']]]),'FR-63 FR-103: an integer declared to a string key is written; N11 lists its attribute id, after N01');
    assert(r.contract?.contractVersion==='1.1' && r.contract?.profile==='nsc-exec/2' && r.contract?.entities?.[0]?.attributes?.[1]?.value?.kind==='reference','FR-105: the contract with the reference is 1.1 under nsc-exec/2');
    // FR-57, FR-63 (1098539): N11's items are attribute ids written exactly as the contract writes them.
    const teamsT=from(read('teams.csv'),{name:'teams.csv',key:'Team ID',entityName:'team',contractId:'nsc:example:teams'}).contract;
    const p=teamsT&&from(read('orders.csv'),{name:'orders.csv',...ANNEX_D['orders.csv'],references:[{attribute:'att:#/Customer%20ID',target:pinOf(teamsT)}],targets:[teamsT]});
    assert(p?.ok===true && p.report?.readiness?.status==='ready' && canon(pairs(p))===canon([['NSC-GEN-N11',['att:#/Customer%20ID']]]),'FR-63 FR-103: att:#/Customer%20ID declared to an integer key: the N11 item is exactly att:#/Customer%20ID, not att:#/Customer%2520ID');
  }
  // FR-9: the references step comes after the identity and before the exit check; the context (references, targets) first.
  {
    const bad=[{attribute:'att:#/Customer%20ID',target:{...pinOf(customers),sha256:'a'.repeat(64)}}];
    const ordersText=read('orders.csv');
    for(const [r,code,why] of [
      [from(ordersText,{name:'orders.csv',key:'missing',references:bad,targets:[customers]}),'NSC-GEN-E07','FR-9: E07 before E15'],
      [from('[{"objects":[{"id":1}]}]',{references:bad,targets:[customers]}),'NSC-GEN-E09','FR-9: E09 before E15'],
      [from('[{"x":null}]',{references:[{attribute:'att:#/nope',target:pinOf(customers)}],targets:[customers]}),'NSC-GEN-E05','FR-9: E05 before E14'],
      [from(users,{entities:[{id:'x',key:'id',paths:['#/nowhere']}],references:[{attribute:'att:#/nope',target:pinOf(customers)}],targets:[customers]}),'NSC-GEN-E10','FR-9: E10 before E14'],
      [generate({...c,version:'1.6'},{...context,references:'not an array'}),'NSC-GEN-E02','FR-9 FR-100: references are part of the context, checked before the CISM'],
      [generate({...c,version:'1.6'},{...context,targets:[{entities:[]}]}),'NSC-GEN-E02','FR-9 FR-100: targets are part of the context, checked before the CISM'],
      [generate({...c,version:'1.6'},{...context,references:bad,targets:[customers]}),'NSC-GEN-E01','FR-9: the CISM before the declared references'],
      [from(ordersText,{name:'orders.csv',references:[{attribute:'att:#/Total',target:pinOf(customers)},{attribute:'att:#/Order%20ID',target:{...pinOf(customers),sha256:'b'.repeat(64)}}],targets:[customers]}),'NSC-GEN-E15','FR-9 FR-108: one declaration of two fails its pin: E15, though the other (later by attribute, given first) is usable'],
      [from(read('lines.csv'),{name:'lines.csv',...ANNEX_D['lines.csv'],references:[{...linesRefs[0],target:{...linesRefs[0].target,sha256:'b'.repeat(64)}},{attribute:'att:#/Account%20Number',target:pinOf(customers)}],targets:[accounts,customers]}),'NSC-GEN-E16',
        'FR-9 FR-103 (1098539): a conversion first by attribute, otherwise valid, whose attribute a later declaration with a wrong digest matches: E16'],
    ]) assert(r.ok===false && r.error?.code===code && r.contract===null && r.report===null,why);
  }
  // FR-108: nothing in the result depends on the order of references or targets.
  {
    const refs=[...linesRefs,{attribute:'att:#/Amount',target:pinOf(customers)}];
    const a=from(read('lines.csv'),{name:'lines.csv',...ANNEX_D['lines.csv'],references:refs,targets:[accounts,customers]});
    const b=from(read('lines.csv'),{name:'lines.csv',...ANNEX_D['lines.csv'],references:[...refs].reverse(),targets:[customers,accounts]});
    assert(a.ok===true && ser(a.contract)===ser(b.contract) && canon(pairs(a))===canon(pairs(b)) && canon(pairs(a))===canon([['NSC-GEN-N11',['att:#/Amount']]]),'FR-108: references and targets in reversed order give identical bytes and notices');
  }
  const cyclic={};cyclic.self=cyclic;
  const hostile=new Proxy({},{get(){throw Error('trap');},ownKeys(){throw Error('trap');},getOwnPropertyDescriptor(){throw Error('trap');},getPrototypeOf(){throw Error('trap');}});
  for(const [refs,targets] of [[[hostile],undefined],[hostile,undefined],[undefined,[hostile]],[undefined,[cyclic]],[ordersRefs,[cyclic]],[ordersRefs,hostile]]) {
    const k={...context,...(refs===undefined?{}:{references:refs}),...(targets===undefined?{}:{targets})};
    const r=generate(c,k);assert(r.ok===false && r.error?.code==='NSC-GEN-E02' && r.contract===null,'FR-8 FR-100: hostile or cyclic references and targets are refused with E02, never thrown');
  }
  // FR-100 (1098539): a target the vendored admit refuses is E02, whatever lies deep inside it.
  for(const [edit,what] of [[t=>{t.entities[0].attributes[0].name='Customer\ud800';},'an unpaired surrogate in an attribute name'],[t=>{t.extensions.x=2**53;},'an integer beyond 2^53 - 1'],[t=>{t.extensions.x=[1,,3];},'a hole']]) {
    const t=structuredClone(customers);edit(t);
    const r=from(read('orders.csv'),{name:'orders.csv',...ANNEX_D['orders.csv'],targets:[t]});
    assert(r.ok===false && r.error?.code==='NSC-GEN-E02' && r.contract===null,`FR-2 FR-100: a target holding ${what} deep inside is E02`);
  }
  for(const value of [null,undefined,[],1,'',true,Symbol('value'),1n,()=>1,new Date(0),new Map(),cyclic,hostile]) {
    const r=generate(value,context);assert(typeof r.ok==='boolean' && r.error && r.contract===null,'FR-8: hostile CISM values return refused results without throwing');
    const q=generate(c,value);assert(typeof q.ok==='boolean' && q.error && q.contract===null,'FR-8: hostile contexts return refused results without throwing');
  }
  const accessor={...context};Object.defineProperty(accessor,'name',{get(){throw Error('getter');},enumerable:true});
  assert(generate(c,accessor).ok===false,'FR-8: throwing context accessors never escape');
  for(const value of [null,undefined,1,true,Symbol('value'),1n,()=>1,cyclic,hostile]) assert(from(value).ok===false,'FR-8: unsupported raw inputs return a refusal without throwing');
  const cyclicCism=infer(input);cyclicCism.root.properties.push({name:'self',target:cyclicCism.root,occurrences:1,totalPopulation:1});
  assert(generate(cyclicCism,context).ok===false,'FR-8: a cycle in an otherwise populated CISM never escapes as an exception');
  let seed=0x1a27c39d;const next=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
  for(let i=0;i<500;i++) {
    const n=next()%10000,kind=i%16;
    const inputs=[JSON.stringify([{id:n,s:'x'}]),JSON.stringify({items:[{id:n}],total:1}),JSON.stringify([{objects:[{}],id:n}]),'{"x":null}','{"x":[]}','[{"objects":[{}]}]','[1,2]','a,b\n,\n',',id\n1,2\n',JSON.stringify({id:n,'':1,'bad\n':null}),JSON.stringify({p:{id:n},nulls:[null]}),JSON.stringify({id:n,mixed:[1,true,'x']}),JSON.stringify([{id:n,u:1},{id:n+1,u:{}}]),JSON.stringify({id:n,lines:['a\nb']}),`id,text\n${n},"a\nb"\n`,JSON.stringify([{u:1},{u:{}}])];
    const expected={3:'NSC-GEN-E05',4:'NSC-GEN-E05',5:'NSC-GEN-E09',6:'NSC-GEN-E03',7:'NSC-GEN-E05',8:'NSC-GEN-E06',15:'NSC-GEN-E09'}[kind];
    const r=from(inputs[kind]);
    assert(expected ? r.ok===false && r.error?.code===expected : r.ok===true && r.report?.valid===true && r.report?.readiness?.status==='ready',`T-11: seeded case ${i} class ${kind} has its declared ${expected||'ready'} outcome`);
    assert(r.error?.code!=='NSC-GEN-E99','FR-61: supported-source corpus must never hide an unexpected E99');
  }
  // Public dependency fault injection in an isolated child. No vendored or source file is changed.
  // The ESM loader replaces only the documented NSCValidator export, keeping its real hash.
  const fixture=JSON.parse(read('jira-search.contract.json'));
  const invalidContract=structuredClone(fixture);delete invalidContract.kind;
  const blockedContract=structuredClone(fixture);blockedContract.source.artifacts[0].mediaType='application/xml';blockedContract.provenance.contractSha256=V.hash(blockedContract);
  const fault=V.validate(new Proxy({},{getPrototypeOf(){throw Error('trap');}}));
  for(const report of [V.validate(invalidContract),V.validate(blockedContract),fault]) {
    const vendor=new URL('../vendor/nsc-validator/src/nsc-validator.mjs',import.meta.url).href;
    const replacement=`import {NSCValidator as original} from ${JSON.stringify(vendor+'?original')}; export const NSCValidator={...original,validate(value){return typeof value==='string'?${JSON.stringify(report)}:{valid:false,build:'NON_TEXT',readiness:{status:'not-assessed'}};}};`;
    const loader=`export async function load(url,context,next){if(url===${JSON.stringify(vendor)})return {format:'module',shortCircuit:true,source:${JSON.stringify(replacement)}};return next(url,context);}`;
    const script=`import {NSCGen} from ${JSON.stringify(SRC.href)};import {BIBSS} from ${JSON.stringify(new URL('../vendor/bibss/src/bibss.mjs',import.meta.url).href)};console.log(JSON.stringify(NSCGen.generate(BIBSS.infer('{"id":1}').cism,${JSON.stringify(context)})));`;
    const child=spawnSync(process.execPath,['--experimental-loader','data:text/javascript,'+encodeURIComponent(loader),'--input-type=module','-e',script],{encoding:'utf8',timeout:30000});
    let r;try{r=JSON.parse(child.stdout);}catch{r={};}
    assert(child.status===0 && r.ok===false && r.contract===null && r.error?.code==='NSC-GEN-E99','FR-61: invalid, blocked and failed exit reports each cause E99');
    assert(r.report?.build===report.build && r.report?.assessment===report.assessment && r.report?.readiness?.status===report.readiness.status,'FR-60: exit check validates serialized text and attaches its actual report');
  }
  for(const r of seen) {
    const codes=(r.notices||[]).map(n=>n.code);
    assert(canon(codes)===canon([...new Set(codes)].sort()),'FR-63: every public result has at most one notice per code, ordered by code');
    assert(r.ok ? r.error===null && r.contract!==null : r.contract===null && r.error!==null,'FR-62: contract, error and ok remain consistent');
  }
}
