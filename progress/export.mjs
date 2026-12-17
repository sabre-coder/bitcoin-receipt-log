#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Read the Markdown from standard input only. No filesystem or network calls.
import {parseArgs} from 'node:util';
import {parseLog,limit} from './totals.mjs';
import {makeCard} from './card.mjs';
const usage='node export.mjs --goal SATS --through YYYY-MM-DD [--from YYYY-MM-DD] [--day] [--badge | --percent-only] < RECEIPTS.md';
async function main(){
  let options;
  try{
    const args=process.argv.slice(2);
    if(new Set(args.filter(x=>x.startsWith('--')).map(x=>x.split('=')[0])).size!==args.filter(x=>x.startsWith('--')).length)
      throw Error();
    const name={type:'string'},flag={type:'boolean'};
    options=parseArgs({args,strict:true,allowPositionals:false,options:{
      goal:name,from:name,through:name,badge:flag,day:flag,'percent-only':flag,help:flag
    }}).values;
  }catch{throw Error(usage)}
  if(options.help){process.stdout.write(usage+'\nWrites an SVG to standard output. No uploads.\n');return}
  if(!options.goal||!options.through||(options.badge&&options['percent-only'])||process.stdin.isTTY)throw Error(usage);
  let size=0;
  const chunks=[];
  for await (const chunk of process.stdin){
    size+=chunk.length;
    if(size>limit)throw Error('Log exceeds 2 MiB.');
    chunks.push(chunk);
  }
  let raw;
  try{raw=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))}
  catch{throw Error('Choose a UTF-8 Markdown log.')}
  const dates=parseLog(raw);
  const input={dates,from:options.from,through:options.through,target:options.goal};
  const result=makeCard(input,{theme:options.day?'day':'night',badge:options.badge,
    privateTotal:options['percent-only'],sample:raw.includes('# Fictional Bitcoin receipts')});
  process.stdout.write(result.svg);
}
main().catch(e=>{process.stderr.write(e.message+'\n');process.exitCode=2});
