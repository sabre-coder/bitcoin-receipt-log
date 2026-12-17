// SPDX-License-Identifier: MIT
// Convert a strict Receipt Log to day totals. No address or ID is returned.
export const limit = 2 * 1024 * 1024;
export const maxRows = 5000;
const maxSats = 9999999999999999n;
const start = '<!-- received-funds:start -->', end = '<!-- received-funds:end -->';
const entry = /^- (\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) UTC \(block time\): \*\*([1-9]\d{0,2}(?:,\d{3}){0,5}) sats \((\d{1,8}\.\d{8}) BTC\)\*\*; \[transaction\]\(https:\/\/mempool\.space\/tx\/([a-f0-9]{64})\)\. <!-- bitcoin-receipt:([a-f0-9]{64}) -->$/;
const fail = m => {throw new Error(m)};
export function day(text,label='date'){
  const msg='Choose a real '+label+' from 3 Jan 2009 to 31 Dec 9999.';
  if(typeof text!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(text)||text<'2009-01-03')fail(msg);
  const t=Date.parse(text+'T00:00:00Z');
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==text)fail(msg);
  return text;
}
export function integer(s,goal=false){
  const msg=goal?'Enter a goal of at least 1 sat, using up to 16 digits.':
    'Enter the logged total in whole sats, using 0 to 9,999,999,999,999,999.';
  if(typeof s!=='string'||!/^(?:0|[1-9]\d{0,15}|[1-9]\d{0,2}(?:,\d{3}){1,5})$/.test(s))fail(msg);
  const n=BigInt(s.replaceAll(',',''));
  if(n>maxSats||(goal&&n===0n))fail(msg);
  return n;
}
export const comma = n => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');
export function parseLog(text){
  if(typeof text!=='string'||text.length>limit||new TextEncoder().encode(text).length>limit)
    fail('Choose a RECEIPTS.md log up to 2 MiB.');
  if(/[\0\uFFFD]/.test(text))fail('Use the original UTF-8 Markdown receipt log.');
  const clean=text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
  const marker='Use one complete marked receipt block in RECEIPTS.md.';
  if(clean.split(start).length!==2||clean.split(end).length!==2)fail(marker);
  const lines=clean.split('\n');
  const i=lines.indexOf(start),j=lines.indexOf(end);
  if(i<0||j<=i)fail(marker);
  const dates=new Map(),ids=new Set();
  for(let k=i+1;k<j;k++){
    const line=lines[k];
    if(!line.trim())continue;
    if(ids.size>=maxRows)fail('Use a log with at most 5,000 entries.');
    const bad='Check the original entry on line '+(k+1)+'.';
    const r=entry.exec(line);
    if(!r||r[5]!==r[6]||!/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(r[2]))fail(bad);
    const stamp=day(r[1],'receipt date');
    const n=integer(r[3]);
    const exact=n/100000000n+'.'+String(n%100000000n).padStart(8,'0');
    if(exact!==r[4]||comma(n)!==r[3])fail(bad);
    if(ids.has(r[5]))fail('Duplicate transaction on line '+(k+1)+'. Check the original log.');
    ids.add(r[5]);
    const total=dates.get(stamp)??{sats:0n,count:0};
    dates.set(stamp,{sats:total.sats+n,count:total.count+1});
  }
  return dates;
}
export function summarise({dates,entered,from='',through,target}){
  day(through,'through date');
  if(from&&day(from,'start date')>through)fail('Move the start date before or onto the through date.');
  const goal=integer(target,true);
  let total=0n,selected=0,rows=0;
  if(dates instanceof Map){
    for(const [date,{sats,count}] of dates){
      rows+=count;
      if((!from||date>=from)&&date<=through){
        total+=sats;
        selected+=count;
      }
    }
    if(total>maxSats)fail('Use a shorter reporting window. This total exceeds 16 digits.');
  }else total=integer(entered);
  const left=goal>total?goal-total:0n;
  const tenths=Number(total>=goal?1000n:total*1000n/goal);
  const percent=tenths===0&&total>0n?'<0.1%':tenths%10===0?tenths/10+'%':(tenths/10).toFixed(1)+'%';
  return {from,through,goal,total,left,rows,selected,tenths,percent};
}
