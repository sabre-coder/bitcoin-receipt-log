// The web build never offers a file picker. The offline version reads local logs only.
const el=id=>document.getElementById(id);
const here=location.protocol==='file:';
const local=offline&&here;
const today=()=>new Date().toISOString().slice(0,10);
let mode='example',dates,working=false,request=0,rev=0,current,ext='svg';
const feedback=(message,error=false)=>{
  el('feedback').textContent=message;
  el('feedback').classList.toggle('error',error);
};
function resetOutput(){
  rev++;
  current=null;
  el('image').hidden=true;
  el('image').removeAttribute('src');
  el('image').alt='';
  el('empty').hidden=false;
  el('size').textContent='';
  el('embed').value='';
  el('snippet').hidden=true;
  for(const id of ['svg','png','copy'])el(id).disabled=true;
  if(el('support'))el('support').hidden=true;
}
function update(){
  resetOutput();
  const badge=el('format').value==='badge';
  const privateTotal=el('private').checked;
  const options={sample:mode==='example'||mode==='sample-file',badge,privateTotal,theme:el('theme').value};
  el('private').disabled=badge;
  el('private').closest('label').hidden=badge;
  el('privacy').textContent=badge?'The badge shows only the percentage and a short label.':
    privateTotal?'The card shows the percentage and date range. The amounts stay out of both exports.':
    'The full card includes the goal, total and chosen dates.';
  el('picture').classList.toggle('badge',badge);
  if(working)return feedback('Reading the log on this device…');
  if(mode==='error')return feedback('Choose a valid file, enter your total or return to the example.',true);
  el('explain').textContent=mode==='manual'?'Dates label the image. Enter the total for that window.':
    'Dates include both days, in UTC. Leave From empty to include all earlier entries.';
  try{
    if(el('from').validity.badInput)throw Error('Enter a complete start date or clear it.');
    const input={dates,entered:el('total').value.trim(),target:el('target').value.trim(),
      from:el('from').value,through:el('through').value};
    const result=makeCard(input,options);
    current=result;
    el('image').alt=result.alt;
    el('image').src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(result.svg);
    el('empty').hidden=true;
    el('image').hidden=false;
    el('size').textContent=result.width+' × '+result.height+' px';
    for(const id of ['svg','png','copy'])el(id).disabled=false;
    const r=result.info;
    let status=dates?r.selected+' of '+r.rows+' entries in range. ':'Manual total. ';
    if(!badge&&!privateTotal)status+=comma(r.total)+' of '+comma(r.goal)+' sats. ';
    status+=r.percent+' of goal.';
    if(dates&&r.selected===0)status+=' No entries on these dates.';
    feedback(status);
  }catch(error){feedback(error.message,true)}
}
function source(kind){
  mode=kind;
  el('example').setAttribute('aria-pressed',String(kind==='example'));
  el('manual').setAttribute('aria-pressed',String(kind==='manual'));
  el('amount').hidden=kind!=='manual';
  el('total').value='';
  el('source').textContent={
    'example':'Six fictional entries. Try moving the end date to 1 March 2026.',
    'sample-file':'Fictional log loaded from this device.',
    'manual':'Enter one public total. Keep your log and address private.',
    'file':'Receipt log loaded locally. No file name or transaction details appear on the image.',
    'error':'No log loaded. Previous results cleared.'
  }[kind];
}
function choose(kind,reset=false){
  request++;
  working=false;
  dates=kind==='example'?parseLog(sampleText):undefined;
  source(kind);
  el('from').value=kind==='example'?'2026-01-01':'';
  el('through').value=kind==='example'?'2026-02-28':today();
  el('target').value=kind==='example'?'30000':'';
  ext='svg';
  if(reset){el('format').value='card';el('theme').value='night';el('private').checked=false;}
  update();
  if(kind==='manual'){
    feedback('Add the total and goal in whole sats.');
    el('total').focus();
  }
}
if(offline){
  el('open').hidden=!local;
  el('importNote').hidden=local;
  if(local){
    el('open').addEventListener('click',()=>el('file').click());
    el('file').addEventListener('change',async()=>{
      const file=el('file').files[0];
      if(!file)return;
      el('file').value='';
      const index=++request;
      working=true;
      dates=undefined;
      source('error');
      el('source').textContent='Checking the receipt log locally.';
      el('from').value='';el('through').value=today();el('target').value='';
      ext='svg';
      update();
      try{
        if(!/\.md$/i.test(file.name))throw Error('Choose the .md file from Bitcoin Receipt Log. Never use a wallet file.');
        if(file.size>limit)throw Error('Choose a receipt log up to 2 MiB.');
        let text;
        try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
        catch{throw Error('Cannot read this UTF-8 file. Choose the original RECEIPTS.md.')}
        if(index!==request)return;
        dates=parseLog(text);
        const sampleFile=text.includes('# Fictional Bitcoin receipts')||text.replaceAll('\r','').trim()===sampleText.trim();
        source(sampleFile?'sample-file':'file');
        working=false;
        update();
        feedback('Log ready. Enter the goal, then choose the date range.');
        el('target').focus();
      }catch(error){
        if(index!==request)return;
        working=false;
        source('error');
        resetOutput();
        feedback(error.message,true);
      }
    });
  }
}
for(const id of ['example','manual'])el(id).addEventListener('click',()=>choose(id));
el('reset').addEventListener('click',()=>{choose('example',true);el('example').focus()});
for(const id of ['target','total','from','through','format','theme','private']){
  el(id).addEventListener('input',update);
  el(id).addEventListener('change',update);
}
function showSnippet(){
  el('snippet').hidden=false;
  el('embed').value=current.markdown(ext);
}
async function save(type){
  if(!current)return;
  const card=current,ticket=rev;
  try{
    let blob=new Blob([card.svg],{type:'image/svg+xml;charset=utf-8'});
    if(type==='png'){
      const img=new Image();
      img.src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(card.svg);
      await img.decode();
      if(ticket!==rev)return;
      const canvas=document.createElement('canvas');
      canvas.width=card.width;canvas.height=card.height;
      canvas.getContext('2d').drawImage(img,0,0,card.width,card.height);
      blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw Error();
    }
    if(ticket!==rev)return;
    const a=document.createElement('a');
    const url=URL.createObjectURL(blob);
    a.href=url;a.download=card.name+'.'+type;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    ext=type;
    showSnippet();
    feedback('Download started for '+card.name+'.'+type+'. Check the file before sharing.');
    if(local&&['file','manual'].includes(mode))el('support').hidden=false;
  }catch{
    if(ticket===rev)feedback('This browser could not export the image. Try saving SVG.',true);
  }
}
for(const type of ['svg','png'])el(type).addEventListener('click',()=>save(type));
el('copy').addEventListener('click',async()=>{
  if(!current)return;
  const ticket=rev;
  showSnippet();
  const snippet=el('embed').value;
  try{
    await navigator.clipboard.writeText(snippet);
    if(ticket===rev)feedback('Markdown copied. Save the matching '+ext.toUpperCase()+' file beside it.');
  }catch{
    if(ticket!==rev)return;
    el('embed').focus();el('embed').select();
    feedback('Select and copy the Markdown below. Save the matching image separately.');
  }
});
choose('example',true);
