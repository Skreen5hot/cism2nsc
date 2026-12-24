// Pinned cli: FR-80, FR-81, FR-82, FR-83 (T-13, with --entities; T-25, with --references and --target), public subprocess interface only.
// NSC-GEN v0.4.1 (docs/NSC-GEN-V0.4.1-SPEC.md at 4ce6595): jira-search.entities.json on jira-search.json is accepted.
// NSC-GEN v0.5 (docs/NSC-GEN-V0.5-SPEC.md): --references and --target (FR-81, FR-83); E14 to E16 exit 1 (FR-82).
import {assert} from './_assert.mjs';
import {existsSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve,sep,basename} from 'node:path';
const CLI=new URL('../cli/nsc-gen.mjs',import.meta.url);
if(existsSync(fileURLToPath(CLI))) {
  const {NSCGen:G}=await import('../src/nsc-gen.mjs');
  const {canonicalize:canon}=await import('../vendor/nsc-validator/src/jcs.mjs');
  const AT='2026-12-02T00:00:00Z',tmp=mkdtempSync(join(tmpdir(),'nsc-gen-cli-'));
  const fixture=n=>fileURLToPath(new URL('./fixtures/'+n,import.meta.url));
  const parse=s=>{try{return JSON.parse(s);}catch{return null;}};
  const run=(args,flags=[])=>spawnSync(process.execPath,[...flags,fileURLToPath(CLI),...args],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
  const fixed=args=>[...args,'--generated-at',AT];
  try {
    const input=fixture('teams.csv'),bytes=new Uint8Array(readFileSync(input));
    const expected=G.fromSource(bytes,{name:'teams.csv',generatedAt:AT});
    const r=run(fixed([input]));
    assert(r.status===0,'FR-82 T-13: a ready contract exits 0');
    assert(r.stdout===G.serialize(expected.contract)+'\n','FR-80: CLI prints the canonical contract followed by a newline');
    assert(r.stderr==='NSC-GEN-N08 #/App Codes\n','FR-80: notices print code, space and comma-separated node ids on stderr');
    for(const option of [[],['--pretty']]) {
      const result=run(fixed([input,...option]));
      assert(result.status===0 && canon(parse(result.stdout))===canon(expected.contract),'FR-81: pretty and canonical modes print the same contract');
      if(option.length) assert(result.stdout.trim()===JSON.stringify(parse(result.stdout),null,2),'FR-81: --pretty uses the specified two-space JSON indentation');
    }
    const data=join(tmp,'input.json');writeFileSync(data,'{"meta":0,"auto":[{"id":1},{"id":2},{"id":3}],"rows":[{"id":4},{"id":5}]}');
    const keyed=run(fixed([data,'--record-set','#/rows/[]','--key','id','--system','test-system']));
    const contract=parse(keyed.stdout);
    assert(keyed.status===0 && contract?.source?.system==='test-system' && contract?.entities?.[0]?.identity?.strategy==='direct' && contract?.collections?.[0]?.locator?.expression==='$.rows[*]','FR-81: --record-set, --key and --system reach generation');
    const named=run(fixed([input,'--key','Team ID','--contract-id','nsc:team-register','--entity-name','team','--decided-by','A. Person','--system','registry']));
    const want=G.fromSource(bytes,{name:'teams.csv',generatedAt:AT,key:'Team ID',contractId:'nsc:team-register',entityName:'team',decidedBy:'A. Person',system:'registry'});
    assert(want.ok && named.status===0 && named.stdout===G.serialize(want.contract)+'\n','FR-81: --contract-id, --entity-name and --decided-by reach fromSource as contractId, entityName and decidedBy');
    const chosen=parse(named.stdout);
    assert(chosen?.contractId==='nsc:team-register' && chosen?.entities?.[0]?.name==='team' && chosen?.provenance?.decisions?.[0]?.by==='A. Person' && chosen?.source?.system==='registry','FR-81: the contract carries the given contract id, entity name, decider and system');
    const unstable=run(fixed([input,'--contract-id','not a stable id']));
    assert(unstable.status===1 && unstable.stdout==='' && /^NSC-GEN-E02\s/m.test(unstable.stderr),'FR-81, FR-82: a --contract-id that is not a stable id is refused with E02 and exit 1');
    const alternate=run([data,'--generated-at','2024-02-29T12:34:56Z']);
    assert(parse(alternate.stdout)?.provenance?.generatedAt==='2024-02-29T12:34:56Z','FR-81: --generated-at is retained exactly');
    const CLOCK='2031-06-07T08:09:10Z';
    const clock=`const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[${JSON.stringify(CLOCK)}]));}static now(){return RealDate.parse(${JSON.stringify(CLOCK)});}};`;
    const automatic=run([input],['--import','data:text/javascript,'+encodeURIComponent(clock)]);
    assert(automatic.status===0 && Date.parse(parse(automatic.stdout)?.provenance?.generatedAt)===Date.parse(CLOCK),'FR-81: without --generated-at the CLI reads the clock (fixed in this child)');
    const european=join(tmp,'europe.csv');writeFileSync(european,'id;amount\n1;12,50\n2;3,25\n');
    const delimited=run(fixed([european,'--delimiter',';']));
    assert(delimited.status===0 && parse(delimited.stdout)?.entities?.[0]?.attributes?.length===2 && parse(delimited.stdout)?.source?.artifacts?.[0]?.dialect?.delimiter===';' && parse(delimited.stdout)?.extensions?.['nsc-gen:generation']?.delimiterSource==='configured','FR-81: --delimiter configures CSV parsing rather than relying on detection');
    const rows=join(tmp,'rows.csv');writeFileSync(rows,'id,name\n'+Array.from({length:2001},(_,i)=>`${i},name${i}`).join('\n')+'\n');
    const sampled=run(fixed([rows,'--sample']));
    assert(sampled.status===0 && canon(parse(sampled.stdout)?.extensions?.['nsc-gen:generation']?.sampling)===canon({applied:true,inputRootValues:2001,sampledRootValues:2000,sampledRecords:2000}),'FR-81: --sample enables BIBSS sampling');
    assert(sampled.stderr.split(/\r?\n/).some(l=>l.trimEnd()==='NSC-GEN-N07'),'FR-80: notice without items prints its code on stderr');
    const refused=run(fixed([data,'--key','missing']));
    assert(refused.status===1 && refused.stdout==='' && /^NSC-GEN-E07\s/m.test(refused.stderr),'FR-82: a documented generation refusal exits 1 with code on stderr and no contract');
    for(const args of [[],[join(tmp,'missing.json')],['--key'],[data,'--unknown'],[data,'--contract-id'],[data,'--entity-name'],[data,'--decided-by']]) {
      const result=run(args);
      assert(result.status===64 && result.stdout==='' && result.stderr.trim().length>0 && result.stderr.trim().split(/\r?\n/).length===1,'FR-82: usage errors and unreadable files exit 64 with one stderr line');
    }
    // --entities (FR-81, FR-82; T-13).
    const users=fixture('jira-users.json'),usersEntities=fixture('jira-users.entities.json');
    const declared=run(fixed([users,'--entities',usersEntities,'--entity-name','issue']));
    const annexC=canon(JSON.parse(readFileSync(fixture('jira-users.contract.json'),'utf8')));
    assert(declared.status===0 && declared.stdout===annexC+'\n','FR-80 FR-81: --entities with --entity-name issue on jira-users.json prints jira-users.contract.json\'s canonical form');
    assert(declared.stderr==='NSC-GEN-N01 #/startAt, #/total\n','FR-80: the Annex C notice prints on stderr');
    const order=run(fixed(['--entity-name','issue','--entities',usersEntities,users]));
    assert(order.status===0 && order.stdout===annexC+'\n','FR-81: --entities may precede the file');
    // v0.4.1 (T-13, G13): the null assignee is accepted, so this prints jira-search-users.contract.json.
    const searchUsers=run(fixed([fixture('jira-search.json'),'--entities',fixture('jira-search.entities.json')]));
    assert(searchUsers.status===0 && searchUsers.stdout===canon(JSON.parse(readFileSync(fixture('jira-search-users.contract.json'),'utf8')))+'\n','FR-80 FR-81 T-13: --entities jira-search.entities.json on jira-search.json prints jira-search-users.contract.json\'s canonical form');
    assert(searchUsers.stderr==='NSC-GEN-N01 #/startAt, #/total\nNSC-GEN-N02 #/issues/[]/fields/resolution\nNSC-GEN-N05 #/issues/[]/fields/components\n','FR-80: Annex B\'s notices print on stderr');
    const rowsDecl=join(tmp,'o.entities.json');writeFileSync(rowsDecl,'[{"id":"o","key":"id","paths":["#/o"]}]');
    const many=join(tmp,'many.json');writeFileSync(many,JSON.stringify(Array.from({length:2001},(_,i)=>({n:i,o:{id:i}}))));
    const e12=run(fixed([many,'--sample','--entities',rowsDecl]));
    assert(e12.status===1 && e12.stdout==='' && /^NSC-GEN-E12\s/m.test(e12.stderr),'FR-82: --entities with --sample on a sampled JSON array exits 1 with E12 and no contract');
    const notArray=join(tmp,'object.entities.json');writeFileSync(notArray,'{"id":"user"}');
    const e02=run(fixed([users,'--entities',notArray]));
    assert(e02.status===1 && e02.stdout==='' && /^NSC-GEN-E02\s/m.test(e02.stderr),'FR-81 FR-82: a JSON --entities value that is not a declaration array is passed on and refused with E02, exit 1');
    const notJson=join(tmp,'bad.entities.json');writeFileSync(notJson,'[{"id": "user",');
    for(const [args,why] of [[fixed([users,'--entities',join(tmp,'missing.entities.json')]),'a missing --entities file'],[fixed([users,'--entities',notJson]),'an --entities file that is not JSON'],[[users,'--generated-at',AT,'--entities'],'--entities without a file']]) {
      const result=run(args);
      assert(result.status===64 && result.stdout==='' && result.stderr.trim().length>0 && result.stderr.trim().split(/\r?\n/).length===1,`FR-82: ${why} exits 64 with one stderr line`);
    }
    // --references and --target (FR-81, FR-82, FR-83; T-25).
    const json=n=>JSON.parse(readFileSync(fixture(n),'utf8'));
    const annexD=[
      ['orders.csv',['--references',fixture('orders.references.json'),'--target',fixture('customers.contract.json'),'--key','Order ID','--entity-name','order','--contract-id','nsc:example:orders']],
      ['lines.csv',['--references',fixture('lines.references.json'),'--target',fixture('accounts.contract.json'),'--key','Line ID','--entity-name','line','--contract-id','nsc:example:lines']],
    ];
    for(const [file,args] of annexD) {
      const expectedText=canon(json(file.replace('.csv','.contract.json')))+'\n';
      const printed=run(fixed([fixture(file),...args]));
      assert(printed.status===0 && printed.stdout===expectedText && printed.stderr==='',`FR-81 FR-83 T-25: ${args.slice(0,4).map(a=>basename(a)).join(' ')} on ${file} prints ${file.replace('.csv','.contract.json')}'s canonical form, with no notice`);
      const first=run(fixed([...args,fixture(file)]));
      assert(first.status===0 && first.stdout===expectedText,`FR-81: on ${file}, the options may precede the file`);
      const twice=run(fixed([fixture(file),...args,'--target',fixture(file==='orders.csv'?'accounts.contract.json':'customers.contract.json')]));
      assert(twice.status===0 && twice.stdout===expectedText,`FR-83: on ${file}, a second --target that no declaration pins changes nothing`);
    }
    // What fromSource receives, through an isolated public-module stub that returns its options as the contract.
    const api=new URL('../src/nsc-gen.mjs',import.meta.url).href;
    const echo=`export const NSCGen={build:'nsc-gen/1.3.0',serialize:JSON.stringify,fromSource(input,options){return {ok:true,contract:{options},report:null,notices:[],error:null,bibssDiagnostics:[]}}};`;
    const echoLoader=`export async function load(url,context,next){return url===${JSON.stringify(api)}?{format:'module',shortCircuit:true,source:${JSON.stringify(echo)}}:next(url,context);}`;
    const received=args=>{const r=run(fixed(args),['--no-warnings','--experimental-loader','data:text/javascript,'+encodeURIComponent(echoLoader)]);return r.status===0?parse(r.stdout)?.options??null:null;};
    const customers=json('customers.contract.json'),accounts=json('accounts.contract.json'),ordersRefs=json('orders.references.json');
    const two=received([fixture('orders.csv'),'--references',fixture('orders.references.json'),'--target',fixture('customers.contract.json'),'--target',fixture('accounts.contract.json')]);
    assert(canon(two?.references)===canon(ordersRefs) && canon(two?.targets)===canon([customers,accounts]),'FR-83 T-25: --references passes the parsed file as references, and --target given twice passes both targets in the order given');
    const swapped=received([fixture('orders.csv'),'--target',fixture('accounts.contract.json'),'--references',fixture('orders.references.json'),'--target',fixture('customers.contract.json')]);
    assert(canon(swapped?.targets)===canon([accounts,customers]),'FR-83: the targets keep the order of the --target options');
    const none=received([fixture('orders.csv'),'--references',fixture('orders.references.json')]);
    assert(none!==null && !Object.hasOwn(none,'targets') && canon(none.references)===canon(ordersRefs),'FR-83: without --target, targets is not passed');
    const neither=received([fixture('orders.csv')]);
    assert(neither!==null && !Object.hasOwn(neither,'targets') && !Object.hasOwn(neither,'references'),'FR-81: without --references and --target, neither member is passed');
    // E14, E15 and E16 exit 1 with the code on standard error and no contract (FR-82).
    const declare=(name,value)=>{const p=join(tmp,name);writeFileSync(p,JSON.stringify(value));return p;};
    const pin=ordersRefs[0].target,accountsPin=json('lines.references.json')[0].target;
    for(const [refs,targets,code] of [
      [declare('e14.references.json',[{attribute:'att:#/Nope',target:pin}]),[fixture('customers.contract.json')],'E14'],
      [declare('e15.references.json',ordersRefs),[],'E15'],
      [declare('e16.references.json',[{attribute:'att:#/Customer%20ID',target:accountsPin}]),[fixture('accounts.contract.json')],'E16'],
    ]) {
      const result=run(fixed([fixture('orders.csv'),'--key','Order ID','--references',refs,...targets.flatMap(t=>['--target',t])]));
      assert(result.status===1 && result.stdout==='' && new RegExp('^NSC-GEN-'+code+'\\s','m').test(result.stderr),`FR-82 T-25: ${code} exits 1 with its code on standard error and no contract`);
    }
    const notList=declare('object.references.json',{attribute:'att:#/Customer%20ID'});
    const e02refs=run(fixed([fixture('orders.csv'),'--references',notList,'--target',fixture('customers.contract.json')]));
    assert(e02refs.status===1 && e02refs.stdout==='' && /^NSC-GEN-E02\s/m.test(e02refs.stderr),'FR-82 FR-83: a JSON --references value that is not a declaration array is passed on and refused with E02, exit 1');
    const badJson=join(tmp,'bad.json');writeFileSync(badJson,'[{"attribute": ');
    for(const [args,why] of [
      [fixed([fixture('orders.csv'),'--references',join(tmp,'missing.references.json'),'--target',fixture('customers.contract.json')]),'a missing --references file'],
      [fixed([fixture('orders.csv'),'--references',badJson,'--target',fixture('customers.contract.json')]),'a --references file that is not JSON'],
      [fixed([fixture('orders.csv'),'--references',fixture('orders.references.json'),'--target',join(tmp,'missing.contract.json')]),'a missing --target file'],
      [fixed([fixture('orders.csv'),'--references',fixture('orders.references.json'),'--target',badJson]),'a --target file that is not JSON'],
      [fixed([fixture('orders.csv'),'--references',fixture('orders.references.json'),'--target',fixture('customers.contract.json'),'--target',badJson]),'a second --target file that is not JSON'],
      [[fixture('orders.csv'),'--generated-at',AT,'--references'],'--references without a file'],
      [[fixture('orders.csv'),'--generated-at',AT,'--target'],'--target without a file'],
    ]) {
      const result=run(args);
      assert(result.status===64 && result.stdout==='' && result.stderr.trim().length>0 && result.stderr.trim().split(/\r?\n/).length===1,`FR-82 T-25: ${why} exits 64 with one stderr line`);
    }
    // Supply a documented E99 Result through an isolated public-module stub. No source is changed.
    const stub=`export const NSCGen={build:'nsc-gen/1.3.0',serialize:JSON.stringify,fromSource(){return {ok:false,contract:null,report:null,notices:[],error:{code:'NSC-GEN-E99',message:'Injected assessment failure.'},bibssDiagnostics:[]}}};`;
    const loader=`export async function load(url,context,next){return url===${JSON.stringify(api)}?{format:'module',shortCircuit:true,source:${JSON.stringify(stub)}}:next(url,context);}`;
    const failure=run(fixed([input]),['--no-warnings','--experimental-loader','data:text/javascript,'+encodeURIComponent(loader)]);
    assert(failure.status===3 && failure.stdout==='' && /^NSC-GEN-E99\s/m.test(failure.stderr),'FR-82: an E99 library result exits 3');
  } finally {
    const safe=resolve(tmp).startsWith(resolve(tmpdir())+sep)&&basename(tmp).startsWith('nsc-gen-cli-');
    assert(safe,'FR-82: temporary CLI fixtures remain inside the task directory under os.tmpdir');
    if(safe)rmSync(tmp,{recursive:true,force:true});
  }
}
