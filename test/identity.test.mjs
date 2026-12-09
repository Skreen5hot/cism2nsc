// Pinned module identity: FR-40, FR-41, FR-42, FR-43, FR-45; leaf inputs only.
import {assert} from './_assert.mjs';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SRC=new URL('../src/identity.mjs',import.meta.url);
if(existsSync(fileURLToPath(SRC))) {
  const {applyIdentity}=await import(SRC.href);
  const {BIBSS}=await import('../vendor/bibss/src/bibss.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const cism=BIBSS.infer('[{"objects":[{}],"id":1,"optional":"x"},{"objects":[],"id":2}]',{sampleSize:Number.MAX_SAFE_INTEGER}).cism;
  // Construct the documented Mapped input, with counts taken from real CISM edges.
  const mapped=()=>({attributes:cism.root.properties.map(e=>({id:'att:'+e.target.id,name:e.name,discoveryStatus:'observed',source:{locator:{language:'jsonpath',expression:'$.'+e.name+(e.target.kind==='array'?'[*]':''),confidence:'observed'}},value:{kind:e.target.kind==='array'?'object':e.target.primitiveType==='integer'?'integer':'string',cardinality:{min:0,max:e.target.kind==='array'?'*':1}},absence:{missing:'no-observation',null:'no-value',emptyString:'no-value',emptyArray:e.target.kind==='array'?'no-value':'not-applicable'},evidence:{sampleSize:2,occurrences:e.occurrences}})),sourceNodes:cism.root.properties.map(e=>e.target.id),edgeOccurrences:cism.root.properties.map(e=>e.occurrences),nullCounts:cism.root.properties.map(e=>e.target.nullCount),omitted:[],multiline:[],notices:[]});
  const ctx=key=>({name:'data.json',sha256:'a'.repeat(64),generatedAt:'2026-12-02T00:00:00Z',system:'unknown',contractId:'nsc:test',entityName:null,recordSet:null,key,decidedBy:'author'});
  const run=(m,key=null)=>{try{return applyIdentity(m,2,ctx(key));}catch{assert(false,'FR-40: applyIdentity returns a result without throwing');return {};}};
  const m=mapped(),snapshot=canon(m),r=run(m);
  assert(canon(r.identity)===canon({strategy:'provisional',components:['att:#/id']}),'FR-40: provisional component is the first non-object attribute');
  assert(canon(r.attributes)===canon(m.attributes) && canon(r.decisions)===canon([]),'FR-40: default identity changes no attribute and records no override');
  const list=mapped();list.attributes[0].value.kind='string';
  assert(run(list).identity?.components?.[0]==='att:#/objects','FR-40: a non-object list is eligible as the provisional component');
  const k=run(m,'id'),expected=structuredClone(m.attributes);expected[1].value.cardinality={min:1,max:1};expected[1].absence={missing:'error',null:'error',emptyString:'error',emptyArray:'not-applicable'};
  assert(canon(k.identity)===canon({strategy:'direct',components:['att:#/id'],collisionPolicy:'error'}),'FR-42: a named valid key makes direct identity with collisionPolicy error');
  assert(canon(k.attributes)===canon(expected),'FR-42: only the key cardinality and absence actions change');
  assert(canon(k.decisions)===canon([{target:'/entities/0/identity',outcome:'overridden',proposed:{strategy:'provisional',components:['att:#/id']},by:'author',at:'2026-12-02T00:00:00Z'}]),'FR-43: override decision records the proposed default, target, author and time');
  const other=mapped(),otherCism=BIBSS.infer('[{"id":1,"optional":"x"},{"id":2,"optional":"y"}]',{sampleSize:Number.MAX_SAFE_INTEGER}).cism;
  other.edgeOccurrences[2]=otherCism.root.properties[1].occurrences;other.attributes[2].evidence.occurrences=2;
  const different=run(other,'optional');
  assert(different.identity?.components?.[0]==='att:#/optional' && different.decisions?.[0]?.proposed?.components?.[0]==='att:#/id','FR-43: proposed identity remains the default when a different key is chosen');
  assert(canon(m)===snapshot,'FR-42: applyIdentity does not change Mapped');
  assert(k.attributes!==m.attributes && k.attributes?.every((a,i)=>a!==m.attributes[i]),'FR-42: identity returns new attribute objects');
  if(k.attributes?.[1]?.value?.cardinality) k.attributes[1].value.cardinality.min=0;
  assert(canon(m)===snapshot,'FR-42: mutating returned key cardinality does not change the input');
  for(const [why,edit,key] of [
    ['missing name',()=>{},'absent'],['object kind',()=>{},'objects'],['not present in every record',()=>{},'optional'],
    ['non-scalar cardinality',x=>{x.attributes[1].value.cardinality.max='*';},'id'],
    ['scalar object kind',x=>{x.attributes[1].value.kind='object';},'id'],
    ['null value',x=>{x.nullCounts[1]=1;},'id'],
    ['ambiguous name',x=>{x.attributes[2].name='id';},'id'],
  ]) {const x=mapped();edit(x);assert(run(x,key)?.error?.code==='NSC-GEN-E07',`FR-41: ${why} is E07`);}
  const onlyObjects=mapped();onlyObjects.attributes=onlyObjects.attributes.slice(0,1);onlyObjects.sourceNodes=onlyObjects.sourceNodes.slice(0,1);onlyObjects.edgeOccurrences=onlyObjects.edgeOccurrences.slice(0,1);onlyObjects.nullCounts=onlyObjects.nullCounts.slice(0,1);
  assert(run(onlyObjects)?.error?.code==='NSC-GEN-E09','FR-40: no non-object component is E09');
  assert(run(onlyObjects,'objects')?.error?.code==='NSC-GEN-E07','FR-41: a supplied unusable key gives E07 before default E09');
  // FR-45: the record entity as FR-94 leaves it may hold attributes of kind reference. A key naming one is E07;
  // a reference may still be FR-40's provisional component.
  const withRef=()=>{const x=mapped();
    x.attributes.unshift({id:'att:#/o',name:'o',discoveryStatus:'observed',source:{locator:{language:'jsonpath',expression:'$.o.k',confidence:'observed'}},
      value:{kind:'reference',cardinality:{min:0,max:1},targetEntity:'ent:o',containment:'referenced'},
      absence:{missing:'no-observation',null:'no-value',emptyString:'no-value',emptyArray:'not-applicable'},evidence:{sampleSize:2,occurrences:2,observedValueCount:2,typeDistribution:{string:2}}});
    x.sourceNodes.unshift('#/o');x.edgeOccurrences.unshift(2);x.nullCounts.unshift(0);return x;};
  assert(run(withRef(),'o')?.error?.code==='NSC-GEN-E07','FR-45: a key naming an attribute of kind reference is E07, though it is 1-valued, present and never null');
  assert(run(withRef(),'o.k')?.error?.code==='NSC-GEN-E07','FR-45: a key naming a member of a declared object names no attribute, E07');
  assert(canon(run(withRef()).identity)===canon({strategy:'provisional',components:['att:#/o']}),'FR-40 FR-45: a reference may be the provisional component');
  {const r=run(withRef(),'id');assert(canon(r.identity)===canon({strategy:'direct',components:['att:#/id'],collisionPolicy:'error'}) && canon(r.attributes?.[0])===canon(withRef().attributes[0]),'FR-42 FR-45: a key on another attribute leaves the reference unchanged');}
  const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
  assert(run(freeze(mapped()),'id').identity?.strategy==='direct','FR-42: deeply frozen Mapped is accepted');
}
