// SPDX-License-Identifier: MIT
import {summarise,comma} from './totals.mjs';

const schemes = {
  night:{bg:'#0e2939',tint:'#163949',text:'#fbfaf1',accent:'#ffc783',soft:'#c0d6dc',line:'#385967',fill:'#75dfbd'},
  day:{bg:'#fff8e9',tint:'#f3ebd8',text:'#123c41',accent:'#a34120',soft:'#365e61',line:'#c5d2c9',fill:'#006958'}
};
const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
function dateText(s){
  const [y,m,d]=s.split('-').map(Number);
  return d+' '+month[m-1]+' '+y;
}
const escapeXML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const unit=n=>comma(n)+' '+(n===1n?'sat':'sats');

export function makeCard(input,{theme='night',badge=false,privateTotal=false,sample=false}={}){
  if(!['night','day'].includes(theme))throw new Error('Choose day or night.');
  const info=summarise(input);
  const {from,through,goal,total,left,percent,tenths}=info;
  const pal=schemes[theme];
  const mode=sample?'Example':input.dates instanceof Map?'Receipt log':'Manual total';
  const range=(from?dateText(from)+' – ':'Through ')+dateText(through)+' UTC';
  const compact=privateTotal||badge;
  const quantity=compact?'':unit(total)+' logged toward '+unit(goal)+'. ';
  const detail=left===0n?'Goal reached':compact?'To target':unit(left)+' to go';
  const alt=mode+'. '+(badge?'Bitcoin goal at '+percent+'.':
    quantity+percent+' of the Bitcoin goal. '+range+'.');
  const name=badge?'sats-badge':'sats-progress';
  const [width,height]=badge?[450,64]:[1200,630];
  const parts=['<svg xmlns="http://www.w3.org/2000/svg" role="img" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">',
    '<title>'+escapeXML(alt)+'</title>'];
  function rect(x,y,w,h,r,color){
    parts.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>');
  }
  function label(x,y,text,size,color,weight=500,anchor='start',spacing=0){
    parts.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" letter-spacing="'+spacing+'" font-family="Arial, Helvetica, sans-serif" fill="'+color+'">'+escapeXML(text)+'</text>');
  }
  function bars(x,y,w,h,count,gap){
    const stride=(w+gap)/count;
    for(let i=0;i<count;i++){
      const pos=+(x+stride*i).toFixed(3),slot=+(stride-gap).toFixed(3);
      rect(pos,y,slot,h,Math.min(4,slot/3),pal.line);
      const ratio=Math.max(0,Math.min(1,tenths*count/1000-i));
      if(ratio>0)rect(pos,y,+(slot*ratio).toFixed(3),h,Math.min(4,slot*ratio/3),pal.fill);
    }
  }
  rect(0,0,width,height,badge?14:36,pal.bg);
  if(badge){
    label(21,39,sample?'EXAMPLE':'SATS',17,pal.soft,700,'start',1);
    bars(125,20,191,24,20,3);
    label(427,40,percent,23,pal.text,700,'end');
  }else{
    for(let i=0;i<4;i++)rect(64+i*14,75-i*8,9,18+i*8,4,pal.accent);
    label(144,86,'BITCOIN  /  '+mode.toUpperCase(),24,pal.soft,700,'start',2);
    // A fixed motif. Its shape never encodes receipts, dates or balances.
    for(let i=0;i<5;i++){
      const r=46+13*i;
      parts.push('<path d="M '+(1070-r)+' 118 a '+r+' '+r+' 0 0 1 '+(2*r)+' 0" fill="none" stroke="'+(i===2?pal.accent:pal.line)+'" stroke-width="5"/>');
    }
    if(compact){
      label(60,285,percent,160,pal.text,700,'start',-5);
      label(1136,280,'of goal',48,pal.soft,500,'end');
    }else{
      const amount=comma(total),digits=amount.length;
      const size=digits>17?55:digits>13?69:digits>10?83:digits>8?99:120;
      label(60,270,amount,size,pal.text,700,'start',-1);
      label(66,325,total===1n?'sat logged':'sats logged',30,pal.soft,500);
      label(1136,266,percent,70,pal.accent,700,'end',-2);
      label(1136,325,'of '+unit(goal),30,pal.soft,500,'end');
    }
    bars(66,378,1068,50,50,6);
    label(66,492,compact?'Progress snapshot':'Logged receipts',26,pal.soft,600);
    label(1136,492,detail,29,pal.fill,700,'end');
    rect(66,531,1068,2,0,pal.line);
    label(66,586,range,24,pal.soft);
    label(1136,586,'SATS PROGRESS',21,pal.soft,700,'end',2);
  }
  parts.push('</svg>');
  const svg=parts.join('\n')+'\n';
  const markdown=ext=>{
    if(!['svg','png'].includes(ext))throw new Error('Choose SVG or PNG.');
    return '!['+alt.replaceAll('<','&lt;')+'](./'+name+'.'+ext+')';
  };
  return {svg,name,width,height,alt,markdown,info};
}
