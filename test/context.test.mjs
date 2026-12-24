// Pinned module context: FR-2, FR-3, FR-4, FR-90, FR-100, FR-34 (CISM csv admission).
// NSC-GEN v0.5 (docs/NSC-GEN-V0.5-SPEC.md): FR-2 admits references and targets, FR-100 checks them, and Ctx carries both (§11).
// As clarified at 1098539: each target is a plain object the vendored admit accepts (§11 lists admit as context's dependency).
import { assert } from './_assert.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const SRC = new URL('../src/context.mjs', import.meta.url);
if (existsSync(fileURLToPath(SRC))) {
  const { resolveContext, checkCism, sourceFormat } = await import(SRC.href);
  const { BIBSS } = await import('../vendor/bibss/src/bibss.mjs');
  const { canonicalize: canon } = await import('../vendor/nsc-validator/src/jcs.mjs');
  const base = () => ({name:'data.json',sha256:'0123456789abcdef'.repeat(4),generatedAt:'2026-12-02T00:00:00Z'});
  const call=(fn, args, id)=>{try{return fn(...args);}catch{assert(false,`${id}: public helper does not throw`);return null;}};
  const defaults={...base(),system:'unknown',contractId:'nsc:gen:0123456789abcdef',entityName:null,recordSet:null,key:null,decidedBy:'caller',entities:[],references:[],targets:[]};
  assert(canon(call(resolveContext,[base()],'FR-2')?.ctx) === canon(defaults), 'FR-2 FR-100: context defaults match §4, with entityName left null and Ctx.references and Ctx.targets empty');
  const all={...base(),system:'source',contractId:'urn:test',entityName:'Named',recordSet:'#/rows/[]',key:'ID',decidedBy:'reviewer'};
  assert(canon(call(resolveContext,[Object.freeze(all)],'FR-2')?.ctx) === canon({...all,entities:[],references:[],targets:[]}), 'FR-2 FR-90 FR-100: explicit well-formed context values are retained; Ctx.entities, Ctx.references and Ctx.targets are [] when absent');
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
  // FR-90 (and FR-2's clause on entities): the declarations are validated here, before any CISM is read.
  const decl=()=>({id:'user',name:'User',key:'accountId',paths:['#/issues/[]/fields/assignee','#/issues/[]/fields/reporter']});
  const second=()=>({id:'a-b_C9',key:'id',paths:['#/issues/[]/fields/project']});
  for(const entities of [[],[decl()],[decl(),second()],[{id:'x',key:'k',paths:['#/x']}]]) {
    const r=call(resolveContext,[{...base(),entities:structuredClone(entities)}],'FR-90');
    assert(Array.isArray(r?.ctx?.entities) && canon(r.ctx.entities.map(e=>[e.id,e.key,e.paths]))===canon(entities.map(e=>[e.id,e.key,e.paths])),`FR-90: well-formed entities ${JSON.stringify(entities.map(e=>e.id))} are kept in Ctx.entities`);
    assert(r?.ctx?.entities?.every(e=>!Object.hasOwn(e,'name')||e.name===(entities.find(x=>x.id===e.id)?.name??e.id)),'FR-90: a declared name is kept as given');
  }
  {const frozen=Object.freeze([Object.freeze({...decl(),paths:Object.freeze(decl().paths)})]);assert(Array.isArray(call(resolveContext,[{...base(),entities:frozen}],'FR-90')?.ctx?.entities),'FR-1 FR-90: frozen declarations are accepted');}
  class Declaration{constructor(){Object.assign(this,decl());}}
  for(const [entities,label] of [
    [{},'an object'],['user','a string'],[null,'null'],[1,'a number'],[decl(),'a declaration not in an array'],
    [[null],'an element null'],[['user'],'an element a string'],[[[]],'an element an array'],[[new Declaration()],'an element a class instance'],
    [[{...decl(),extra:1}],'an extra member'],[[{key:'k',paths:['#/x']}],'no id'],[[{id:'x',paths:['#/x']}],'no key'],[[{id:'x',key:'k'}],'no paths'],
    ...['','1user','_user','us er','a.b','ü','user:1','x\n'].map(id=>[[{...decl(),id}],`id ${JSON.stringify(id)}`]),[[{...decl(),id:1}],'an id not a string'],
    [[decl(),{...second(),id:'user'}],'a repeated id'],
    [[{...decl(),key:''}],'an empty key'],[[{...decl(),key:1}],'a key not a string'],[[{...decl(),key:null}],'a key null'],
    [[{...decl(),name:''}],'an empty name'],[[{...decl(),name:1}],'a name not a string'],[[{...decl(),name:null}],'a name null'],
    [[{...decl(),paths:[]}],'paths empty'],[[{...decl(),paths:['#/x','#/x']}],'a repeated path'],[[{...decl(),paths:[1]}],'a path not a string'],
    [[{...decl(),paths:['']}],'an empty path'],[[{...decl(),paths:'#/x'}],'paths a string'],[[{...decl(),paths:null}],'paths null'],
    // FR-2: a string the vendored validator refuses to hash cannot reach the contract as an entity name.
    [[{...decl(),name:'User\ud800'}],'a name holding an unpaired surrogate'],
  ]) assert(call(resolveContext,[{...base(),entities}],'FR-90')?.error?.code==='NSC-GEN-E02',`FR-2 FR-90: entities with ${label} is E02`);
  {const hostile=decl();Object.defineProperty(hostile,'key',{get(){throw Error('getter');},enumerable:true});
   const r=call(resolveContext,[{...base(),entities:[hostile]}],'FR-8');assert(r?.error?.code==='NSC-GEN-E02','FR-8 FR-90: a declaration whose key cannot be read is refused with E02, never thrown');}
  // FR-100 (and FR-2's clause on references and targets): the shapes are checked here; the pin, the attribute and the
  // target's identity are the references step's (FR-101 to FR-103), so a well-shaped declaration naming nothing passes.
  const fixture=n=>JSON.parse(readFileSync(new URL('./fixtures/'+n,import.meta.url),'utf8'));
  const ordersRefs=fixture('orders.references.json'),linesRefs=fixture('lines.references.json'),customers=fixture('customers.contract.json'),accounts=fixture('accounts.contract.json');
  const byKey=()=>structuredClone(ordersRefs[0]),byMatch=()=>structuredClone(linesRefs[0]),pin=()=>({...byKey().target}),AN='att:#/Account%20Number';
  const byAttribute=list=>[...list].sort((a,b)=>a.attribute<b.attribute?-1:a.attribute>b.attribute?1:0);
  const core=d=>({attribute:d.attribute,target:d.target,...(Object.hasOwn(d,'match')?{match:d.match}:{})});
  for(const [references,targets,label] of [
    [[],[],'references [] and targets []'],
    [ordersRefs,[customers],'orders.references.json with customers.contract.json'],
    [linesRefs,[accounts],'lines.references.json with accounts.contract.json'],
    [[byMatch(),byKey()],[accounts,customers],'two declarations and two targets'],
    [[{...byKey(),target:{...pin(),sha256:pin().sha256.toUpperCase()}}],[customers],'a pin in upper-case hex'],
    [[{...byKey(),attribute:'x'}],[],'an attribute that names nothing, with no target (refused later, by FR-101 and FR-102)'],
    [[{...byMatch(),attribute:'not a stable id'}],[accounts],'with match, a new id that is not a stable id (refused later, by FR-102)'],
    [[{attribute:'att:a',target:{contractId:'x',sha256:'A'.repeat(64),entity:'e'},match:[{attribute:'p',targetComponent:'q'}]}],[],'match with no name, and target members any non-empty strings'],
    [[],[{contractId:'any'}],'targets with no declaration, checked for shape only'],
  ]) {
    const r=call(resolveContext,[{...base(),references:structuredClone(references),targets:structuredClone(targets)}],'FR-100');
    assert(Array.isArray(r?.ctx?.references) && canon(byAttribute(r.ctx.references).map(core))===canon(byAttribute(references).map(core)),`FR-100: ${label}: accepted, and Ctx.references holds the declarations as given`);
    assert(Array.isArray(r?.ctx?.references) && r.ctx.references.every(d=>!Object.hasOwn(d,'name')||d.name===(references.find(x=>x.attribute===d.attribute)?.name??d.attribute.slice(4))),`FR-100: ${label}: a declared name is kept as given`);
    assert(Array.isArray(r?.ctx?.targets) && canon(r.ctx.targets)===canon(targets),`FR-100 FR-107: ${label}: Ctx.targets holds the targets in the order given`);
  }
  {const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
   const r=call(resolveContext,[{...base(),references:freeze(structuredClone(linesRefs)),targets:freeze([structuredClone(accounts)])}],'FR-100');
   assert(r?.ctx?.references?.length===1 && r?.ctx?.targets?.length===1,'FR-1 FR-100: frozen declarations and targets are accepted');}
  class Thing{constructor(){Object.assign(this,byKey());}}
  const cyclic=structuredClone(customers);cyclic.self=cyclic;
  const deepCycle=structuredClone(customers);deepCycle.entities[0].loop=deepCycle.entities;
  const getterTarget=structuredClone(customers);Object.defineProperty(getterTarget,'contractId',{get(){return 'nsc:example:customers';},enumerable:true});
  const deepAccessor=structuredClone(customers);Object.defineProperty(deepAccessor.entities[0],'name',{get(){return 'customer';},enumerable:true});
  const without=(o,k)=>{const x={...o};delete x[k];return x;};
  for(const [references,targets,label] of [
    [{},undefined,'references an object'],['att:x',undefined,'references a string'],[null,undefined,'references null'],[byKey(),undefined,'a declaration not in an array'],
    [undefined,{},'targets an object'],[undefined,customers,'a target not in an array'],[undefined,null,'targets null'],[undefined,'nsc:example:customers','targets a string'],
    [[null],[],'an element null'],[['att:x'],[],'an element a string'],[[[]],[],'an element an array'],[[new Thing()],[],'an element a class instance'],
    [[{...byKey(),extra:1}],[],'an extra member'],[[without(byKey(),'attribute')],[],'no attribute'],[[without(byKey(),'target')],[],'no target'],
    ...['',1,null].map(v=>[[{...byKey(),attribute:v}],[],`attribute ${JSON.stringify(v)}`]),
    ...[null,'nsc:example:customers',[]].map(v=>[[{...byKey(),target:v}],[],`target ${JSON.stringify(v)}`]),
    ...['contractId','sha256','entity'].map(f=>[[{...byKey(),target:without(pin(),f)}],[],`target missing ${f}`]),
    [[{...byKey(),target:{...pin(),extra:1}}],[],'target with an extra member'],
    ...[['contractId',''],['contractId',1],['entity',''],['entity',null],['sha256','a'.repeat(63)],['sha256','a'.repeat(65)],['sha256','g'.repeat(64)],['sha256',' '+'a'.repeat(63)],['sha256',1]]
      .map(([f,v])=>[[{...byKey(),target:{...pin(),[f]:v}}],[],`target.${f} ${JSON.stringify(v)}`]),
    ...[[],{},null,'att:x'].map(v=>[[{...byMatch(),match:v}],[],`match ${JSON.stringify(v)}`]),
    [[{...byMatch(),match:[{attribute:AN}]}],[],'a match entry missing targetComponent'],[[{...byMatch(),match:[{targetComponent:AN}]}],[],'a match entry missing attribute'],
    [[{...byMatch(),match:[{attribute:AN,targetComponent:AN,extra:1}]}],[],'a match entry with an extra member'],
    [[{...byMatch(),match:[{attribute:'',targetComponent:AN}]}],[],'a match entry with an empty attribute'],[[{...byMatch(),match:[{attribute:AN,targetComponent:1}]}],[],'a match entry whose targetComponent is not a string'],
    [[{...byMatch(),match:[null]}],[],'a match entry null'],[[{...byMatch(),match:[[AN,AN]]}],[],'a match entry an array'],
    [[{...byKey(),name:'customer'}],[],'name without match'],[[{...byMatch(),name:''}],[],'an empty name'],[[{...byMatch(),name:1}],[],'a name not a string'],
    [[byKey(),byKey()],[customers],'two declarations with one attribute'],[[byKey(),{...byMatch(),attribute:byKey().attribute}],[customers,accounts],'two declarations of either form with one attribute'],
    [[{...byKey(),attribute:'att:#/x\ud800'}],[],'an attribute holding an unpaired surrogate'],
    [[{...byKey(),target:{...pin(),contractId:'nsc:\ud800'}}],[],'a target.contractId holding an unpaired surrogate'],
    [[{...byKey(),target:{...pin(),entity:'ent:\udc00'}}],[],'a target.entity holding an unpaired surrogate'],
    [[{...byMatch(),name:'account\ud800'}],[],'a name holding an unpaired surrogate'],
    [[{...byMatch(),match:[{attribute:AN+'\ud800',targetComponent:AN},byMatch().match[1]]}],[],'a match entry holding an unpaired surrogate'],
    [[],[null],'a target null'],[[],['nsc:example:customers'],'a target a string'],[[],[[]],'a target an array'],[[],[new Thing()],'a target a class instance'],
    [[],[without(customers,'contractId')],'a target with no contractId'],[[],[{...customers,contractId:1}],'a target whose contractId is not a string'],[[],[{...customers,contractId:null}],'a target whose contractId is null'],
    [[],[{contractId:'nsc:\ud800'}],'a target whose contractId holds an unpaired surrogate'],
    [[],[cyclic],'a target holding a cycle'],[[],[deepCycle],'a target holding a cycle deeper down'],
    [[],[getterTarget],'a target with an accessor'],[[],[deepAccessor],'a target with an accessor deeper down'],
    ...[[NaN,'NaN'],[Infinity,'Infinity'],[undefined,'undefined'],[()=>1,'a function'],[1n,'a bigint'],[new Map(),'a Map']].map(([v,what])=>[[],[{...customers,extensions:{x:v}}],`a target holding ${what}, not a JSON value`]),
    [ordersRefs,[customers,cyclic],'a target holding a cycle beside a declaration'],
    // FR-100 (1098539): a target is a plain object the vendored admit accepts (NSC-VAL v0.4 §4.2), anything inside it included.
    ...[
      [t=>{t.entities[0].attributes[0].name='Customer\ud800';},'an unpaired surrogate in an attribute name deep in a target'],
      [t=>{t.extensions.x={'\udc00':1};},'an unpaired surrogate in a member name deep in a target'],
      [t=>{t.extensions.x=2**53;},'an integer beyond 2^53 - 1'],[t=>{t.extensions.x=-(2**53);},'an integer below -(2^53 - 1)'],
      [t=>{Object.defineProperty(t.entities[0],'hidden',{value:1,enumerable:false});},'a non-enumerable member'],
      [t=>{t.entities[0][Symbol('s')]=1;},'a symbol key'],
      [t=>{t.extensions.x=[1,,3];},'an array with a hole'],
      [t=>{t.extensions.x=new Date(0);},'a Date'],[t=>{t.extensions.x=new Thing();},'a class instance deeper down'],
      [t=>{let o=t.extensions;for(let i=0;i<200;i++){o.n={};o=o.n;}},'nesting deeper than 128 levels'],
    ].map(([edit,what])=>{const t=structuredClone(customers);edit(t);return [ordersRefs,[t],`a target holding ${what}, which admit refuses`];}),
  ]) {
    const context={...base(),...(references===undefined?{}:{references}),...(targets===undefined?{}:{targets})};
    assert(call(resolveContext,[context],'FR-100')?.error?.code==='NSC-GEN-E02',`FR-2 FR-100: ${label} is E02`);
  }
  {
    // FR-100: accepted exactly when admit accepts the target, at admit's own boundaries (depth, safe integers).
    const {admit}=await import('../vendor/nsc-validator/src/admission.mjs');
    const admits=v=>{try{admit(v);return true;}catch{return false;}};
    const nested=d=>{const t=structuredClone(customers);let o=t.extensions;for(let i=0;i<d;i++){o.n={};o=o.n;}return t;};
    const cases=[...[125,126,127,128,129].map(d=>[nested(d),`${d} more levels of nesting`]),
      ...[[2**53-1,'2^53 - 1'],[-(2**53-1),'-(2^53 - 1)'],[2**53,'2^53'],[1.5,'1.5'],[1e300,'1e300'],['\u{1F600}','a surrogate pair']].map(([x,what])=>[{...customers,extensions:{x}},`a target holding ${what}`]),
      [Object.assign(Object.create(null),customers),'a target with a null prototype']];
    assert(cases.some(([t])=>admits(t)) && cases.some(([t])=>!admits(t)),'FR-100: the boundary cases include targets admit accepts and targets it refuses');
    for(const [t,label] of cases) {
      const r=call(resolveContext,[{...base(),targets:[t]}],'FR-100');
      assert(admits(t) ? Array.isArray(r?.ctx?.targets) && r.ctx.targets.length===1 : r?.error?.code==='NSC-GEN-E02',`FR-100: ${label}: accepted exactly when the vendored admit accepts it (${admits(t)?'accepted':'E02'})`);
    }
  }
  {const hostile=byKey();Object.defineProperty(hostile,'attribute',{get(){throw Error('getter');},enumerable:true});
   const trap=new Proxy({},{get(){throw Error('trap');},ownKeys(){throw Error('trap');},getOwnPropertyDescriptor(){throw Error('trap');},getPrototypeOf(){throw Error('trap');}});
   for(const [context,label] of [[{...base(),references:[hostile]},'a declaration whose attribute cannot be read'],[{...base(),targets:[trap]},'a target that throws on every access'],[{...base(),references:trap},'references that throw on every access']])
     assert(call(resolveContext,[context],'FR-8')?.error?.code==='NSC-GEN-E02',`FR-8 FR-100: ${label} is refused with E02, never thrown`);}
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
