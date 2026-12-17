// SPDX-License-Identifier: MIT
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {parseLog,integer,day,summarise,limit,comma} from './totals.mjs';
import {makeCard} from './card.mjs';

const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const sample=read('example.md'),dates=parseLog(sample);
const opts={from:'2026-01-01',through:'2026-02-28',target:'30000',dates};
const manual=(entered='23070',target='30000')=>({...opts,dates:undefined,entered,target});
const first=sample.split('\n').find(l=>l.startsWith('- '));
const marker='<!-- received-funds:end -->';
function asLog(n){
  return '<!-- received-funds:start -->\n'+Array.from({length:n},(_,i)=>
    first.replaceAll('1'.repeat(64),(i+1).toString(16).padStart(64,'0'))+'\n').join('')+marker+'\n';
}
test('worked example, boundaries and empty log',()=>{
  assert.deepEqual(summarise(opts),{from:opts.from,through:opts.through,goal:30000n,total:23070n,
    left:6930n,rows:6,selected:5,tenths:769,percent:'76.9%'});
  assert.equal(summarise({...opts,from:'2026-02-13',through:'2026-03-01'}).total,5800n);
  assert.equal(summarise({...opts,from:'2026-02-13'}).selected,1);
  assert.equal(summarise({...opts,through:'2026-01-01'}).total,0n);
  assert.equal(summarise({...opts,dates:parseLog(asLog(0))}).total,0n);
  assert.equal(summarise({...opts,from:'',through:'2026-03-01'}).total,24570n);
  assert.deepEqual(parseLog('\uFEFF'+sample.replaceAll('\n','\r\n')),dates);
  assert.throws(()=>summarise({...opts,from:'2026-03-01'}),/Move/);
});
test('buckets multiple entries on one day with no raw data',()=>{
  const log=sample.replace('2026-01-08','2026-01-05');
  assert.deepEqual(parseLog(log).get('2026-01-05'),{sats:12120n,count:2});
  assert.deepEqual(parseLog('private notes\n'+log+'more notes'),parseLog(log));
  for(const total of dates.values())assert.deepEqual(Object.keys(total),['sats','count']);
});
test('duplicate, mismatched and invalid rows fail, even outside the date window',()=>{
  for(const s of [sample.replace(marker,first+'\n'+marker),sample.replace(marker,''),
    sample+marker,sample.replace('BTC','BCH'),sample.replace('4,860','4860'),
    sample.replace('sats','sat'),sample.replace('13:44:00','24:00:00'),
    sample.replace('0.00004860','0.00004861'),sample.replace('4,860','4,869'),
    sample.replace('0.00001500','0.00001501'),sample.replace('13:44:00','10:59:60'),
    sample.replace('2026-02-02','2026-02-29'),sample.replace('2026-03-01','2026-13-01'),
    sample.replace('mempool.space','example.org'),sample.replace('1'.repeat(64),'a'.repeat(64)),
    sample.replace(first,'<a href="example.org">stuff</a>'),sample.replace(first,first+' extra'),
    first,sample+'\0',null,123]){
    assert.throws(()=>parseLog(s),e=>!e.message.includes('1111111111111111'));
  }
});
test('size and row limits',()=>{
  const large=asLog(5000);
  assert.equal(summarise({...opts,dates:parseLog(large)}).total,24300000n);
  assert.throws(()=>parseLog(asLog(5001)),/5,000/);
  assert.throws(()=>parseLog('a'.repeat(limit)+sample),/2 MiB/);
  assert.throws(()=>parseLog('か'.repeat(700000)+sample),/2 MiB/);
  assert.equal(parseLog('a'.repeat(limit-sample.length-1)+'\n'+sample).size,6);
});
test('whole sats and UTC dates only',()=>{
  for(const s of ['00','01','1.1','0,012','0,1','01,000','12,34','1000,005','-1','1e2',' 2','0x10','+2','1/2','1 2','1'.repeat(17),'100,000,000,000,000,000',null,7]){
    assert.throws(()=>integer(s));
  }
  for(const s of ['2009-01-02','2025-02-29','2026-2-1','2026-04-31','2026-01-01T00:00:00','<svg/>','0',1,undefined]){
    assert.throws(()=>day(s));
  }
  assert.equal(day('2024-02-29'),'2024-02-29');
  assert.equal(integer('9,999,999,999,999,999'),9999999999999999n);
  assert.throws(()=>integer('0',true));
});
test('never rounds up and never reports more than 100 percent',()=>{
  for(const [a,b,p] of [['1','3','33.3%'],['1','1001','<0.1%'],['1','1000','0.1%'],['0','10','0%'],
    ['9999999999999998','9999999999999999','99.9%'],['1','1','100%'],['9','1','100%']]){
    assert.equal(summarise(manual(a,b)).percent,p);
  }
  for(let a=0;a<=100;a++)for(let b=1;b<=100;b++){
    const {tenths,left}=summarise(manual(String(a),String(b)));
    assert.equal(tenths,Math.min(1000,Math.floor(1000*a/b)));
    assert.equal(left,BigInt(Math.max(0,b-a)));
  }
  assert.match(makeCard(manual('1','1001')).svg,/&lt;0.1%/);
  assert.match(makeCard(manual('1','1001')).markdown('png'),/&lt;0.1%/);
});
test('only fixed SVG primitives and no account fields, active content or links',()=>{
  const changed=sample.replaceAll('1'.repeat(64),'c'.repeat(64)).replace('# Fictional Bitcoin receipts','<script>DO-NOT-PRINT</script>\nAddress: PRIVATE');
  for(const theme of ['day','night'])for(const badge of [false,true])for(const privateTotal of [false,true]){
    const style={theme,badge,privateTotal};
    const one=makeCard(opts,style);
    const two=makeCard({...opts,dates:parseLog(changed)},style);
    assert.equal(one.svg,two.svg);
    assert.doesNotMatch(one.svg,/111111111|DO-NOT-PRINT|href|<script|<image|<use|<a |https:|mempool|onload=|PRIVATE|receipt:/i);
    assert.equal(new Set([...one.svg.matchAll(/<([a-z]+)/g)].map(r=>r[1])).size,badge?4:5);
    if(privateTotal||badge)for(const text of [one.svg,one.alt,one.markdown('svg')]){
      assert.doesNotMatch(text,/23,070|30,000|6,930|23070|30000|6930/);
      assert.match(text,/76.9%/);
      if(badge)assert.doesNotMatch(text,/2026|Feb/);
    }
    assert.equal(one.markdown('svg'),'!['+one.alt+'](./'+one.name+'.svg)');
    assert.throws(()=>one.markdown('html'));
  }
  assert.throws(()=>makeCard(opts,{theme:'toString'}));
});
test('privacy modes cannot encode amount differences by the shape of the bar',()=>{
  for(const style of [{privateTotal:true},{badge:true}]){
    const a=makeCard(manual('23301','30000'),style);
    const b=makeCard(manual('46614','60000'),style);
    assert.equal(a.svg,b.svg);
    assert.equal(a.markdown('png'),b.markdown('png'));
  }
  assert.notEqual(makeCard(manual('1','2')).svg,makeCard(manual('2','4')).svg);
  assert.equal(comma(9999999999999999n),'9,999,999,999,999,999');
});
test('command line outputs match the checked samples and do not echo input on failure',()=>{
  const run=(input,...args)=>spawnSync(process.execPath,['export.mjs','--goal','30000','--through',opts.through,...args],{input,cwd:new URL('./',import.meta.url),encoding:'utf8'});
  for(const [args,file] of [[['--from',opts.from],'sats-progress.svg'],[['--badge'],'sats-badge.svg']]){
    const got=run(sample,...args);
    assert.equal(got.status,0,got.stderr);
    assert.equal(got.stdout,read(file));
    assert.equal(got.stderr,'');
  }
  for(const got of [run('DO-NOT-PRINT'),run(sample,'--goal','1'),run(sample,'--badge','--percent-only'),
    run(sample,'--through=2026-03-31'),run(sample,'--wrong=DO-NOT-PRINT'),run(Buffer.from([255]))]){
    assert.equal(got.status,2);
    assert.equal(got.stdout,'');
    assert.doesNotMatch(got.stderr,/DO-NOT-PRINT/);
  }
});
