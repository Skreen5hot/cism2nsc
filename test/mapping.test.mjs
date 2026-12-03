// Pinned module mapping: FR-20 through FR-32, FR-35, FR-50, FR-51.
import {assert} from './_assert.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SRC=new URL('../src/mapping.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {mapAttributes}=await import(SRC.href);
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const infer=(text,format)=>BIBSS.infer(text,{sampleSize:Number.MAX_SAFE_INTEGER,...(format?{format}:{})}).cism;
  const run=(node,format,size,csv=null)=>{try{return mapAttributes(node,format,size,csv);}catch{assert(false,'FR-20: mapping returns a result without throwing');return {};}};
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
  assert(canon(tr.multiline)===canon([{node:'#/notes',count:1}]),'FR-32: CSV edge line breaks are trimmed before multilineCount');
  const lineNode=infer(JSON.stringify({id:1,lines:['a\nb','c\rd','e\r\nf']})).root,lr=run(lineNode,'json',1);
  assert(canon(lr.multiline)===canon([{node:'#/lines',count:3}]),'FR-32: array string items count LF, CR and CRLF once each');
  assert(canon(notices(lr)['NSC-GEN-N08'])===canon(['#/lines']),'FR-32: N08 uses the attribute array node id');
  for(const input of ['{}','{"x":null}','{"x":[]}','{"x":{}}','{"x":[null]}']) assert(run(infer(input).root,'json',1)?.error?.code==='NSC-GEN-E05','FR-31: records with no writable attribute give E05');
  for(const header of ['', '\ud800']) {const d=infer(header+',id\n1,2\n','csv');assert(run(d.root,'csv',1,d.csv)?.error?.code==='NSC-GEN-E06','FR-24: empty or unpaired-surrogate CSV header is E06');}
}
