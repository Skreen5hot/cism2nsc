// Pinned module assemble: FR-33, FR-34, FR-52, FR-53, FR-54, FR-56, FR-57, and the validation flag and decision order of FR-98 and FR-46.
// NSC-GEN v0.4.1 (docs/NSC-GEN-V0.4.1-SPEC.md at 4ce6595): each multiline entry is { node, attribute, count } (FR-52, G14);
// the assembler writes node by FR-57 and carries attribute, an attribute id, unchanged.
// NSC-GEN v0.5 (docs/NSC-GEN-V0.5-SPEC.md): the build is nsc-gen/1.3.0 (FR-109), so the expected contracts are written
// at it; Ctx carries references and targets (§11), which the assembler does not read (the references step follows it).
import {assert} from './_assert.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SRC=new URL('../src/assemble.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {assembleContract}=await import(SRC.href);
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const {NSCValidator:V}=await import('../vendor/nsc-validator/src/nsc-validator.mjs');
  const infer=(input,config={})=>BIBSS.infer(input,{sampleSize:Number.MAX_SAFE_INTEGER,...config}).cism;
  const run=p=>{try{return assembleContract(p);}catch{assert(false,'FR-33: assembler returns a contract without throwing');return {};}};
  const fixture=n=>JSON.parse(readFileSync(new URL('./fixtures/'+n+'.contract.json',import.meta.url),'utf8'));
  const parts=name=>{
    const format=name==='teams'?'csv':'json',expected=fixture(name),cism=infer(readFileSync(new URL('./fixtures/'+name+'.'+format,import.meta.url),'utf8'));
    const node=format==='csv'?cism.root:cism.root.properties.find(e=>e.name==='issues').target.itemType;
    const attrs=structuredClone(expected.entities[0].attributes),omitted=format==='csv'?[]:['#/issues/[]/fields/resolution'];
    return {ctx:{name:name+'.'+format,sha256:expected.source.artifacts[0].sha256,generatedAt:'2026-12-02T00:00:00Z',system:'unknown',contractId:expected.contractId,entityName:null,recordSet:null,key:null,decidedBy:'caller',entities:[],references:[],targets:[]},format,cism,recordSet:{node,collectionLocator:{language:expected.collections[0].locator.language,expression:expected.collections[0].locator.expression},envelope:format==='csv'?[]:['#/startAt','#/total'],candidates:[],sampleSize:node.occurrences-node.nullCount},mapped:{attributes:attrs,sourceNodes:attrs.map(a=>a.id.slice(4).replace(/%20/g,' ')),edgeOccurrences:attrs.map(a=>a.evidence.occurrences),nullCounts:attrs.map(()=>0),omitted,multiline:format==='csv'?[{node:'#/App Codes',attribute:'att:#/App%20Codes',count:2}]:[],notices:[]},identity:structuredClone(expected.entities[0].identity),attributes:attrs,decisions:[],declared:null,build:'nsc-gen/1.3.0'};
  };
  for(const name of ['teams','jira-search']) {
    const p=parts(name),before=canon(p),expected=fixture(name);delete expected.provenance.contractSha256;
    const r=run(p);
    assert(canon(r.contract)===canon(expected),`FR-33: ${name} has every fixed and mapped member and nothing extra`);
    assert(!Object.hasOwn(r.contract?.provenance||{},'contractSha256'),'FR-54: assembler leaves contractSha256 for the entry point');
    assert(canon(r.notices)===canon([]),'FR-53: unsampled detected fixtures raise no assembler notices');
    assert(canon(p)===before,'FR-33: assembler does not modify its input parts');
  }
  const p=parts('teams');p.ctx={...p.ctx,system:'custom',name:'other.csv',contractId:'urn:custom',entityName:'People',generatedAt:'2024-02-29T00:00:00Z'};
  const custom=run(p).contract;
  assert(custom?.source?.system==='custom' && custom?.source?.artifacts?.[0]?.name==='other.csv' && custom?.contractId==='urn:custom' && custom?.entities?.[0]?.name==='People','FR-33: explicit context values replace defaults');
  assert(custom?.provenance?.generator==='nsc-gen' && custom?.provenance?.generatorVersion==='nsc-gen/1.3.0' && custom?.provenance?.generatedAt===p.ctx.generatedAt,'FR-54: provenance uses the caller time and the specified build');
  const decision={target:'/entities/0/identity',outcome:'overridden',proposed:p.identity,by:'caller',at:p.ctx.generatedAt};p.decisions=[decision];
  assert(canon(run(p).contract?.provenance?.decisions)===canon([decision]),'FR-54: provided identity decisions are retained');
  for(const source of ['detected','configured','fallback']) {
    const q=parts('teams');q.cism.csv.delimiter=';';q.cism.csv.quoteChar="'";q.cism.csv.delimiterSource=source;
    const r=run(q);
    assert(canon(r.contract?.source?.artifacts?.[0]?.dialect)===canon({delimiter:';',quoteChar:"'",headerRows:1}),`FR-34: dialect copies delimiter and quoteChar (${source})`);
    assert(r.contract?.extensions?.['nsc-gen:generation']?.delimiterSource===source,`FR-52: delimiterSource ${source} is recorded only for CSV`);
    assert(canon((r.notices||[]).map(n=>[n.code,n.items??null]))===canon(source==='fallback'?[['NSC-GEN-N09',null]]:[]),`FR-34: only fallback raises N09, without items (${source})`);
  }
  const parents=Array.from({length:2001},(_,i)=>({children:[{id:2*i},{id:2*i+1}]}));
  const q=parts('jira-search');q.cism=BIBSS.infer(JSON.stringify(parents)).cism;
  const node=q.cism.root.properties[0].target.itemType;
  q.recordSet={node,collectionLocator:{language:'jsonpath',expression:'$[*].children[*]'},envelope:[],candidates:[],sampleSize:4000};
  q.attributes=[{...structuredClone(q.attributes[0]),id:'att:#/children/[]/id',name:'id',source:{locator:{language:'jsonpath',expression:'$.id',confidence:'observed'}},evidence:{sampleSize:4000,occurrences:4000,observedValueCount:4000,typeDistribution:{integer:4000}}}];
  q.identity={strategy:'provisional',components:[q.attributes[0].id]};q.mapped={attributes:q.attributes,sourceNodes:['#/children/[]/id'],edgeOccurrences:[4000],nullCounts:[0],omitted:[],multiline:[],notices:[]};
  const sampled=run(q);
  assert(canon(sampled.contract?.extensions?.['nsc-gen:generation']?.sampling)===canon({applied:true,inputRootValues:2001,sampledRootValues:2000,sampledRecords:4000}),'FR-53: sampled root values and nested records have separate counts');
  assert(canon((sampled.notices||[]).map(n=>[n.code,n.items??null]))===canon([['NSC-GEN-N07',null]]),'FR-53: sampling raises N07 without items');
  const special=parts('jira-search');special.cism=infer(JSON.stringify({'before%':0,'p%':[{id:1,'null%':null,'line%':'a\nb'}],['after\ud800']:0}));
  const sn=special.cism.root.properties[1].target.itemType;
  special.recordSet={node:sn,collectionLocator:{language:'jsonpath',expression:"$['p%'][*]"},envelope:['#/before%','#/after\ud800'],candidates:[],sampleSize:1};
  special.attributes=[['id','integer'],['line%','string']].map(([name,kind])=>({...structuredClone(special.attributes[0]),id:'att:#/p%25/[]/'+name.replace(/%/g,'%25'),name,source:{locator:{language:'jsonpath',expression:name==='id'?'$.id':"$['line%']",confidence:'observed'}},value:{kind,cardinality:{min:0,max:1}},evidence:{sampleSize:1,occurrences:1,observedValueCount:1,typeDistribution:{[kind]:1}}}));
  special.identity={strategy:'provisional',components:[special.attributes[0].id]};
  special.mapped.attributes=special.attributes;special.mapped.sourceNodes=['#/p%/[]/id','#/p%/[]/line%'];special.mapped.edgeOccurrences=[1,1];special.mapped.nullCounts=[0,0];
  special.mapped.omitted=['#/p%/[]/null%'];special.mapped.multiline=[{node:'#/p%/[]/line%',attribute:'att:#/p%25/[]/line%25',count:1}];
  const ext=run(special).contract?.extensions?.['nsc-gen:generation'];
  assert(canon(ext?.omitted)===canon(['#/before%25','#/p%25/[]/null%25','#/after%uD800']),'FR-52: envelope and mapping omissions are merged once in full CISM depth-first order');
  assert(ext?.recordNode==='#/p%25/[]','FR-57: recordNode is written with percent escaped');
  assert(canon(ext?.multiline)===canon([{node:'#/p%25/[]/line%25',attribute:'att:#/p%25/[]/line%25',count:1}]),'FR-57 FR-52: multiline node ids are written with percent escaped; the attribute id is carried unchanged');
  assert(ext?.cismVersion==='1.7','FR-52: extension records CISM version');
  // The declared part (§11): entities and collections after the record entity's, failOnUnresolvedReference false,
  // FR-46's decisions after FR-43's, the declared notices merged by code, omissions and multi-line counts in CISM order.
  const AT='2026-12-02T00:00:00Z',ASSIGNEE='#/issues/[]/fields/assignee',REPORTER='#/issues/[]/fields/reporter';
  const users=fixture('jira-users'),usersDecl=JSON.parse(readFileSync(new URL('./fixtures/jira-users.entities.json',import.meta.url),'utf8'));
  const usersCism=infer(readFileSync(new URL('./fixtures/jira-users.json',import.meta.url),'utf8'));
  const usersParts=()=>{
    const node=usersCism.root.properties.find(e=>e.name==='issues').target.itemType,attrs=structuredClone(users.entities[0].attributes);
    return {ctx:{name:'jira-users.json',sha256:users.source.artifacts[0].sha256,generatedAt:AT,system:'unknown',contractId:users.contractId,entityName:'issue',recordSet:null,key:null,decidedBy:'caller',entities:structuredClone(usersDecl),references:[],targets:[]},
      format:'json',cism:usersCism,recordSet:{node,collectionLocator:{language:'jsonpath',expression:'$.issues[*]'},envelope:['#/startAt','#/total'],candidates:[],sampleSize:3},
      mapped:{attributes:attrs,sourceNodes:['#/issues/[]/key','#/issues/[]/fields/summary',ASSIGNEE,REPORTER],edgeOccurrences:[3,3,3,3],nullCounts:[0,0,0,0],omitted:[],multiline:[],notices:[]},
      identity:structuredClone(users.entities[0].identity),attributes:attrs,decisions:[],
      declared:{entities:[structuredClone(users.entities[1])],collections:structuredClone(users.collections.slice(1)),references:new Map([[ASSIGNEE,structuredClone(attrs[2])],[REPORTER,structuredClone(attrs[3])]]),
        decisions:structuredClone(users.provenance.decisions),omitted:[],multiline:[],notices:[]},build:'nsc-gen/1.3.0'};
  };
  const snapshot=p=>canon({...p,declared:p.declared&&{...p.declared,references:[...p.declared.references]}});
  {
    const p=usersParts(),before=snapshot(p),expected=structuredClone(users);delete expected.provenance.contractSha256;
    const r=run(p);
    assert(canon(r.contract)===canon(expected),'FR-33 FR-98: Annex C assembles exactly, record entity and collection first, then the declared ones');
    assert(r.contract?.validation?.failOnUnresolvedReference===false && !Object.hasOwn(r.contract?.validation||{},'failOnIdentityCollision'),'FR-98: with a declared entity failOnUnresolvedReference is false and no failOnIdentityCollision is stated');
    assert(canon(r.notices)===canon([]),'FR-53: Annex C raises no assembler notice');
    assert(snapshot(p)===before,'FR-33: assembler does not modify the declared part');
    const c=structuredClone(r.contract||{});if(c.provenance)c.provenance.contractSha256=V.hash(c);
    assert(V.validate(canon(c)).valid===true && V.validate(canon(c)).readiness?.status==='ready','FR-33: the assembled Annex C contract is valid and ready once its digest is recorded');
  }
  {
    // v0.4.1 (G13): jira-search.json with its declaration assembles exactly jira-search-users.contract.json.
    const su=fixture('jira-search-users'),searchDecl=JSON.parse(readFileSync(new URL('./fixtures/jira-search.entities.json',import.meta.url),'utf8'));
    const cism=infer(readFileSync(new URL('./fixtures/jira-search.json',import.meta.url),'utf8')),node=cism.root.properties.find(e=>e.name==='issues').target.itemType;
    const attrs=structuredClone(su.entities[0].attributes),I='#/issues/[]';
    const p={ctx:{name:'jira-search.json',sha256:su.source.artifacts[0].sha256,generatedAt:AT,system:'unknown',contractId:su.contractId,entityName:null,recordSet:null,key:null,decidedBy:'caller',entities:structuredClone(searchDecl),references:[],targets:[]},
      format:'json',cism,recordSet:{node,collectionLocator:{language:'jsonpath',expression:'$.issues[*]'},envelope:['#/startAt','#/total'],candidates:[],sampleSize:2},
      mapped:{attributes:attrs,sourceNodes:[I+'/key',I+'/fields/summary',I+'/fields/labels',ASSIGNEE,I+'/fields/components'],edgeOccurrences:[2,2,2,1,2],nullCounts:[0,0,0,0,0],omitted:[I+'/fields/resolution'],multiline:[],notices:[]},
      identity:structuredClone(su.entities[0].identity),attributes:attrs,decisions:[],
      declared:{entities:[structuredClone(su.entities[1])],collections:structuredClone(su.collections.slice(1)),references:new Map([[ASSIGNEE,structuredClone(attrs[3])]]),
        decisions:structuredClone(su.provenance.decisions),omitted:[],multiline:[],notices:[]},build:'nsc-gen/1.3.0'};
    const expected=structuredClone(su);delete expected.provenance.contractSha256;
    const r=run(p);
    assert(canon(r.contract)===canon(expected),'FR-33 FR-98: jira-search.json with its declaration assembles exactly jira-search-users.contract.json');
    assert(canon(r.notices)===canon([]),'FR-53: no assembler notice');
  }
  {
    const p=usersParts(),d43={target:'/entities/0/identity',outcome:'overridden',proposed:{strategy:'provisional',components:['att:#/issues/[]/key']},by:'caller',at:AT};
    p.decisions=[d43];
    assert(canon(run(p).contract?.provenance?.decisions)===canon([d43,...users.provenance.decisions]),'FR-46: declaration decisions follow the FR-43 entry');
  }
  {
    const p=usersParts(),n=(code,items)=>({code,message:'m',items});
    p.declared.notices=[n('NSC-GEN-N02',[ASSIGNEE+'/x']),n('NSC-GEN-N08',[REPORTER+'/y'])];
    p.cism=structuredClone(usersCism);p.cism.sampling={applied:true,inputSize:5,sampleSize:5};p.recordSet={...p.recordSet,node:p.cism.root.properties.find(e=>e.name==='issues').target.itemType};
    const r=run(p);
    assert(canon((r.notices||[]).map(x=>[x.code,x.items??null]))===canon([['NSC-GEN-N02',[ASSIGNEE+'/x']],['NSC-GEN-N07',null],['NSC-GEN-N08',[REPORTER+'/y']]]),'FR-63 §11: the declared notices are merged with N07 by code');
  }
  {
    const p=usersParts();p.declared=null;p.ctx={...p.ctx,entities:[]};
    assert(run(p).contract?.validation?.failOnUnresolvedReference===true,'FR-98: without a declared part failOnUnresolvedReference stays true');
  }
  {
    // Omissions and multi-line counts from the record entity, the envelope and the declared objects, in CISM depth-first order.
    const c=infer(JSON.stringify({before:0,items:[{a:null,w:'x\ny',o:{k:'x',n:null,t:'p\nq'},z:null,y:'r\ns'}],'after%':0}));
    const node=c.root.properties.find(e=>e.name==='items').target.itemType;
    const ref={id:'att:#/items/[]/o',name:'o',discoveryStatus:'observed',source:{locator:{language:'jsonpath',expression:'$.o.k',confidence:'observed'}},
      value:{kind:'reference',cardinality:{min:0,max:1},targetEntity:'ent:o',containment:'referenced'},absence:{missing:'no-observation',null:'no-value',emptyString:'no-value',emptyArray:'not-applicable'},
      evidence:{sampleSize:1,occurrences:1,observedValueCount:1,typeDistribution:{string:1}}};
    const p=usersParts();
    p.cism=c;p.ctx={...p.ctx,name:'data.json',entities:[{id:'o',key:'k',paths:['#/items/[]/o']}]};
    p.recordSet={node,collectionLocator:{language:'jsonpath',expression:'$.items[*]'},envelope:['#/before','#/after%'],candidates:[],sampleSize:1};
    p.mapped={attributes:[ref],sourceNodes:['#/items/[]/o'],edgeOccurrences:[1],nullCounts:[0],omitted:['#/items/[]/a','#/items/[]/z'],multiline:[{node:'#/items/[]/w',attribute:'att:#/items/[]/w',count:1},{node:'#/items/[]/y',attribute:'att:#/items/[]/y',count:1}],notices:[]};
    p.identity={strategy:'provisional',components:[ref.id]};p.attributes=[ref];
    p.declared={entities:[{id:'ent:o',name:'o',discoveryStatus:'observed',identity:{strategy:'direct',components:['att:o/k'],collisionPolicy:'error'},attributes:[]}],
      collections:[{id:'col:#/items/[]/o',entity:'ent:o',artifact:'art:source',discoveryStatus:'observed',locator:{language:'jsonpath',expression:'$.items[*].o',confidence:'observed'}}],
      references:new Map([['#/items/[]/o',ref]]),decisions:[],omitted:['#/items/[]/o/n'],multiline:[{node:'#/items/[]/o/t',attribute:'att:o/t',count:1}],notices:[]};
    const ext=run(p).contract?.extensions?.['nsc-gen:generation'];
    assert(canon(ext?.omitted)===canon(['#/before','#/items/[]/a','#/items/[]/o/n','#/items/[]/z','#/after%25']),'FR-52 FR-57 §6.2: omitted merges envelope, record and declared omissions once, in CISM depth-first order');
    assert(canon(ext?.multiline)===canon([{node:'#/items/[]/w',attribute:'att:#/items/[]/w',count:1},{node:'#/items/[]/o/t',attribute:'att:o/t',count:1},{node:'#/items/[]/y',attribute:'att:#/items/[]/y',count:1}]),'FR-52 §6.2: multiline merges the record and declared entries in CISM order, each naming its attribute');
  }
  const a=parts('teams'),b=parts('teams');b.cism.generatedAt='ignored';b.cism.config={ignored:true};b.cism.inputHash='ignored';
  assert(canon(run(a))===canon(run(b)),'FR-56: CISM generatedAt, config and inputHash reach neither contract nor notices');
  const contract=run(parts('teams')).contract;contract.provenance.contractSha256=V.hash(contract);
  assert(V.validate(canon(contract)).valid===true && V.validate(canon(contract)).readiness.status==='ready','FR-33: assembled fixture becomes valid and ready after its digest is recorded');
}
