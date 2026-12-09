// Pinned module mapping: FR-20 through FR-32, FR-35, FR-50, FR-51, and placing FR-94's reference attributes.
// NSC-GEN v0.4.1 (docs/NSC-GEN-V0.4.1-SPEC.md at 4ce6595): mapping fills each multiline entry's `attribute` with the
// attribute's id (§11 Mapped, FR-52, G14). The multiline node ids used here hold no % and no unpaired surrogate, so
// their raw and written (FR-57) forms coincide.
import {assert} from './_assert.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SRC=new URL('../src/mapping.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {mapAttributes}=await import(SRC.href);
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const infer=(text,format)=>BIBSS.infer(text,{sampleSize:Number.MAX_SAFE_INTEGER,...(format?{format}:{})}).cism;
  const run=(node,format,size,csv=null,...references)=>{try{return mapAttributes(node,format,size,csv,...references);}catch{assert(false,'FR-20: mapping returns a result without throwing');return {};}};
  const notices=m=>{const out={};for(const n of m?.notices||[]) (out[n.code]??=[]).push(...(n.items||[]));return out;};
  for(const [name,format] of [['teams','csv'],['jira-search','json']]) {
    const text=readFileSync(new URL(`./fixtures/${name}.${format}`,import.meta.url),'utf8'), c=infer(text,format);
    const node=format==='csv'?c.root:c.root.properties.find(e=>e.name==='issues').target.itemType;
    const expected=JSON.parse(readFileSync(new URL(`./fixtures/${name}.contract.json`,import.meta.url),'utf8')).entities[0].attributes;
    const m=run(node,format,node.occurrences-node.nullCount,c.csv||null);
    assert(canon(m.attributes)===canon(expected),`FR-20: ${name} attributes exactly match the worked example in order`);
    assert(canon(m.edgeOccurrences)===canon(expected.map(a=>a.evidence.occurrences)),`FR-50: ${name} parallel edge occurrences match evidence`);
    assert(canon(m.nullCounts)===canon(format==='csv'?[0,0,1,0]:[0,0,0,0,0]),`FR-51: ${name} mapped source-node null counts are retained`);
    assert(canon(m.sourceNodes)===canon(expected.map(a=>a.id.slice(4).replace(/%20/g,' '))),`FR-21: ${name} sourceNodes retain raw CISM node ids`);
    assert(canon(notices(m))===canon(format==='csv'?{'NSC-GEN-N08':['#/App Codes']}:{'NSC-GEN-N02':['#/issues/[]/fields/resolution'],'NSC-GEN-N05':['#/issues/[]/fields/components']}),`FR-30: ${name} mapping notices and items match §16/§17`);
    assert(canon(m.multiline)===canon(format==='csv'?[{node:'#/App Codes',attribute:'att:#/App%20Codes',count:2}]:[]),`FR-32 FR-52: ${name} multiline entries name node, attribute and count`);
  }
  const text=JSON.stringify([
    {id:1,s:'a',dec:1.5,b:true,obj:{x:1},list:[1,null,2.5],objects:[{x:1}],arrays:[[1],[2]],mixed:[1,{x:1}],u:1,empty:{},nil:null,emptyList:[],nullList:[null],nullable:[1]},
    {id:2,s:2,dec:2.5,b:false,obj:null,list:[],objects:[],arrays:[],mixed:[],u:{x:1},empty:{},nil:null,emptyList:[],nullList:[],nullable:null},
  ]);
  const c=infer(text),before=canon(c),m=run(c.root,'json',2),attrs=m.attributes||[];
  const names=['id','s','dec','b','obj.x','list','objects','arrays','mixed','u','nullable'];
  assert(canon(attrs.map(a=>a.name))===canon(names),'FR-20: attributes are depth-first in CISM property order');
  const byName=n=>attrs.find(a=>a.name===n);
  for(const [name,kind,max,expression] of [['id','integer',1,'$.id'],['s','string',1,'$.s'],['dec','decimal',1,'$.dec'],['b','boolean',1,'$.b'],['obj.x','integer',1,'$.obj.x'],['list','decimal','*','$.list[*]'],['objects','object','*','$.objects[*]'],['arrays','object','*','$.arrays[*]'],['mixed','object','*','$.mixed[*]'],['u','object',1,'$.u'],['nullable','integer','*','$.nullable[*]']]) {
    const a=byName(name);
    assert(a?.id==='att:#/'+name.replace(/\./g,'/') && a?.value?.kind===kind && a?.value?.cardinality?.max===max,`FR-21: ${name} has its source-node id, mapped kind ${kind} and max ${max}`);
    assert(a?.source?.locator?.language==='jsonpath' && a?.source?.locator?.expression===expression,`FR-24: ${name} locator is ${expression}`);
    assert(a?.discoveryStatus==='observed' && a?.source?.locator?.confidence==='observed',`FR-25: ${name} discovery and confidence are observed`);
    assert(a?.value?.cardinality?.min===0,`FR-27: observed ${name} remains optional`);
    assert(canon(a?.absence)===canon({missing:'no-observation',null:'no-value',emptyString:'no-value',emptyArray:max==='*'?'no-value':'not-applicable'}),`FR-28: ${name} absence follows cardinality`);
    assert(!a || !Object.hasOwn(a,'normalization'),`FR-29: ${name} has no attribute normalization`);
  }
  assert(canon(byName('obj.x')?.evidence)===canon({sampleSize:2,occurrences:1,observedValueCount:1,typeDistribution:{integer:1}}),'FR-50: a flattened child under a nullable parent is present in one of two records');
  assert(canon(byName('list')?.evidence)===canon({sampleSize:2,occurrences:2,observedValueCount:3,typeDistribution:{integer:1,null:1,number:1}}),'FR-51: primitive array evidence counts items, including nulls, independently of member presence');
  assert(byName('objects')?.evidence?.observedValueCount===1 && !Object.hasOwn(byName('objects')?.evidence||{},'typeDistribution'),'FR-51: structural arrays count items and omit typeDistribution');
  assert(!Object.hasOwn(byName('u')?.evidence||{},'observedValueCount') && !Object.hasOwn(byName('u')?.evidence||{},'typeDistribution'),'FR-51: a union omits value count and type distribution');
  assert(m.nullCounts?.[names.indexOf('nullable')]===1,'FR-51: parallel nullCounts use the array container, not its items');
  assert(canon(m.omitted)===canon(['#/empty','#/nil','#/emptyList','#/nullList']),'FR-30: the four no-values shapes are omitted in CISM order');
  assert(canon(notices(m)['NSC-GEN-N04'])===canon(['#/s','#/list']),'FR-30: N04 includes only attributes with multiple non-null primitive types');
  assert(canon(notices(m)['NSC-GEN-N05'])===canon(['#/objects','#/arrays','#/mixed','#/u']),'FR-30: N05 lists all opaque object attributes');
  assert(canon(c)===before,'FR-20: mapping does not modify the CISM');
  for(const [name,expression,id] of [['Team ID',"$['Team ID']",'att:#/Team%20ID'],['x%y',"$['x%y']",'att:#/x%25y'],['a/b',"$['a/b']",'att:#/a~1b'],['a~b',"$['a~b']",'att:#/a~0b'],["it's","$['it\\'s']","att:#/it's"],['a\\b',"$['a\\\\b']",'att:#/a\\b'],['é','$.é','att:#/é'],['x\u00a0y','$.x\u00a0y','att:#/x%C2%A0y']]) {
    const node=infer(JSON.stringify({[name]:1})).root,a=run(node,'json',1).attributes?.[0];
    assert(a?.id===id,`FR-22: id for ${JSON.stringify(name)} uses encoded CISM id`);
    assert(a?.name===name,`FR-23: name for ${JSON.stringify(name)} retains the property name`);
    assert(a?.source?.locator?.expression===expression,`FR-24: locator for ${JSON.stringify(name)} is exact`);
  }
  const omitted=infer(JSON.stringify({id:1,'bad\nname':null,empty:null,'\ud800':{hidden:null},'':1,nested:{'':2}}));
  const om=run(omitted.root,'json',1),ns=notices(om);
  assert(canon(ns['NSC-GEN-N06'])===canon(['#/bad\nname','#/\ud800','#/']),'FR-26: invalid and empty JSON attribute names are omitted once without descendants');
  assert(canon(ns['NSC-GEN-N02'])===canon(['#/empty']),'FR-30: an invalid name with no values has N06 only, never N02');
  assert(canon(om.omitted)===canon(['#/bad\nname','#/empty','#/\ud800','#/']),'FR-30: each omitted member appears once, with descendants excluded');
  assert(om.attributes?.some(a=>a.name==='nested.' && a.source.locator.expression==="$.nested['']"),'FR-23: a nested empty name is kept as nested.');
  for(const csv of ['a,a,b\n1,2,3\n','a,a,b\n,,3\n','"x,y","x,y",b\n1,2,3\n']) {
    const d=infer(csv,'csv'),r=run(d.root,'csv',1,d.csv),expected=d.root.properties.filter(e=>e.name!=='b').map(e=>e.target.id);
    assert(canon(r.attributes?.map(a=>a.name))===canon(['b']),'FR-35: every repeated-header column is omitted, including the original');
    assert(canon(notices(r)['NSC-GEN-N10'])===canon(expected),'FR-35: repeated headers are listed once in CISM order');
    assert(!notices(r)['NSC-GEN-N02'],'FR-30: repeated empty columns are in N10 only');
  }
  {const d=infer('a,a_1,a,b\n1,2,3,4\n','csv'),r=run(d.root,'csv',1,d.csv);assert(canon(r.attributes?.map(a=>a.name))===canon(['a_1','b']),'FR-35: a distinct original header resembling a rename is retained');}
  const trimmed=infer(' Team ID ,notes\n1,"\nedge\n"\n2,"inside\nbreak"\n','csv'),tr=run(trimmed.root,'csv',2,trimmed.csv);
  assert(tr.attributes?.[0]?.source?.locator?.expression==='Team ID','FR-24: CSV column locators use BIBSS trimmed headers');
  assert(canon(tr.multiline)===canon([{node:'#/notes',attribute:'att:#/notes',count:1}]),'FR-32: CSV edge line breaks are trimmed before multilineCount');
  const lineNode=infer(JSON.stringify({id:1,lines:['a\nb','c\rd','e\r\nf']})).root,lr=run(lineNode,'json',1);
  assert(canon(lr.multiline)===canon([{node:'#/lines',attribute:'att:#/lines',count:3}]),'FR-32: array string items count LF, CR and CRLF once each');
  {
    // FR-52: for an array of strings, node is the array node and count its item node's; equal elements count twice.
    const t=run(infer(JSON.stringify({tags:['a\nb','a\nb','c\rd','plain']})).root,'json',1);
    assert(canon(t.multiline)===canon([{node:'#/tags',attribute:'att:#/tags',count:3}]),'FR-52: an array of strings gives one entry, the array node, counting every element');
    // The attribute is the FR-21 id (FR-22 encoding); several entries in CISM order; a non-string never qualifies.
    const w=run(infer(JSON.stringify([{n:1,'b c':'x\ny',k:'plain',z:['p\rq','r']},{n:2,'b c':'s\nt',k:'q'}])).root,'json',2);
    assert(canon(w.multiline)===canon([{node:'#/b c',attribute:'att:#/b%20c',count:2},{node:'#/z',attribute:'att:#/z',count:1}]),'FR-21 FR-22 FR-52: each entry names its attribute id, in CISM order');
    assert((w.multiline||[]).every(x=>w.attributes?.some(a=>a.id===x.attribute&&a.value?.kind==='string')),'FR-52: every entry names one of the mapped attributes, of kind string');
  }
  assert(canon(notices(lr)['NSC-GEN-N08'])===canon(['#/lines']),'FR-32: N08 uses the attribute array node id');
  // FR-94 (§11 mapping row): with a fifth argument, a member whose node id is a key of `references` is not
  // mapped; its reference attribute stands in its place. sourceNodes holds the object node id, edgeOccurrences
  // the key edge's occurrences and nullCounts 0.
  {
    const users=JSON.parse(readFileSync(new URL('./fixtures/jira-users.contract.json',import.meta.url),'utf8'));
    const c=infer(readFileSync(new URL('./fixtures/jira-users.json',import.meta.url),'utf8')),before=canon(c);
    const node=c.root.properties.find(e=>e.name==='issues').target.itemType,fields=node.properties.find(e=>e.name==='fields').target;
    const [,,assignee,reporter]=users.entities[0].attributes;
    const refs=new Map([['#/issues/[]/fields/assignee',structuredClone(assignee)],['#/issues/[]/fields/reporter',structuredClone(reporter)]]),refsBefore=canon([...refs]);
    const m=run(node,'json',3,null,refs);
    assert(canon(m.attributes)===canon(users.entities[0].attributes),'FR-94: Annex C record attributes, each reference in place of its object\'s members');
    assert(canon(m.sourceNodes)===canon(['#/issues/[]/key','#/issues/[]/fields/summary','#/issues/[]/fields/assignee','#/issues/[]/fields/reporter']),'FR-94: a reference\'s sourceNodes entry is its object node id');
    const keyOccurrences=['assignee','reporter'].map(n=>fields.properties.find(e=>e.name===n).target.properties.find(e=>e.name==='accountId').occurrences);
    assert(canon(m.edgeOccurrences)===canon([3,3,...keyOccurrences]),'FR-94: a reference\'s edgeOccurrences entry is its key edge\'s occurrences');
    assert(canon(m.nullCounts)===canon([0,0,0,0]),'FR-94: a reference\'s nullCounts entry is 0');
    assert(canon([m.omitted,m.multiline,notices(m)])===canon([[],[],{}]),'FR-94: the declared objects\' members are neither mapped nor listed');
    assert(canon(c)===before && canon([...refs])===refsBefore,'FR-94: mapping modifies neither the CISM nor the references');
    const plain=run(node,'json',3,null);
    assert(canon(plain.attributes?.map(a=>a.name))===canon(['key','fields.summary','fields.assignee.accountId','fields.assignee.displayName','fields.reporter.accountId','fields.reporter.displayName','fields.reporter.active']),'FR-99: without references the members are flattened as before');
    const empty=run(node,'json',3,null,new Map());
    assert(canon(empty.attributes)===canon(plain.attributes) && canon(empty.sourceNodes)===canon(plain.sourceNodes),'FR-99: an empty references map changes nothing');
  }
  {
    // The reference takes the object's position in FR-20 order; the object's members, of any §6.1 row, are not examined.
    const c=infer(JSON.stringify([{a:1,o:{k:'x',n:null,l:[{x:1}],t:'p\nq'},z:null,y:2},{a:2,o:{k:'y',n:null,l:[],t:'r'},z:null,y:3}]));
    const ref={id:'att:#/o',name:'o',discoveryStatus:'observed',source:{locator:{language:'jsonpath',expression:'$.o.k',confidence:'observed'}},
      value:{kind:'reference',cardinality:{min:0,max:1},targetEntity:'ent:thing',containment:'referenced'},
      absence:{missing:'no-observation',null:'no-value',emptyString:'no-value',emptyArray:'not-applicable'},evidence:{sampleSize:2,occurrences:2,observedValueCount:2,typeDistribution:{string:2}}};
    const m=run(c.root,'json',2,null,new Map([['#/o',ref]]));
    assert(canon(m.attributes?.map(a=>a.name))===canon(['a','o','y']) && canon(m.attributes?.[1])===canon(ref),'FR-20 FR-94: the reference attribute stands where its object stands');
    assert(canon([m.sourceNodes,m.edgeOccurrences,m.nullCounts])===canon([['#/a','#/o','#/y'],[2,2,2],[0,0,0]]),'FR-94: parallel arrays carry the object node id, key edge occurrences and 0');
    assert(canon(notices(m))===canon({'NSC-GEN-N02':['#/z']}) && canon(m.omitted)===canon(['#/z']) && canon(m.multiline)===canon([]),'FR-30 FR-94: only members outside the declared object are listed');
  }
  for(const input of ['{}','{"x":null}','{"x":[]}','{"x":{}}','{"x":[null]}']) assert(run(infer(input).root,'json',1)?.error?.code==='NSC-GEN-E05','FR-31: records with no writable attribute give E05');
  for(const header of ['', '\ud800']) {const d=infer(header+',id\n1,2\n','csv');assert(run(d.root,'csv',1,d.csv)?.error?.code==='NSC-GEN-E06','FR-24: empty or unpaired-surrogate CSV header is E06');}
}
