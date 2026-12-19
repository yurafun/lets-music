"use strict";
let routeFrom=0,ticketOffset=0;
const chapterOf=q=>LM.chapters.find(c=>c.id===q.chapter);
const titleFor=k=>k?'從'+LM.chapters[k].title+'開始':'從頭開始';
function makeTickets(){
 const target=$('.tickets');target.replaceChildren();
 LM.chapters.forEach((ch,k)=>{
  const btn=document.createElement('button');
  btn.className='ticket';btn.dataset.do=k===0?'playZero':k===1?'playOne':'begin-'+k;
  btn.setAttribute('aria-label',titleFor(k)+'，'+ch.subtitle);
  btn.innerHTML='<div class="keyVisual"><img class="location" src="'+art(ch.bg)+'" alt=""><div class="cutout"><img class="'+(ch.hero==='host'?'hostMask':'')+'" src="'+art(ch.hero)+'" alt=""></div><span class="issue">'+ch.badge+'</span><b class="spark">✦</b><b class="spark two">✦</b></div><div class="stub"><span>'+esc(ch.title)+' <em></em> '+esc(ch.subtitle)+'</span><strong>'+esc(titleFor(k))+'</strong>'+icon('play')+'</div>';
  target.append(btn)
 });
 const last=LM.chapters.at(-1);
 $('#finish h2').textContent=last.title+'完';
 if(LM.chapters.length>2)$('.foot').innerHTML=last.badge+' <em aria-hidden="true"><span>♥</span></em> 序章 至 '+esc(last.title);
 ticketPage(0)
}
function ticketPage(i,focus=false){
 const t=$$('.ticket');ticketOffset=Math.floor(i/2)*2;
 t.forEach((b,n)=>b.hidden=n<ticketOffset||n>=ticketOffset+2);
 $('#prevTicket').hidden=ticketOffset===0;$('#nextTicket').hidden=ticketOffset+2>=t.length;
 if(focus)t[i].focus()
}
function showChapters(){
 closeModal();stopAuto();preview=false;changeMode('chapters');ticketPage(0);
 anim($('.tickets'),[{opacity:.24,transform:'translateY(15px)'},{opacity:1,transform:'translateY(0)'}],240)
}
function requestStart(ch){
 if(valid(read('continue'))){
  const label=titleFor(ch);
  modal(label,'newGame','<p>開始後會更新自動進度，手動存檔會保留。</p><div class="actions">'+button('close','取消')+button(ch===0?'restart':ch===1?'confirmOne':'confirm-'+ch,esc(label),'primary')+'</div>')
 }else start(ch)
}
function clips(){
 const cards=LM.chapters[0].clips.map((x,i)=>button('sample-'+x.scene+'-'+x.index,(i===0?'<img src="'+art('ckai')+'">':'<img src="'+art('cchange')+'"><img src="'+art('cyutu')+'">')+'<div><small>'+esc(scenes[x.scene].place)+'</small><b>'+esc(x.title)+'</b></div><span>›</span>')).join('');
 const more=LM.chapters.slice(1).map((c,i)=>button(i?'viewCh-'+(i+1):'liveClips',esc(c.title)+'片段　›','watch1')).join('');
 modal('片段試看','clips','<p>直接看這段對話，試看完會回到這裡。你的遊戲進度會保留。</p><div class="clipChoices">'+cards+'</div>'+button('close','回到標題')+more)
}
function liveClips(i=1){
 const ch=LM.chapters[i];
 const list=ch.clips.length?ch.clips:[...ch.sid.values()].map(x=>({scene:x.idx,index:0,title:x.part}));
 modal(ch.title+'・片段試看','livePreview','<div class="epClips">'+list.map(x=>button('sample-'+x.scene+'-'+x.index,icon('play')+esc(x.title))).join('')+'</div>'+button('clips','返回片段選單'))
}
function closeSample(){
 const i=LM.chapters.indexOf(chapterOf(s()));home();if(i>0)liveClips(i);else clips()
}
function fromHelper(){
 const [ch,id,key]=(new URLSearchParams(location.search).get('preview')||'').split('.');
 const q=LM.chapters.find(c=>c.id===ch)?.sid.get(id);
 if(!q)return;
 const i=q.lines.findIndex(x=>x.key===key);
 if(key==='map'&&q.map||i>=0){
  modal('試看這一場','check','<p>'+esc(q.chapterTitle+'　'+q.part+'　'+(i<0?'探索地圖':'第 '+key+' 句'))+'<br>本次試看不會改動遊戲進度。</p>'+button('close','取消')+button(i<0?'walkTest-'+q.idx:'sample-'+q.idx+'-'+i,'開始試看','primary'))
 }
}
function chapterAction(a){
 const [type,idx]=a.split('-'), n=Number(idx);
 if(type==='begin')requestStart(n);
 if(type==='confirm')start(n);
 if(type==='nextTicket')ticketPage(ticketOffset+2,true);
 if(type==='prevTicket')ticketPage(ticketOffset-2,true);
 if(type==='viewCh')liveClips(n);
 if(type==='walkTest'){closeModal();stopAuto();preview=true;scene=n;enterMap(true)}
}
