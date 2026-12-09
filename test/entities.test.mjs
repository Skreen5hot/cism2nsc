// Pinned module entities: FR-44, FR-46, FR-91 to FR-97, and the entity and collection order of FR-98.
// planEntities (FR-91 to FR-93) and mapEntities (FR-44, FR-46, FR-94 to FR-98; E13), public exports of §11 only.
// NSC-GEN v0.4.1 (docs/NSC-GEN-V0.4.1-SPEC.md at 4ce6595): null objects at a declared path are accepted and
// counted nowhere (G13, D22); E12 means only a sampled CISM; each multiline entry names its attribute (G14, FR-52).
import {assert} from './_assert.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SRC=new URL('../src/entities.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {planEntities,mapEntities}=await import(SRC.href);
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const AT='2026-12-02T00:00:00Z';
  const infer=(text,config={})=>BIBSS.infer(text,{sampleSize:Number.MAX_SAFE_INTEGER,...config}).cism;
  const same=(a,b)=>{try{return canon(a)===canon(b);}catch{return false;}};
  const fixture=n=>readFileSync(new URL('./fixtures/'+n,import.meta.url),'utf8');
  const usersContract=JSON.parse(fixture('jira-users.contract.json')),usersDecl=JSON.parse(fixture('jira-users.entities.json'));
  const searchUsersContract=JSON.parse(fixture('jira-search-users.contract.json')),searchDecl=JSON.parse(fixture('jira-search.entities.json'));
  const ISSUES='#/issues/[]',ASSIGNEE=ISSUES+'/fields/assignee',REPORTER=ISSUES+'/fields/reporter';
  // Read-only helpers over the CISM: a node by id (properties and array items), and an object's edge by name.
  const find=(node,id)=>{if(!node||typeof node!=='object')return null;if(node.id===id)return node;for(const e of node.properties||[]){const f=find(e.target,id);if(f)return f;}return node.itemType?find(node.itemType,id):null;};
  const edge=(node,name)=>node?.properties?.find(e=>e.name===name);
  const ctx=(entities=[],extra={})=>({name:'data.json',sha256:'a'.repeat(64),generatedAt:AT,system:'unknown',contractId:'nsc:test',entityName:null,recordSet:null,key:null,decidedBy:'caller',entities,...extra});
  // A RecordSet as §11 shapes it, for a root record node or for the item node of a top-level array.
  const rootSet=(c,expression)=>({node:c.root,collectionLocator:{language:c.inputSource==='csv'?'rows':'jsonpath',expression:expression??(c.inputSource==='csv'?'*':c.inputSource==='json-array'?'$[*]':'$')},envelope:[],candidates:[],sampleSize:c.root.occurrences-c.root.nullCount});
  const arraySet=(c,name,envelope)=>{const node=edge(c.root,name).target.itemType;return {node,collectionLocator:{language:'jsonpath',expression:'$.'+name+'[*]'},envelope,candidates:[],sampleSize:node.occurrences-node.nullCount};};
  // The plan mapEntities is given is the one planEntities returns for the declaration, so the internal shape of
  // EntityPlan.paths[].steps does not decide the mapEntities assertions. If planning fails (a failure asserted
  // below), a plan built by hand from §11 stands in.
  const plan=(c,rs,id,key,paths,name=id)=>{
    let r;try{r=planEntities(c,rs,ctx([{id,name,key,paths}]),'json');}catch{r=null;}
    if(Array.isArray(r)&&r.length===1)return r[0];
    return {id,name,key,paths:paths.map(nodeId=>{const node=find(c.root,nodeId);return {nodeId,node,steps:nodeId.slice(rs.node.id.length+1).split('/').map(n=>'.'+n),keyEdge:edge(node,key)};})};
  };
  const call=(fn,args,fr)=>{try{return fn(...args);}catch{assert(false,`${fr}: ${fn.name} returns without throwing`);return {};}};
  const P=(...a)=>call(planEntities,a,'FR-91');
  const M=(...a)=>call(mapEntities,a,'FR-94');
  const code=r=>r?.error?.code;
  const pairs=ns=>(ns||[]).map(n=>[n.code,n.items??null]);
  const RECORD_ABSENCE={missing:'no-observation',null:'no-value',emptyString:'no-value',emptyArray:'not-applicable'};
  const KEY_ABSENCE={missing:'error',null:'error',emptyString:'error',emptyArray:'not-applicable'};
  const open=max=>({missing:'no-observation',null:'no-observation',emptyString:'no-value',emptyArray:max==='*'?'no-value':'not-applicable'});

  // ---- planEntities (FR-91 to FR-93) ----
  const users=infer(fixture('jira-users.json')),usersSet=arraySet(users,'issues',['#/startAt','#/total']),usersBefore=canon(users);
  {const r=P(users,usersSet,ctx([]),'json');assert(Array.isArray(r)&&r.length===0,'FR-99: nothing declared gives an empty plan');}
  for(const [paths,label] of [[[ASSIGNEE,REPORTER],'as declared'],[[REPORTER,ASSIGNEE],'paths in the other order']]) {
    const r=P(users,usersSet,ctx([{...usersDecl[0],paths}]),'json'),p=Array.isArray(r)?r[0]:null;
    assert(Array.isArray(r)&&r.length===1&&p?.id==='user'&&p?.name==='User'&&p?.key==='accountId',`FR-91: Annex C gives one plan with its id, name and key (${label})`);
    assert(same(p?.paths?.map(x=>x.nodeId),[ASSIGNEE,REPORTER]),`FR-91 FR-98: plan paths are in CISM order (${label})`);
    assert(same(p?.paths?.map(x=>x.node?.id),[ASSIGNEE,REPORTER]) && same(p?.paths?.[0]?.node,find(users.root,ASSIGNEE)),`FR-91: each plan path carries its object node (${label})`);
    assert(same(p?.paths?.map(x=>x.steps),[['.fields','.assignee'],['.fields','.reporter']]),`FR-15 FR-91: steps run from the record node through properties (${label})`);
    assert(same(p?.paths?.map(x=>x.keyEdge),[edge(find(users.root,ASSIGNEE),'accountId'),edge(find(users.root,REPORTER),'accountId')]),`FR-93: each plan path carries its key edge (${label})`);
  }
  assert(P(users,usersSet,ctx([{id:'user',key:'accountId',paths:[ASSIGNEE]}]),'json')?.[0]?.name==='user','FR-95: a declaration without name takes its id as name');
  assert(canon(users)===usersBefore,'FR-91: planning does not modify the CISM');
  {const q=infer(JSON.stringify([{'a b':{id:1},'c%':{id:2}}])),r=P(q,rootSet(q),ctx([{id:'x',key:'id',paths:['#/a b','#/c%25']}]),'json');
   assert(same(r?.[0]?.paths?.map(x=>x.node?.id),['#/a b','#/c%']),'FR-13 FR-57 FR-91: a path written with %25 names its node');
   assert(same(r?.[0]?.paths?.map(x=>x.steps),[["['a b']"],["['c%']"]]),'FR-15 FR-91: steps are written as FR-15 property steps, quoted for a name outside the profile');}
  const doc=infer(JSON.stringify({total:2,meta:{id:'m'},issues:[
    {key:'A-1',fields:{n:1,assignee:{accountId:'u1'},components:[{id:'c1'}],empty:{},'bad\nname':{accountId:'u3'},'a%b':{accountId:'u4'},nul:{id:'x'}}},
    {key:'A-2',fields:{n:2,assignee:{accountId:'u2'},components:[],empty:{},'bad\nname':{accountId:'u3'},'a%b':{accountId:'u5'},nul:null}}]}));
  const docSet=arraySet(doc,'issues',['#/total','#/meta']),F=ISSUES+'/fields';
  const d=(paths,key='accountId',id='user')=>[{id,key,paths}];
  assert(Array.isArray(P(doc,docSet,ctx(d([F+'/assignee',F+'/a%25b'])),'json')),'FR-91: control, two usable paths');
  for(const [entities,label] of [
    [d(['#/nowhere']),'a path that names no node'],[d([ISSUES+'/key']),'a primitive'],[d([F+'/components']),'an array'],
    [d([F+'/components/[]'],'id'),'a list\'s item object'],[d([ISSUES]),'the record node'],[d(['#']),'the root'],[d(['#/meta'],'id'),'an object outside the record set'],
    [d([F+'/empty']),'an empty object'],[d([F+'/bad\nname']),'a name that cannot be written as a step'],[d([F+'/a%b']),'a raw id holding %'],
    [[{id:'f',key:'n',paths:[F]},{id:'user',key:'accountId',paths:[F+'/assignee']}],'a path below another declared path'],
    [[{id:'user',key:'accountId',paths:[F+'/assignee']},{id:'f',key:'n',paths:[F]}],'a path above another declared path'],
    [[{id:'a',key:'accountId',paths:[F+'/assignee']},{id:'b',key:'accountId',paths:[F+'/assignee']}],'one path in two declarations'],
  ]) assert(code(P(doc,docSet,ctx(entities),'json'))==='NSC-GEN-E10',`FR-91: ${label} is E10`);
  {const c=infer('a,b\n1,2\n',{format:'csv'});for(const paths of [['#'],['#/a']]) assert(code(P(c,rootSet(c),ctx(d(paths,'a')),'csv'))==='NSC-GEN-E10',`FR-91: a declaration with a CSV CISM is E10 (${paths[0]})`);}
  {
    // FR-92 (v0.4.1, G13): a null object at a declared path is not a match, and is accepted.
    const r=P(doc,docSet,ctx(d([F+'/nul'],'id')),'json'),p=Array.isArray(r)?r[0]:null;
    assert(Array.isArray(r)&&r.length===1&&p?.paths?.[0]?.nodeId===F+'/nul','FR-92: a null object at the declared path is accepted, not E12');
    assert(same(p?.paths?.[0]?.keyEdge,edge(find(doc.root,F+'/nul'),'id')),'FR-93: the key edge of a path holding null objects');
  }
  {const s=structuredClone(users);s.sampling.applied=true;assert(code(P(s,arraySet(s,'issues',[]),ctx(usersDecl),'json'))==='NSC-GEN-E12','FR-92: a CISM that describes a sample is E12');}
  {const s=structuredClone(doc);s.sampling.applied=true;assert(code(P(s,arraySet(s,'issues',[]),ctx(d([F+'/nul'],'id')),'json'))==='NSC-GEN-E12','FR-92: a sampled CISM with null objects at the path is E12');}
  {const nested=infer(JSON.stringify([{f:{o:{id:1}}},{f:null}]));assert(Array.isArray(P(nested,rootSet(nested),ctx(d(['#/f/o'],'id')),'json')),'FR-92: a null higher up is not a null match');}
  {
    // FR-93: the key is counted against the objects that are not null (occurrences less nullCount).
    const n=infer(JSON.stringify([{a:{id:'x'}},{a:null},{a:{id:'y',m:1}}])),ns=rootSet(n);
    assert(Array.isArray(P(n,ns,ctx(d(['#/a'],'id')),'json')),'FR-93: a key present in every object that is not null');
    for(const [rows,label] of [[[{a:{id:'x'}},{a:{m:1}},{a:null}],'missing from an object that is not null'],[[{a:{id:'x'}},{a:{id:null}},{a:null}],'null in an object beside a null object'],[[{a:{m:1}},{a:null}],'never present, the other object null']]) {
      const c=infer(JSON.stringify(rows));assert(code(P(c,rootSet(c),ctx(d(['#/a'],'id')),'json'))==='NSC-GEN-E11',`FR-93: a key ${label} is E11`);
    }
    const always=infer(JSON.stringify([{a:null,k:1},{a:null,k:2}]));
    assert(code(P(always,rootSet(always),ctx(d(['#/a'],'id')),'json'))==='NSC-GEN-E10','FR-91: a path null in every record is not an object node (E10)');
  }
  const keys=infer(JSON.stringify([
    {a:{id:'u1',o:{x:1},arr:[1],nul:null,opt:1,sometimes:1,'bad\nkey':'k1','\uD800':'s1',mixed:'x'},b:{id:'v1',mixed:1}},
    {a:{id:'u2',o:{x:2},arr:[2],nul:null,sometimes:null,'bad\nkey':'k2','\uD800':'s2',mixed:'y'},b:{id:'v2',mixed:2}}]));
  const keysSet=rootSet(keys);
  assert(Array.isArray(P(keys,keysSet,ctx(d(['#/a','#/b'],'id')),'json')),'FR-93: control, key id at both paths');
  for(const [key,paths,label] of [['missing',['#/a'],'not a member'],['o',['#/a'],'an object'],['arr',['#/a'],'an array'],['nul',['#/a'],'always null'],
    ['opt',['#/a'],'missing from one object'],['sometimes',['#/a'],'null in one object'],['mixed',['#/a','#/b'],'a string at one path and an integer at the other'],
    ['bad\nkey',['#/a'],'a name holding a control character'],['\uD800',['#/a'],'a name holding an unpaired surrogate']])
    assert(code(P(keys,keysSet,ctx(d(paths,key)),'json'))==='NSC-GEN-E11',`FR-93: a key ${label} is E11`);
  // FR-9: E10, then E12, then E11, across all declarations whatever their order. E12 needs a sampled CISM.
  {
    const s=structuredClone(doc);s.sampling.applied=true;const ss=arraySet(s,'issues',['#/total','#/meta']);
    assert(code(P(s,ss,ctx([{id:'n',key:'id',paths:[F+'/nul']},{id:'z',key:'id',paths:['#/nowhere']}]),'json'))==='NSC-GEN-E10','FR-9: E10 before E12');
    assert(code(P(s,ss,ctx([{id:'a',key:'missing',paths:[F+'/assignee']},{id:'n',key:'id',paths:[F+'/nul']}]),'json'))==='NSC-GEN-E12','FR-9: E12 before E11');
    assert(code(P(doc,docSet,ctx([{id:'a',key:'missing',paths:[F+'/assignee']},{id:'n',key:'id',paths:[F+'/nul']}]),'json'))==='NSC-GEN-E11','FR-93: the same declarations unsampled are E11');
  }

  // ---- mapEntities (FR-44, FR-46, FR-94 to FR-98) ----
  const usersCtx=ctx(usersDecl,{entityName:'issue'}),usersPlans=[plan(users,usersSet,'user','accountId',[ASSIGNEE,REPORTER],'User')];
  const plansBefore=canon(usersPlans.map(p=>({...p,paths:p.paths.map(x=>({nodeId:x.nodeId,steps:x.steps}))})));
  const declared=M(usersPlans,usersSet,usersCtx);
  assert(same(declared.entities,[usersContract.entities[1]]),'FR-44 FR-95 FR-96 FR-97: Annex C gives exactly the User entity of jira-users.contract.json');
  assert(same(declared.collections,usersContract.collections.slice(1)),'FR-95 FR-98: Annex C gives the assignee and reporter collections, in CISM order');
  assert(declared.references instanceof Map && same([...declared.references.keys()].sort(),[ASSIGNEE,REPORTER]),'FR-94: references are keyed by object node id');
  assert(same(declared.references?.get?.(ASSIGNEE),usersContract.entities[0].attributes[2]) && same(declared.references?.get?.(REPORTER),usersContract.entities[0].attributes[3]),'FR-94: each reference attribute is exactly the one in Annex C');
  assert(same(declared.decisions,usersContract.provenance.decisions),'FR-46: the decision targets /entities/1 and proposes the five flattened ids in CISM order');
  assert(same([declared.omitted,declared.multiline,pairs(declared.notices)],[[],[],[]]),'FR-52 FR-63: Annex C adds no omission, multi-line count or notice');
  assert(canon(users)===usersBefore && canon(usersPlans.map(p=>({...p,paths:p.paths.map(x=>({nodeId:x.nodeId,steps:x.steps}))})))===plansBefore,'FR-1: mapping entities modifies neither the CISM nor the plans');
  assert(same(M([plan(users,usersSet,'user','accountId',[ASSIGNEE,REPORTER],'User')],usersSet,ctx(usersDecl,{decidedBy:'architect',generatedAt:'2024-02-29T00:00:00Z'})).decisions?.map(x=>[x.by,x.at]),[['architect','2024-02-29T00:00:00Z']]),'FR-46: by and at come from decidedBy and generatedAt');
  {const m=M([],usersSet,usersCtx);assert(same([m.entities,m.collections,m.decisions,m.references?.size],[[],[],[],0]),'FR-99: no plan declares nothing');}

  // FR-96 shape reconciliation, FR-97 absence, notices and omissions of a declared entity.
  const rows=[
    {a:{id:'u1',only:'x',num:1,mix:1,p:{q:1},tags:['t'],list:[{x:1}],gone:null,text:'l1\nl2','bad\nm':1,nul:null},b:{id:'u2',num:1.5,mix:'s',p:{q:2},tags:['r','s'],list:[{x:2}],gone:null,text:'one',nul:'v'}},
    {a:{id:'u2',only:'y',num:2,mix:2,p:{q:3},tags:[],list:[],text:'plain',nul:null},b:{id:'u3',num:2.5,mix:'t',p:{q:4},tags:['q'],list:[{x:3}],text:'two',nul:'w'}}];
  const sc=infer(JSON.stringify(rows)),ss=rootSet(sc),sctx=ctx([{id:'thing',key:'id',paths:['#/a','#/b']}]);
  const A=(member,kind,max,expression,evidence,key=false)=>({id:'att:thing/'+member,name:member.replace(/\//g,'.'),discoveryStatus:'observed',
    source:{locator:{language:'jsonpath',expression,confidence:'observed'}},value:{kind,cardinality:{min:key?1:0,max}},absence:key?KEY_ABSENCE:open(max),evidence});
  const ev=(occurrences,observedValueCount,typeDistribution)=>({sampleSize:4,occurrences,observedValueCount,...(typeDistribution?{typeDistribution}:{})});
  const thing={id:'ent:thing',name:'thing',discoveryStatus:'observed',identity:{strategy:'direct',components:['att:thing/id'],collisionPolicy:'error'},attributes:[
    A('id','string',1,'$.id',ev(4,4,{string:4}),true),A('only','string',1,'$.only',ev(2,2,{string:2})),A('num','decimal',1,'$.num',ev(4,4,{integer:2,number:2})),
    A('mix','string',1,'$.mix',ev(4,4,{integer:2,string:2})),A('p/q','integer',1,'$.p.q',ev(4,4,{integer:4})),
    A('tags','string','*','$.tags[*]',ev(4,4,{string:4})),A('list','object','*','$.list[*]',ev(4,3)),A('text','string',1,'$.text',ev(4,4,{string:4})),
    // nul has no value at #/a and is last at both paths, so either reading of "placed where it first appears" puts it here.
    A('nul','string',1,'$.nul',ev(4,4,{null:2,string:2}))]};
  const sd=M([plan(sc,ss,'thing','id',['#/a','#/b'])],ss,sctx);
  assert(same(sd.entities,[thing]),'FR-44 FR-96 FR-97: one attribute per member path, kinds by foldResolve, evidence summed, absence of G11, each attribute where it first appears');
  assert(same(sd.collections,['a','b'].map(p=>({id:'col:#/'+p,entity:'ent:thing',artifact:'art:source',discoveryStatus:'observed',locator:{language:'jsonpath',expression:'$[*].'+p,confidence:'observed'}}))),'FR-95: one collection per path, the record collection expression followed by the steps');
  const ref=p=>({id:'att:#/'+p,name:p,discoveryStatus:'observed',source:{locator:{language:'jsonpath',expression:'$.'+p+'.id',confidence:'observed'}},
    value:{kind:'reference',cardinality:{min:0,max:1},targetEntity:'ent:thing',containment:'referenced'},absence:RECORD_ABSENCE,evidence:{sampleSize:2,occurrences:2,observedValueCount:2,typeDistribution:{string:2}}});
  assert(same(['#/a','#/b'].map(k=>sd.references?.get?.(k)),[ref('a'),ref('b')]),'FR-94: the reference attributes, with the record sample size and the key\'s counts at each path');
  assert(same(sd.decisions,[{target:'/entities/1',outcome:'overridden',proposed:['id','only','num','mix','p/q','tags','list','text'].map(m=>'att:#/a/'+m).concat(['id','num','mix','p/q','tags','list','text','nul'].map(m=>'att:#/b/'+m)),by:'caller',at:AT}]),
    'FR-46: proposed holds, in CISM order, only the attributes the members would have had with no declaration');
  // §11 fixes the item order of the result's notices and of the contract's omitted list (FR-52, FR-63; tested in
  // T-17 and the nsc-gen test), not of Declared's own arrays, so these compare the sets of node ids.
  const sorted=ns=>(ns||[]).map(n=>[n.code,[...(n.items||[])].sort()]);
  assert(same(sorted(sd.notices),[['NSC-GEN-N02',['#/a/gone','#/b/gone']],['NSC-GEN-N04',['#/a/mix','#/a/num','#/b/mix','#/b/num']],['NSC-GEN-N05',['#/a/list','#/b/list']],['NSC-GEN-N06',['#/a/bad\nm']],['NSC-GEN-N08',['#/a/text']]]),
    'FR-30 FR-63 §6.2: notices list nodes inside declared objects, one per code, in code order; the half-null member is in none');
  assert(same([...(sd.omitted||[])].sort(),['#/a/bad\nm','#/a/gone','#/b/gone']),'FR-52 §6.2: omitted lists the N02 and N06 nodes, never the half-null member');
  assert(same(sd.multiline,[{node:'#/a/text',attribute:'att:thing/text',count:1}]),'FR-32 FR-52 §6.2: multiline lists only the node that qualifies, naming the entity\'s attribute');
  {
    // FR-52 (G14): a member multi-line at both paths gives two entries, one per node, naming one attribute; a
    // multi-line key names the key's attribute, and no entry names a reference. Declared's own order is not fixed.
    const c=infer(JSON.stringify([{a:{id:'k\n1',t:'p\nq'},b:{id:'k2',t:'r\rs'}},{a:{id:'k3',t:'p\nq'},b:{id:'k\r\n4',t:'one'}}])),rs=rootSet(c);
    const m=M([plan(c,rs,'thing','id',['#/a','#/b'])],rs,ctx(d(['#/a','#/b'],'id','thing')));
    const byNode=xs=>[...(xs||[])].sort((x,y)=>x.node<y.node?-1:x.node>y.node?1:0);
    assert(same(byNode(m.multiline),[{node:'#/a/id',attribute:'att:thing/id',count:1},{node:'#/a/t',attribute:'att:thing/t',count:2},{node:'#/b/id',attribute:'att:thing/id',count:1},{node:'#/b/t',attribute:'att:thing/t',count:1}]),
      'FR-52: one entry per node; the two nodes of a member name its one attribute; equal values count in each record; the key\'s entries name att:thing/id');
    assert((m.multiline||[]).every(x=>!['att:#/a','att:#/b'].includes(x.attribute)),'FR-52: no multiline entry names a reference');
  }
  {
    // FR-92, FR-94, FR-96 (G13): jira-search.json with its declaration gives exactly jira-search-users.contract.json's
    // User entity, collection, reference and decision; the null assignee is counted nowhere.
    const s=infer(fixture('jira-search.json')),ss=arraySet(s,'issues',['#/startAt','#/total']),k=ctx(searchDecl);
    const plans=P(s,ss,k,'json');
    assert(Array.isArray(plans)&&plans.length===1&&plans[0]?.name==='user','FR-92 FR-95: the declaration on a path holding a null object is planned');
    const m=Array.isArray(plans)?M(plans,ss,k):{};
    assert(same(m.entities,[searchUsersContract.entities[1]]),'FR-44 FR-96 FR-97: the User entity of jira-search-users.contract.json, sampleSize 1');
    assert(same(m.collections,searchUsersContract.collections.slice(1)),'FR-95: the assignee collection');
    assert(same(m.references?.get?.(ASSIGNEE),searchUsersContract.entities[0].attributes[3]),'FR-94: the reference attribute, present in 1 of 2 records');
    assert(same(m.decisions,searchUsersContract.provenance.decisions),'FR-46: the decision proposes the flattened key id');
    assert(same([m.omitted,m.multiline,pairs(m.notices)],[[],[],[]]),'FR-52 FR-63: the User adds no omission, multi-line entry or notice');
  }
  {
    // FR-96 (G13): two paths, one sometimes null; only the objects that are not null are summed.
    const rows=[{a:{id:'x',n:1},b:{id:'y',n:2}},{a:null,b:{id:'z'}},{a:{id:'w'},b:{id:'v',n:3}}];
    const c=infer(JSON.stringify(rows)),rs=rootSet(c),m=M([plan(c,rs,'thing','id',['#/a','#/b'])],rs,ctx(d(['#/a','#/b'],'id','thing')));
    assert(same(m.entities?.[0]?.attributes?.map(a=>[a.id,a.evidence]),[['att:thing/id',{sampleSize:5,occurrences:5,observedValueCount:5,typeDistribution:{string:5}}],['att:thing/n',{sampleSize:5,occurrences:3,observedValueCount:3,typeDistribution:{integer:3}}]]),
      'FR-92 FR-96: sampleSize is the 5 objects that are not null; the null is counted nowhere');
    assert(same(['#/a','#/b'].map(p=>m.references?.get?.(p)?.evidence),[{sampleSize:3,occurrences:2,observedValueCount:2,typeDistribution:{string:2}},{sampleSize:3,occurrences:3,observedValueCount:3,typeDistribution:{string:3}}]),
      'FR-94: each reference has the record sample size and the key edge\'s occurrences at its path');
    assert(same([m.omitted,pairs(m.notices)],[[],[]]),'FR-30 FR-52: a null object is not an omission and raises no notice');
  }
  for(const [r,label] of [
    [[{a:{id:'x',m:{v:1}},b:{id:'y',m:1}},{a:{id:'z',m:2},b:{id:'w',m:2}}],'kind object against a primitive'],
    [[{a:{id:'x',m:[{v:1}]},b:{id:'y',m:[1]}}],'a list of objects against a list of integers'],
    [[{a:{id:'x',m:'one'},b:{id:'y',m:['one']}}],'max 1 against max *'],
    [[{a:{id:'x',avatar:'pic'},b:{id:'y',avatar:{url:'u'}}}],'/avatar a value at one path and the start of /avatar/url at the other'],
    [[{a:{id:'x',avatar:{url:'u'}},b:{id:'y',avatar:'pic'}}],'/avatar/url at the first path and /avatar a value at the second'],
  ]) {const c=infer(JSON.stringify(r)),rs=rootSet(c);assert(code(M([plan(c,rs,'thing','id',['#/a','#/b'])],rs,ctx(d(['#/a','#/b'],'id','thing'))))==='NSC-GEN-E13',`FR-96: ${label} is E13`);}
  {const c=infer(JSON.stringify([{a:{id:'x',m:1}},{a:{id:'y',m:[1]}}])),rs=rootSet(c);
   assert(!code(M([plan(c,rs,'thing','id',['#/a'])],rs,ctx(d(['#/a'],'id','thing')))),'FR-96: shapes within one path are §6.1\'s business, not E13');}

  // FR-98: entity order by id in UTF-16 code units; collections follow; decisions target each entity's position.
  // The module owns the order (§11), so the declarations go through planEntities and mapEntities together, as
  // generate calls them; which of the two sorts is the module's choice.
  const four=infer(JSON.stringify([{w:{id:1},x:{id:2},y:{id:3},z:{id:4}},{w:{id:5},x:{id:6},y:{id:7},z:{id:8}}])),fs=rootSet(four);
  const fourDecl=[['a_b','#/w'],['aB','#/x'],['a-b','#/y'],['A','#/z']];
  const both=pairsOf=>{const k=ctx(pairsOf.map(([id,p])=>({id,key:'id',paths:[p]}))),plans=P(four,fs,k,'json');return Array.isArray(plans)?M(plans,fs,k):{};};
  const fd=both(fourDecl);
  assert(same(fd.entities?.map(e=>e.id),['ent:A','ent:a-b','ent:aB','ent:a_b']),'FR-98: declared entities ordered by id, compared by UTF-16 code unit');
  assert(same(fd.collections?.map(k=>[k.id,k.entity]),[['col:#/z','ent:A'],['col:#/y','ent:a-b'],['col:#/x','ent:aB'],['col:#/w','ent:a_b']]),'FR-98: collections follow the entity order');
  assert(same(fd.decisions?.map(x=>[x.target,x.proposed]),[['/entities/1',['att:#/z/id']],['/entities/2',['att:#/y/id']],['/entities/3',['att:#/x/id']],['/entities/4',['att:#/w/id']]]),'FR-46 FR-98: one decision per entity, in entity order, targeting its position');
  const shuffled=both([fourDecl[2],fourDecl[0],fourDecl[3],fourDecl[1]]);
  assert(same([shuffled.entities,shuffled.collections,shuffled.decisions,[...(shuffled.references?.entries?.()??[])].sort()],[fd.entities,fd.collections,fd.decisions,[...(fd.references?.entries?.()??[])].sort()]),'FR-98: nothing depends on the order of the declarations');
  assert(same(fd.entities?.map(e=>e.identity),fourDecl.map(([id])=>id).sort().map(id=>({strategy:'direct',components:[`att:${id}/id`],collisionPolicy:'error'}))),'FR-44: each declared entity has direct identity on its key, collisionPolicy error');
}
