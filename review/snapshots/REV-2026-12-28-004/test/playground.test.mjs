// Pinned playground: FR-70..FR-79 (T-14, with the entities input and the entity column). Pure view model and HTML structure, as §10 scopes them.
// NSC-GEN v0.5 (docs/NSC-GEN-V0.5-SPEC.md): FR-76's multi-line cell is the sum of the counts of the multiline entries that
// name the row's attribute (G26); a reference to another contract reads "reference to <entity> in <contractId>"; an
// attribute with no source and no evidence (FR-104's match form) has empty locator and present cells.
// NSC-GEN v0.5.1 (docs/NSC-GEN-V0.5.1-SPEC.md, T-26): the page declares references and holds their targets (G27); with a
// held target that matches the pin, the kind names the target's entity and key (G28); toTargetsView lists each target
// with its contractId, digest, entities and keys, and the attributes that pin it (G29).
import {assert} from './_assert.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SRC=new URL('../playground/view-model.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {toViewModel,toTargetsView}=await import(SRC.href);
  const {NSCValidator:V}=await import('../vendor/nsc-validator/src/nsc-validator.mjs');
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {sha256Hex}=await import('../vendor/nsc-validator/vendor/sha256.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const read=n=>readFileSync(new URL('./fixtures/'+n+'.contract.json',import.meta.url),'utf8');
  const run=(r,options={sampled:false})=>{try{return toViewModel(r,options)||{};}catch{assert(false,'FR-74: view model returns without throwing');return {};}};
  const result=name=>{const contract=JSON.parse(read(name));return {ok:true,contract,report:V.validate(contract),notices:name==='teams'?[{code:'NSC-GEN-N08',message:'A notice.',items:['#/App Codes']}]:[{code:'NSC-GEN-N01',message:'Envelope.',items:['#/startAt','#/total']},{code:'NSC-GEN-N02',message:'No values.',items:['#/issues/[]/fields/resolution']},{code:'NSC-GEN-N05',message:'Opaque.',items:['#/issues/[]/fields/components']}],error:null};};
  for(const name of ['teams','jira-search']) {
    const r=result(name),before=canon(r),vm=run(r),attrs=r.contract.entities[0].attributes;
    assert(vm.verdict==='READY' && vm.verdictKey==='ready','FR-74 T-14: successful result has READY text and ready key');
    const counts=[attrs[0].evidence.sampleSize,attrs.length,r.contract.extensions['nsc-gen:generation'].omitted.length];
    assert(typeof vm.summary==='string' && !/[\r\n]/.test(vm.summary) && counts.every(n=>new RegExp('(^|\\D)'+n+'(\\D|$)').test(vm.summary)),'FR-75: one-line summary carries examined-record, attribute and omitted-member counts');
    const entries=r.contract.extensions['nsc-gen:generation'].multiline;
    const sum=id=>{const named=entries.filter(x=>x.attribute===id);return named.length?String(named.reduce((s,x)=>s+x.count,0)):'';};
    const expected=attrs.map(a=>[r.contract.entities[0].name,a.name,a.value.kind,String(a.value.cardinality.max),a.source.locator.expression,`${a.evidence.occurrences} of ${a.evidence.sampleSize}`,sum(a.id)]);
    assert(canon(vm.rows)===canon(expected),'FR-76: attribute rows have the seven specified columns, the entity first, present counts and the multiline entries naming the attribute, summed');
    if(name==='teams') assert(canon(vm.rows?.map(row=>[row[1],row[6]]))===canon([['Team ID',''],['Team Name',''],['App Codes','2'],['Maintainer','']]),'FR-76 T-14: teams.csv\'s App Codes shows 2 in the multi-line column, every other row nothing');
    assert(canon((vm.notices||[]).map(n=>[n.code,n.items]))===canon(r.notices.map(n=>[n.code,n.items||[]])),'FR-77: view notices retain codes, ordered items and array shape');
    const eligible=attrs.filter(a=>a.value.kind!=='object'&&a.value.cardinality.max===1).map(a=>a.name),options=vm.keyOptions||[];
    assert(eligible.every(n=>options.includes(n)) && options.filter(n=>n!==''&&n!=='none').every(n=>eligible.includes(n)),'FR-78: key options contain eligible names and exclude opaque or list attributes');
    for(const [text,value] of [[vm.contractText,r.contract],[vm.reportText,r.report]]) {
      let parsed;try{parsed=JSON.parse(text);}catch{parsed=null;}
      assert(parsed!==null && canon(parsed)===canon(value),'FR-79: contract and report output contain the actual JSON values');
      assert(typeof text==='string' && /\n  "/.test(text) && !/\n\t/.test(text),'FR-79: contract and report are shown with two-space indentation');
    }
    assert(canon(r)===before,'FR-74: pure view-model conversion leaves the result unchanged');
  }
  {
    // FR-75, FR-76, FR-78 on the Annex C result: entity column, rows entity by entity, references, key options.
    const contract=JSON.parse(read('jira-users')),r={ok:true,contract,report:V.validate(contract),notices:[{code:'NSC-GEN-N01',message:'Envelope.',items:['#/startAt','#/total']}],error:null};
    const before=canon(r),vm=run(r);
    assert(vm.verdict==='READY' && vm.verdictKey==='ready','FR-74: Annex C is READY');
    assert(canon(vm.rows)===canon([
      ['issue','key','string','1','$.key','3 of 3',''],
      ['issue','fields.summary','string','1','$.fields.summary','3 of 3',''],
      ['issue','fields.assignee','reference to User','1','$.fields.assignee.accountId','3 of 3',''],
      ['issue','fields.reporter','reference to User','1','$.fields.reporter.accountId','3 of 3',''],
      ['User','accountId','string','1','$.accountId','6 of 6',''],
      ['User','displayName','string','1','$.displayName','5 of 6',''],
      ['User','active','boolean','1','$.active','1 of 6',''],
    ]),'FR-76: Annex C rows go entity by entity, with the entity\'s name first and kind "reference to User" for a reference');
    assert(typeof vm.summary==='string' && !/[\r\n]/.test(vm.summary) && [3,2].every(n=>new RegExp('(^|\\D)'+n+'(\\D|$)').test(vm.summary)),'FR-75: the Annex C summary is one line with the records examined and the entities written');
    const options=(vm.keyOptions||[]).filter(n=>n!==''&&n!=='none');
    assert(canon([...options].sort())===canon(['fields.summary','key']),'FR-78: key options hold the record entity\'s eligible names only, without the references or the User\'s attributes');
    assert(canon(r)===before,'FR-74: the Annex C result is unchanged by the view model');
  }
  {
    // FR-75, FR-76, FR-78 on the Annex D results (§19): a reference to another contract, and FR-104's match attribute.
    const customers=JSON.parse(read('customers')),accounts=JSON.parse(read('accounts'));
    for(const [name,targets,rows,keys,numbers] of [
      ['orders',[customers],[
        ['order','Order ID','string','1','Order ID','3 of 3',''],
        ['order','Customer ID','reference to ent:# in nsc:example:customers','1','Customer ID','3 of 3',''],
        ['order','Total','decimal','1','Total','3 of 3',''],
      ],['Order ID','Total'],[3,0]],
      ['lines',[accounts],[
        ['line','Line ID','string','1','Line ID','4 of 4',''],
        ['line','Account Number','string','1','Account Number','4 of 4',''],
        ['line','Line Code','string','1','Line Code','4 of 4',''],
        ['line','Amount','integer','1','Amount','4 of 4',''],
        ['line','account','reference to ent:# in nsc:example:accounts','1','','',''],
      ],['Account Number','Amount','Line Code','Line ID'],[4,5,0]],
    ]) {
      const contract=JSON.parse(read(name)),r={ok:true,contract,report:V.validate(contract,{targets}),notices:[],error:null};
      const before=canon(r),vm=run(r);
      assert(vm.verdict==='READY' && vm.verdictKey==='ready',`FR-74 T-14: ${name}.csv's result is READY`);
      assert(canon(vm.rows)===canon(rows),`FR-76 T-14: ${name}.csv's rows: a reference to another contract reads "reference to <entity> in <contractId>", as pinned; an attribute with no source and no evidence has empty locator and present cells`);
      assert(typeof vm.summary==='string' && !/[\r\n]/.test(vm.summary) && numbers.every(n=>new RegExp('(^|\\D)'+n+'(\\D|$)').test(vm.summary)),`FR-75: ${name}.csv's summary is one line with the records examined, the attributes written and the members left out`);
      const options=(vm.keyOptions||[]).filter(n=>n!==''&&n!=='none');
      assert(canon([...options].sort())===canon(keys),`FR-78: ${name}.csv's key options hold the record entity's eligible names, without the references`);
      for(const [text,value] of [[vm.contractText,r.contract],[vm.reportText,r.report]]) {let parsed;try{parsed=JSON.parse(text);}catch{parsed=null;}assert(parsed!==null && canon(parsed)===canon(value),`FR-79: ${name}.csv's contract and report output contain the actual JSON values`);}
      assert(canon(r)===before,`FR-74: ${name}.csv's result is unchanged by the view model`);
    }
  }
  {
    // G26 (FR-76): docs/examples/v0.4.1/jira-users-multiline.json with its declaration and entityName "issue". The User's
    // displayName has two multiline entries, 1 at assignee and 2 at reporter, and shows their sum, 3.
    const contract=JSON.parse(readFileSync(new URL('../docs/examples/v0.4.1/jira-users-multiline.contract.json',import.meta.url),'utf8'));
    const r={ok:true,contract,report:V.validate(contract),notices:[{code:'NSC-GEN-N01',message:'Envelope.',items:['#/startAt','#/total']},{code:'NSC-GEN-N08',message:'Multi-line.',items:['#/issues/[]/fields/summary','#/issues/[]/fields/assignee/displayName','#/issues/[]/fields/reporter/displayName']}],error:null};
    const vm=run(r);
    assert(canon(vm.rows)===canon([
      ['issue','key','string','1','$.key','3 of 3',''],
      ['issue','fields.summary','string','1','$.fields.summary','3 of 3','1'],
      ['issue','fields.assignee','reference to User','1','$.fields.assignee.accountId','2 of 3',''],
      ['issue','fields.reporter','reference to User','1','$.fields.reporter.accountId','3 of 3',''],
      ['User','accountId','string','1','$.accountId','5 of 5',''],
      ['User','displayName','string','1','$.displayName','5 of 5','3'],
      ['User','active','boolean','1','$.active','1 of 5',''],
    ]),'FR-76 T-14: the multi-line column shows 1 for the issue\'s fields.summary and 3 (1 + 2) for User\'s displayName, the sum of the entries naming it (G26)');
  }
  {
    // T-26 (v0.5.1): FR-76's kind text with a held target, and FR-111 to FR-114's targets view.
    const customers=JSON.parse(read('customers')),accounts=JSON.parse(read('accounts'));
    const C={name:'customers.contract.json',contract:customers},A={name:'accounts.contract.json',contract:accounts};
    const CUST='0b659b18ac7aa5bff0f84f28d4da958595473b1dd6226e119e31c9101c2369a1',ACC='643fe1d7f8e963016321d61ed40ef09ac8ec2839024010a98acaedaeb79ea1ff';
    const tv=(targets,contract)=>{if(typeof toTargetsView!=='function'){assert(false,'FR-114: view-model.mjs exports toTargetsView');return [];}try{return toTargetsView(targets,contract);}catch{assert(false,'FR-114: toTargetsView returns without throwing');return [];}};
    const resultOf=(name,targets)=>{const contract=JSON.parse(read(name));return {ok:true,contract,report:V.validate(contract,{targets}),notices:[],error:null};};
    const orders=resultOf('orders',[customers]),lines=resultOf('lines',[accounts]);
    {
      const before=canon([orders,C]),vm=run(orders,{sampled:false,targets:[C]});
      assert(canon(vm.rows?.[1])===canon(['order','Customer ID','reference to customer (key Customer ID) in nsc:example:customers','1','Customer ID','3 of 3','']),'FR-76 T-26: with customers.contract.json held, the reference names the target\'s entity and key (G28)');
      assert(canon(vm.targets)===canon([{name:'customers.contract.json',contractId:'nsc:example:customers',sha256:CUST,entities:['customer (ent:#), key Customer ID'],pinnedBy:['Customer ID']}]),'FR-113 FR-114 T-26: the targets view lists customers.contract.json with its contractId, digest, entity and key, pinned by Customer ID');
      assert(canon([orders,C])===before,'FR-114: the view model leaves its result and the held targets unchanged');
    }
    {
      const vm=run(lines,{sampled:false,targets:[A]});
      assert(vm.rows?.[4]?.[2]==='reference to account (key Account Number + Line Code) in nsc:example:accounts','FR-76 FR-112 T-26: a reference by match names the composite key, its components joined by " + "');
      assert(canon(vm.targets)===canon([{name:'accounts.contract.json',contractId:'nsc:example:accounts',sha256:ACC,entities:['account (ent:#), key Account Number + Line Code'],pinnedBy:['account']}]),'FR-113 T-26: accounts.contract.json is listed with its composite key, pinned by account');
    }
    {
      const none=run(orders),other=run(orders,{sampled:false,targets:[A]}),two=run(orders,{sampled:false,targets:[A,C]});
      assert(none.rows?.[1]?.[2]==='reference to ent:# in nsc:example:customers' && canon(none.targets)===canon([]),'FR-76 FR-114 T-26: without the targets option the kind reads as pinned, and the targets view is empty');
      assert(other.rows?.[1]?.[2]==='reference to ent:# in nsc:example:customers' && canon(other.targets?.map(t=>t.pinnedBy))===canon([[]]),'FR-111 T-26: a held target that matches no pin is pinned by nothing, and the kind reads as pinned');
      assert(canon(two.targets?.map(t=>[t.name,t.pinnedBy]))===canon([['accounts.contract.json',[]],['customers.contract.json',['Customer ID']]]),'FR-113 T-26: two targets are listed in the order given');
    }
    {
      // FR-111, FR-113 (REV-2026-12-28-001 RV-02): the digest is part of the match, and only the first matching target
      // is pinned. The copy keeps the contractId and the entity id, but its renamed entity gives it another digest.
      const copy=structuredClone(customers);copy.entities[0].name='client';copy.provenance.contractSha256=V.hash(copy);
      const K={name:'copy.contract.json',contract:copy},C1={name:'first.contract.json',contract:customers},C2={name:'second.contract.json',contract:customers};
      assert(V.hash(copy)!==CUST,'T-26: the renamed copy has a digest of its own');
      const alone=run(orders,{sampled:false,targets:[K]}),three=run(orders,{sampled:false,targets:[K,C1,C2]});
      assert(alone.rows?.[1]?.[2]==='reference to ent:# in nsc:example:customers' && canon(alone.targets?.map(t=>t.pinnedBy))===canon([[]]),'FR-111 T-26: a target with the pinned contractId and entity but another digest does not match');
      assert(three.rows?.[1]?.[2]==='reference to customer (key Customer ID) in nsc:example:customers','FR-111 T-26: the kind names the entity of the first target whose digest matches, not the renamed copy');
      assert(canon(three.targets?.map(t=>t.pinnedBy))===canon([[],['Customer ID'],[]]),'FR-113 T-26: only the first held target that matches is pinned; the copy and the second match are not');
    }
    {
      const upper=structuredClone(orders);upper.contract.entities[0].attributes[1].value.targetEntity.contract.sha256=CUST.toUpperCase();
      const vm=run(upper,{sampled:false,targets:[C]});
      assert(vm.rows?.[1]?.[2]==='reference to customer (key Customer ID) in nsc:example:customers' && canon(vm.targets?.[0]?.pinnedBy)===canon(['Customer ID']),'FR-111 T-26: a pin written in upper-case hex still matches its target');
    }
    {
      const prov=structuredClone(customers);prov.entities[0].identity={strategy:'provisional',components:['att:#/Customer%20ID']};
      const ghost=structuredClone(accounts);ghost.entities[0].identity.components=['att:#/Account%20Number','att:#/Missing'];
      const views=tv([{name:'list.json',contract:[1,2]},{name:'prov.json',contract:prov},{name:'ghost.json',contract:ghost}],null);
      assert(Array.isArray(views)&&views.length===3&&views.every(v=>typeof v?.sha256==='string'&&canon(v.pinnedBy)===canon([])),'FR-114 T-26: one view per target, each with a digest string, and pinned by nothing with no contract');
      assert(views[0]?.name==='list.json'&&views[0]?.contractId===''&&canon(views[0]?.entities)===canon([]),'FR-114 T-26: a target that is not a plain object has no contractId and no entities');
      assert(canon(views[1]?.entities)===canon(['customer (ent:#), no key (provisional)']),'FR-112 T-26: a provisional entity is written with no key');
      assert(canon(views[2]?.entities)===canon(['account (ent:#), key Account Number + att:#/Missing']),'FR-112 T-26: a component that no attribute holds is written as its id');
    }
    {
      // FR-114 (REV-2026-12-28-003 RV-01): values in a target that cannot be converted to text are written as the empty
      // string, so they change neither the verdict, nor the rows, nor the other target's view.
      const X={name:'extra.contract.json',contract:{contractId:'nsc:example:extra',entities:[{id:{toString:0}},{id:'ent:x',name:{toString:0}}]}};
      const XV={name:'extra.contract.json',contractId:'nsc:example:extra',entities:[' (), no key','ent:x (ent:x), no key'],pinnedBy:[]};
      const ok=run(orders,{sampled:false,targets:[C,X]});
      assert(ok.verdict==='READY' && canon(ok.rows?.[1])===canon(['order','Customer ID','reference to customer (key Customer ID) in nsc:example:customers','1','Customer ID','3 of 3','']),'FR-114 T-26: a target holding values that cannot be converted to text leaves a ready verdict and the Customer ID row unchanged');
      assert(canon(ok.targets?.map(t=>[t.name,t.pinnedBy]))===canon([['customers.contract.json',['Customer ID']],['extra.contract.json',[]]]),'FR-113 FR-114 T-26: both targets are listed in order, customers pinned by Customer ID and the extra target by nothing');
      const x=ok.targets?.[1]||{};
      assert(canon({name:x.name,contractId:x.contractId,entities:x.entities,pinnedBy:x.pinnedBy})===canon(XV) && typeof x.sha256==='string','FR-114 T-26: an entity id that is not a string is written as the empty string, and a name that is not a string falls back to the id');
      const no=run({ok:false,contract:null,report:null,notices:[],error:{code:'NSC-GEN-E02',message:'Bad target.'}},{sampled:false,targets:[C,X]});
      assert(no.verdict==='REFUSED: NSC-GEN-E02 — Bad target.' && canon(no.targets?.map(t=>[t.name,t.pinnedBy]))===canon([['customers.contract.json',[]],['extra.contract.json',[]]]),'FR-113 FR-114 T-26: for a refused result the verdict stays the result\'s, and both targets are listed, pinned by nothing');
      const named=tv([{name:{toString:0},contract:customers}],null);
      assert(named.length===1 && named[0]?.name==='' && canon(named[0]?.entities)===canon(['customer (ent:#), key Customer ID']),'FR-114 T-26: a target whose name is not a string is named with the empty string');
    }
    {
      const refused=run({ok:false,contract:null,report:null,notices:[],error:{code:'NSC-GEN-E15',message:'No target.'}},{sampled:false,targets:[C]});
      assert(refused.targets?.length===1 && refused.targets[0].contractId==='nsc:example:customers' && canon(refused.targets[0].pinnedBy)===canon([]),'FR-113 FR-114 T-26: for a refused result the held targets are listed, pinned by nothing');
      assert(canon(tv([],orders.contract))===canon([]),'FR-114 T-26: toTargetsView with no targets is empty');
      const before=canon([C,orders.contract]),views=tv([C],orders.contract);
      assert(canon([C,orders.contract])===before,'FR-114: toTargetsView leaves its arguments unchanged');
      assert(canon(views)===canon(run(orders,{sampled:false,targets:[C]}).targets),'FR-114: the view model\'s targets are toTargetsView of the held targets and the result contract');
    }
  }
  const duplicate=result('jira-search');duplicate.contract.entities[0].attributes[1].name='key';
  duplicate.contract.provenance.contractSha256=V.hash(duplicate.contract);duplicate.report=V.validate(duplicate.contract);
  assert(!run(duplicate).keyOptions?.includes('key'),'FR-78: a name held by two attributes is excluded from key options');
  // FR-78 (REV-2026-12-24-024): the no-key option is the empty string, so a field named none is an option of its own.
  const GEN=new URL('../src/nsc-gen.mjs',import.meta.url);
  if(existsSync(fileURLToPath(GEN))) {
    const {NSCGen}=await import(GEN.href);
    const text='none,x\nA,1\nB,2\n',at='2026-12-02T00:00:00Z';
    const plain=NSCGen.fromSource(text,{name:'a.csv',generatedAt:at}),keyed=NSCGen.fromSource(text,{name:'a.csv',generatedAt:at,key:'none'});
    for(const [r,label] of [[plain,'with no key'],[keyed,'regenerated with key none']]) {
      const k=run(r).keyOptions;
      assert(Array.isArray(k)&&k[0]===''&&k.filter(n=>n==='').length===1&&k.includes('none')&&k.includes('x'),`FR-78: ${label}, the key options are the empty string first, then the names, and a field named none is its own option`);
    }
    assert(plain.ok&&plain.contract.entities[0].identity.strategy==='provisional','FR-78: the default option passes no key, so the identity stays provisional');
    assert(keyed.ok&&keyed.contract.entities[0].identity.strategy==='direct'&&canon(keyed.contract.entities[0].identity.components)===canon(['att:#/none']),'FR-78: choosing the field named none passes key "none", which gives direct identity on that column');
  }
  const candidate=result('jira-search');candidate.notices.push({code:'NSC-GEN-N03',message:'Candidates.',items:['#/first/[]','#/second/[]']});
  assert(canon(run(candidate).recordSetOptions)===canon(['#/first/[]','#/second/[]']),'FR-78: record-set options come from the candidate item ids');
  const absent={ok:false,contract:null,report:null,notices:[{code:'NSC-GEN-N09',message:'Fallback.'}],error:{code:'NSC-GEN-E07',message:'Refused.'}};
  const refused=run(absent);
  assert(refused.verdictKey==='refused' && typeof refused.verdict==='string' && refused.verdict.startsWith('REFUSED: NSC-GEN-E07'),'FR-74: refused result displays REFUSED and its code');
  assert(Array.isArray(refused.rows)&&refused.rows.length===0 && typeof refused.contractText==='string' && typeof refused.reportText==='string','FR-76: absent contract produces no attribute rows and string output fields');
  assert(canon(refused.notices?.map(n=>[n.code,n.items]))===canon([['NSC-GEN-N09',[]]]),'FR-77: notices without items become empty item arrays in the view model');
  assert(canon(run({...result('teams'),notices:[]}).notices)===canon([]),'FR-77: no notices produces an empty view-model notice list');
  const sampled=result('teams'),data='Team ID\n'+Array.from({length:2001},(_,i)=>String(i)).join('\n')+'\n',cism=BIBSS.infer(data).cism;
  sampled.contract.entities[0].attributes=sampled.contract.entities[0].attributes.slice(0,1);
  sampled.contract.entities[0].attributes[0].evidence={sampleSize:2000,occurrences:2000,observedValueCount:2000,typeDistribution:{integer:2000}};
  sampled.contract.source.artifacts[0].sha256=sha256Hex(new TextEncoder().encode(data));
  sampled.contract.extensions['nsc-gen:generation'].multiline=[];
  sampled.contract.extensions['nsc-gen:generation'].sampling={applied:true,inputRootValues:cism.sampling.inputSize,sampledRootValues:cism.sampling.sampleSize,sampledRecords:cism.root.occurrences};
  sampled.contract.provenance.contractSha256=V.hash(sampled.contract);sampled.report=V.validate(sampled.contract);sampled.notices=[{code:'NSC-GEN-N07',message:'Sample.'}];
  assert(run(sampled,{sampled:true}).summary?.includes('sample of 2000 records'),'FR-75: a sampled result includes the specified sample-of-records phrase');
  // Read actual HTML tags and attributes, accepting case, quote style, order and unquoted values.
  const htmlPath=new URL('../index.html',import.meta.url),html=existsSync(fileURLToPath(htmlPath))?readFileSync(htmlPath,'utf8'):'';
  const clean=html.replace(/<!--[\s\S]*?-->/g,'');
  const decode=s=>s.replace(/&#x([0-9a-f]+);?|&#([0-9]+);?|&(quot|apos|amp|lt|gt);/gi,(_,h,d,n)=>h?String.fromCodePoint(parseInt(h,16)):d?String.fromCodePoint(Number(d)):({quot:'"',apos:"'",amp:'&',lt:'<',gt:'>'}[n.toLowerCase()]));
  const attrsOf=raw=>{const attrs={};for(const [,k,a,b,c] of raw.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attrs[k.toLowerCase()]=decode(a??b??c??'');return attrs;};
  const tags=[...clean.matchAll(/<([a-z][\w:-]*)\b([^>]*)>/gi)].map(([,name,raw])=>({name:name.toLowerCase(),attrs:attrsOf(raw)}));
  const has=(id,name)=>tags.some(t=>t.attrs.id===id&&(!name||t.name===name));
  const mainPath=s=>{try{return decodeURIComponent(new URL(s,'https://nsc-gen.invalid/').pathname)==='/playground/main.mjs';}catch{return false;}};
  const scripts=[...clean.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].map(([,raw,body])=>({attrs:attrsOf(raw),body}));
  assert(scripts.some(s=>(s.attrs.type||'').toLowerCase()==='module'&&(s.attrs.src?mainPath(s.attrs.src):/\bimport\b/.test(s.body)&&[...s.body.matchAll(/["']([^"']+)["']/g)].some(m=>mainPath(m[1])))),'FR-70: root HTML loads playground/main.mjs as a module');
  assert(tags.some(t=>t.name==='meta'&&(t.attrs.name||'').toLowerCase()==='viewport'&&/width\s*=\s*device-width/i.test(t.attrs.content||'')&&/initial-scale\s*=\s*1(?:\D|$)/i.test(t.attrs.content||'')),'FR-70: HTML has the specified viewport');
  const styles=[...clean.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)];
  assert(styles.length===1 && styles[0][1].trim().split(/\r\n|\r|\n/).length<=60,'FR-70: HTML contains exactly one style element of at most 60 content lines');
  assert(!tags.some(t=>t.name==='link'&&(t.attrs.rel||'').toLowerCase()==='stylesheet'||['script','img'].includes(t.name)&&/^(?:https?:)?\/\//i.test(t.attrs.src||'')),'FR-70: HTML loads no external stylesheet, image or script');
  assert(has('source-input','textarea') && tags.some(t=>t.name==='input'&&t.attrs.id==='source-file'&&(t.attrs.type||'').toLowerCase()==='file') && tags.some(t=>t.name==='input'&&t.attrs.id==='delimiter-input'&&(!t.attrs.type||t.attrs.type.toLowerCase()==='text')) && has('generate-button','button'),'FR-71: source, file, delimiter and generate controls have their specified elements');
  const NAMED=['system-input','contract-id-input','entity-name-input','decided-by-input'];
  assert(NAMED.every(id=>tags.some(t=>t.name==='input'&&t.attrs.id===id&&(!t.attrs.type||t.attrs.type.toLowerCase()==='text')&&!t.attrs.value)),'FR-71: page has empty text inputs for system, contract id, entity name and decided by');
  const mainUrl=new URL('../playground/main.mjs',import.meta.url),mainSource=existsSync(fileURLToPath(mainUrl))?readFileSync(mainUrl,'utf8'):'';
  assert(NAMED.every(id=>mainSource.includes(id)),'FR-73: main.mjs reads each of the four inputs');
  assert(mainSource!=='' && !/value\s*=\s*["']none["']/.test(mainSource) && !/[!=]==?\s*["']none["']|["']none["']\s*[!=]==?/.test(mainSource),'FR-78: main.mjs uses no option value "none" to stand for no key, and compares no key with "none"');
  // Helper text (§10): exact hint per control, linked by aria-describedby; exact placeholder per text input.
  const HELP=[
    ['delimiter-input','auto','Leave empty to detect comma, semicolon, tab or |. Type one character to force it, e.g. ; for a European Excel export.'],
    ['system-input','e.g. workday','The system the data was exported from. Recorded as source.system. Empty means unknown.'],
    ['contract-id-input','e.g. nsc:hr-employees',"One stable id per data source, the same for every new export of it: prefix:name, no spaces. SDD keeps your mapping decisions only while it stays the same. Empty means an id made from this file's hash, which changes with every file."],
    ['entity-name-input','e.g. employee','What one record is, as a singular noun. Empty means row (CSV) or record (JSON).'],
    ['decided-by-input','e.g. your name','Who chose the key; recorded with that choice. Empty means caller.'],
    ['key-select',null,'The field that uniquely identifies each record. none keeps the identity provisional. A field missing or empty in any record is refused (E07).'],
    ['record-set-select',null,'For JSON holding several lists: which list holds the records.'],
    ['entities-input','e.g. [{"id": "user", "key": "accountId", "paths": ["#/issues/[]/fields/assignee"]}]','Optional, JSON. Nested objects to make entities of their own: an id, the key member, and the paths, written as node ids like those in the notices. Several paths may share one entity. Empty means none.'],
    ['references-input','e.g. [{"attribute": "att:#/Customer%20ID", "target": {"contractId": "nsc:example:customers", "sha256": "...", "entity": "ent:#"}}]',"Optional, JSON. Fields that refer to a record in another contract: the field's attribute id, and the target's contract id, sha256 and entity id, as Target contracts lists them. Add match to refer by several fields. Empty means none."],
    ['target-files',null,'The contracts your references point to, as JSON files. Choosing files replaces those chosen before.'],
  ];
  const squash=t=>decode(t.replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim();
  const textOf=id=>{for(const m of clean.matchAll(/<([a-z][\w:-]*)\b([^>]*)>/gi)) if(attrsOf(m[2]).id===id){const rest=clean.slice(m.index+m[0].length),close=rest.search(new RegExp('<\\/'+m[1]+'\\s*>','i'));return close<0?null:squash(rest.slice(0,close));}return null;};
  for(const [id,placeholder,hint] of HELP) {
    const control=tags.find(t=>t.attrs.id===id&&(t.name==='input'||t.name==='select'||t.name==='textarea'));
    assert(!!control && (control.attrs['aria-describedby']||'').split(/\s+/).includes(id+'-hint'),`Helper text: ${id} names ${id}-hint in aria-describedby`);
    assert(textOf(id+'-hint')===hint,`Helper text: ${id}-hint holds exactly the specified hint`);
    if(placeholder!==null) assert(control?.attrs.placeholder===placeholder,`Helper text: ${id} has the placeholder ${placeholder}`);
  }
  // record-set-field holds the select, its label and its hint, so all three hide together (nesting-aware).
  const innerOf=id=>{for(const m of clean.matchAll(/<([a-z][\w:-]*)\b([^>]*)>/gi)) if(attrsOf(m[2]).id===id){const name=m[1].toLowerCase(),re=new RegExp('<(\\/?)'+name+'\\b[^>]*>','gi');re.lastIndex=m.index+m[0].length;let depth=1,x;while((x=re.exec(clean))){depth+=x[1]?-1:1;if(depth===0)return clean.slice(m.index+m[0].length,x.index);}return null;}return null;};
  const field=innerOf('record-set-field'),inField=field===null?[]:[...field.matchAll(/<([a-z][\w:-]*)\b([^>]*)>/gi)].map(([,n,raw])=>({name:n.toLowerCase(),attrs:attrsOf(raw)}));
  assert(inField.some(t=>t.name==='select'&&t.attrs.id==='record-set-select') && inField.some(t=>t.attrs.id==='record-set-select-hint') && inField.some(t=>t.name==='label'&&t.attrs.for==='record-set-select'),'Helper text: record-set-field holds the record-set select, its label and its hint');
  assert(mainSource.includes('record-set-field'),'Helper text: main.mjs shows and hides record-set-field');
  assert(mainSource.includes('(auto)'),'FR-78: main.mjs offers the (auto) record-set option');
  assert(['teams.csv','jira-search.json','jira-users.json','orders.csv','lines.csv'].every(f=>tags.some(t=>t.name==='button'&&t.attrs['data-fixture']===f)),'FR-72 T-26: five fixture buttons identify the supplied files');
  assert(has('entities-input','textarea') && textOf('entities-input')==='','FR-71: the page has an entities text area, empty by default');
  assert([...clean.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label\s*>/gi)].some(([,raw,inner])=>attrsOf(raw).for==='entities-input'||/\bid\s*=\s*["']?entities-input["'\s>]/i.test(inner)),'FR-71: the entities text area has a visible label');
  assert(mainSource.includes('entities-input'),'FR-73: main.mjs reads the entities input');
  assert(mainSource.includes('jira-users.entities.json'),'FR-72: main.mjs loads jira-users.entities.json with the jira-users.json fixture');
  // T-26 (v0.5.1): the references controls, the targets list, and what main.mjs names for them.
  const labelled=id=>[...clean.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label\s*>/gi)].some(([,raw,inner])=>attrsOf(raw).for===id||new RegExp('\\bid\\s*=\\s*["\']?'+id+'["\'\\s>]','i').test(inner));
  assert(has('references-input','textarea') && textOf('references-input')==='' && labelled('references-input'),'FR-71 T-26: the page has a references text area, empty by default, with a visible label');
  assert(tags.some(t=>t.name==='input'&&t.attrs.id==='target-files'&&(t.attrs.type||'').toLowerCase()==='file'&&Object.hasOwn(t.attrs,'multiple')),'FR-71 T-26: target-files is a file input that accepts several files');
  // FR-71, FR-113 (REV-2026-12-28-001 RV-01): the heading is the label of target-files itself, read apart from every hint.
  const labelText=id=>{for(const [,raw,inner] of clean.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label\s*>/gi)) if(attrsOf(raw).for===id) return squash(inner);return null;};
  assert(labelText('target-files')==='Target contracts','FR-71 FR-113 T-26: the label of target-files reads exactly Target contracts');
  assert(has('clear-targets','button') && has('targets'),'FR-71 FR-113 T-26: the page has the clear-targets button and the targets list');
  // These find strings only: a comment holding them passes. main.mjs's behaviour is checked on the built page (section 12, T-26).
  for(const s of ['references-input','target-files','clear-targets','targets','toTargetsView','orders.references.json','customers.contract.json','lines.references.json','accounts.contract.json','No target contracts','not pinned','(no contractId)','sha256 unavailable','Could not read']) assert(mainSource.includes(s),`FR-72 FR-110 FR-113 T-26: main.mjs names ${s}`);
  assert(has('result'),'FR-73: page contains the result destination');
  assert(has('verdict'),'FR-74: page contains the verdict element');
  assert(has('summary'),'FR-75: page contains the summary element');
  assert(has('attributes'),'FR-76: page contains the attributes destination');
  assert(has('notices'),'FR-77: page contains the notices destination');
  assert(has('key-select','select')&&has('record-set-select','select'),'FR-78: page contains both selects');
  assert(has('raw-output','pre')&&['show-contract','show-report','copy-output','download-output'].every(id=>has(id,'button')),'FR-79: page contains raw output and all four action buttons');
}
