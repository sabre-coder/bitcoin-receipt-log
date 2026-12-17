// SPDX-License-Identifier: MIT
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {makeCard} from './card.mjs';
import {parseLog} from './totals.mjs';
const file=f=>new URL(f,import.meta.url);
const read=f=>readFileSync(file(f),'utf8').replaceAll('\r\n','\n');
const hash=(text,encoding='base64')=>createHash('sha256').update(text).digest(encoding);
function write(path,body){
  if(process.argv.includes('--check')){
    if(read(path)!==body)throw Error('Regenerate '+path);
  }else writeFileSync(file(path),body);
}
const example=read('example.md');
const input={dates:parseLog(example),target:'30000',from:'2026-01-01',through:'2026-02-28'};
for(const badge of [false,true]){
  const {name,svg}=makeCard(input,{sample:true,badge});
  write(name+'.svg',svg);
}
const modules=['totals.mjs','card.mjs'].map(f=>read(f).replace(/^import [^\n]+/gm,'').replace(/^export /gm,'')).join('\n');
const css=read('style.css');
const client=read('client.js');
const webClient=client.replace(/if\(offline\)\{[\s\S]*?\n\}\nfor\(const id of \['example'/,"for(const id of ['example'");
if(webClient.includes("el('file')"))throw Error('Review offline file handling.');
const root='https://github.com/sabre-coder/bitcoin-receipt-log';
const url='https://sabre-coder.github.io/sats-progress/';
const download='<p><a target="_blank" rel="noopener noreferrer" href="'+root+'/releases/tag/progress-v1.0.0">Get the free offline editor ↗</a> to read a RECEIPTS.md file from Bitcoin Receipt Log. The web demo only uses the example or your manual total.</p>';
const help='<details><summary>Can I use my own receipt log?</summary>';
const privacy='<p>Keep your wallet files, addresses, private keys and recovery words away from this tool. The exported picture is public if you post it. Your dates and the amounts you choose to show may reveal information.</p></details>';
for(const offline of [true,false]){
  const js=["'use strict';",'/* '+read('../LICENSE').replaceAll('*/','* /')+'*/',modules,
    'const offline='+offline+';',
    'const sampleText='+JSON.stringify(example).replaceAll('<','\\u003c')+';',offline?client:webClient].join('\n');
  const attrs={
    JS:hash(js),CSS:hash(css),STYLE:css,SCRIPT:js,
    LINK:offline?'':'<link rel="canonical" href="'+url+'">',
    IMPORT:offline?'<button type="button" id="open" aria-describedby="logNotice" hidden>Open log</button><input id="file" type="file" accept=".md" aria-label="Receipt log in Markdown" hidden>':'',
    SUPPORT:offline?'<p id="support" hidden>Optional · <a target="_blank" rel="noopener noreferrer" href="'+root+'#support">Support the open-source tools ↗</a>. All exports are free.</p>':'',
    HELP:help+(offline?'<p id="logNotice">Open only RECEIPTS.md produced by Bitcoin Receipt Log. The editor checks one marked block locally, up to 5,000 entries and 2 MiB. It does not recheck the blockchain.</p><p id="importNote" hidden>Save this HTML file and open it locally to import a log.</p>':download)+privacy
  };
  const html=read('frame.html').replace(/@@([A-Z]+)@@/g,(_,key)=>{if(!(key in attrs))throw Error(key);return attrs[key]}).replace(/^[ \t]+$/gm,'');
  if(/@@[A-Z]+@@|<iframe|<form/i.test(html)||html.match(/<script/gi)?.length!==1||html.match(/<\/script>/gi)?.length!==1)throw Error('Check the template.');
  if(!offline&&/type="file"|#support"|\.arrayBuffer\(/.test(html))throw Error('Web build has offline-only elements.');
  write(offline?'Sats-Progress.html':'index.html',html);
  if(offline)write('SHA256SUMS',hash(html,'hex')+'  Sats-Progress.html\n');
}
