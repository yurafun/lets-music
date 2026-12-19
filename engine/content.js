"use strict";
// file:// 用傳統 script 讀本機資料。不使用 fetch、伺服器或外部字型。
const LM=(()=>{
 const files={},chapters=[],scenes=[],cues=[],leadInfo={},cast={},poseData={},adjust={},paths={},sprites={},ids=new Map();
 const pics=new Set(), intro={};let active=null;
 const el=id=>document.getElementById(id);
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function problem(err){
  let t=el('loading'); t.hidden=false;t.classList.add('fault');
  t.textContent='讀取時發現問題\n\n'+(err.message||err)+'\n\n請重新整理頁面。如果仍有問題，請將這段訊息提供給作者。';
 }
 function load(path,data=false){
  return new Promise((done,fail)=>{
   const n=document.createElement('script'); n.src=path;n.charset='utf-8';n.async=false;
   if(data)active=path;
   n.onerror=()=>fail(Error('找不到或無法讀取 '+path+'。請檢查網路連線。'));
   n.onload=()=>{
    if(data&&!files[path])fail(Error(path+' 沒有讀到文字。請檢查首尾兩行，並移除內容中的反引號及美元符號加左大括號。'));
    else done();
    active=null;
   };
   document.head.appendChild(n)
  });
 }
 window.收錄=txt=>{if(active)files[active]=txt};
 function need(ok,r,why){if(!ok)throw Error(r.file+'　第 '+r.line+' 行\n'+r.raw+'\n\n'+why)}
 async function table(file) {
  await load(file,true);
  return files[file].split(/\r?\n/).map((raw,i)=>({file,line:i+1,raw:raw.trim(),a:raw.trim().split('|').map(x=>x.trim())})).filter(r=>r.raw&&!r.raw.startsWith('#'));
 }
 function fields(r,n,max=n){need(r.a.length>=n&&r.a.length<=max&&r.a.every(Boolean),r,'請檢查欄位數目和半形 |。需要 '+n+(n===max?'':' 至 '+max)+' 欄，不能留空。')}
 function num(r,i,min=-3000,max=3000){let v=Number(r.a[i]);need(Number.isFinite(v)&&v>=min&&v<=max,r,'第 '+(i+1)+' 欄請填 '+min+' 到 '+max+' 的半形數字。');return v}
 function name(r,n){need(/^[\p{L}0-9_-]+$/u.test(n)&&!(n in Object.prototype),r,'檔名請用中文、英文字母、數字、底線或短橫線，不含路徑與副檔名。');return n}
 function pic(r,n,dir){
  name(r,n);const p='圖片/'+dir+'/'+n+(dir==='介面'&&n==='nocturne'?'.png':'.webp');
  need(!paths[n]||paths[n]===p,r,'不同圖類請避免同名。');paths[n]=p;return n;
 }
 function actor(r,n){need(ids.has(n),r,'找不到「'+n+'」。請核對設定/角色.js，名字之間使用頓號。');return ids.get(n)}
 function list(r,txt,limit){
  const a=txt.split('、').map(n=>actor(r,n.trim()));need(a.length<=limit&&new Set(a).size===a.length,r,'角色請勿重複，這欄最多 '+limit+' 人。');return a.join('')
 }
 function tune(r){return [num(r,2,5,400)/100,num(r,3,-2000,2000),num(r,4,-1200,1200)]}
 function shot(r,s){need(pics.has(s),r,'找不到立繪 '+s+'。請核對設定/立繪.js。');return s}
 function safeFile(r,f){need(/^[\p{L}0-9_ ()-]+\.(ogg|wav|mp3|m4a)$/iu.test(f),r,'請確認音檔名及副檔名，例如 01.ogg。');return f}
 function sceneID(r,code){need(/^\d{2,4}$/.test(code),r,'場號請用 2 到 4 位數字，例如 @01。');return code}
 async function readConfig(){
  for(const r of await table('設定/立繪.js')){
   fields(r,9);const n=pic(r,r.a[1],'立繪');need(!pics.has(n),r,'此立繪檔重複登記。');
   pics.add(n);poseData[n]=[num(r,5,1,5000),num(r,6,0,1),num(r,7,0,3),num(r,8,-1,1)];adjust[n]=tune(r)
  }
  for(const r of await table('設定/角色.js')){
   fields(r,3,4);let [n,p,c,id]=r.a;
   if(!id)id=String.fromCharCode(0xe000+ids.size);
   need(id.length===1&&!cast[id]&&!ids.has(n)&&!n.includes('、'),r,'名字或代號重複，或格式有誤。');
   need(/^#[a-f0-9]{6}$/i.test(c),r,'姓名框請用六位色碼。');ids.set(n,id);cast[id]=[n,p==='-'?null:shot(r,p),c];
  }
  for(const r of await table('設定/地圖人物.js')){
   fields(r,5);let n=name(r,r.a[1]);need(!sprites[n],r,'地圖人物名稱重複。');sprites[n]=tune(r);
   for(const file of n==='p'?['p0','p1','p2','p3']:[n])pic(r,file,'地圖人物')
  }
  let rows=await table('設定/章節.js');
  if(!rows.length)throw Error('設定/章節.js 沒有章節。');
  pic(rows[0],'title','介面');pic(rows[0],'nocturne','介面');
  for(const r of rows){
   fields(r,6);let [id,title,subtitle,bg,hero,opening]=r.a;
   need(/^\d{2,3}$/.test(id)&&!chapters.some(c=>c.id===id),r,'章號請用 2 或 3 位數字，不能重複。');
   need(chapters.length!==0||id==='00',r,'第一行請保留 00 序章。');
   pic(r,bg,'背景');pic(r,opening,'背景');shot(r,hero);
   chapters.push({id,title,subtitle,bg,hero,opening,badge:id==='00'?'PROLOGUE':'EP.'+id,dir:'章節/'+id+'/',clips:[],costumes:{},sid:new Map()})
  }
 }
 async function chapter(ch){
  ch.start=scenes.length;
  let cur=null;
  for(const r of await table(ch.dir+'場景.js')){
   const [tag,b,c,d]=r.a;
   if(tag==='換裝'){fields(r,3);ch.costumes[actor(r,b)]=shot(r,c);continue}
   if(tag.startsWith('@')){
    fields(r,5);let id=sceneID(r,tag.slice(1));need(!ch.sid.has(id),r,'場號重複。');
    cur={uid:ch.id+'.'+id,id,chapter:ch.id,ep:+ch.id,part:b,place:c,bg:pic(r,d,'背景'),focus:num(r,4,0,100),lines:[],offset:{},costumes:ch.costumes,chapterTitle:ch.title,opening:ch.opening,row:r,idx:scenes.length};
    ch.sid.set(id,cur);scenes.push(cur);continue
   }
   need(cur,r,'請先放一行 @場號。');
   switch(tag){
    case '探索':
     fields(r,8);Object.assign(cur,{map:pic(r,b,'背景'),start:num(r,2,90,2070),y:num(r,3,150,720),target:num(r,4,90,2070),mark:num(r,5,90,625),goal:r.a[6],verb:r.a[7],npcs:[]});break;
    case '小人':
     fields(r,7);need(cur.map&&sprites[b]&&b!=='p',r,'小人要放在探索行下方，圖名請核對設定/地圖人物.js。');
     need(['1','-1'].includes(r.a[5]),r,'面向只能用 1 或 -1。');
     cur.npcs.push([b,num(r,2,0,2160),num(r,3,0,720),num(r,4,1,1000),+r.a[5],num(r,6,.01,1)]);break;
    case '調整':fields(r,5);cur.offset[actor(r,b)]=tune(r);break;
    case '前奏':fields(r,3);leadInfo[cur.idx]=[num(r,1,0,999),c];break;
    case '團名':fields(r,2);cur.band=b;break;
    case '門外':fields(r,2);cur.outside=actor(r,b);break;
    case '試看':fields(r,3);ch.clips.push({scene:cur.idx,key:b,title:c,row:r});break;
    default:need(false,r,'不認得這個場景設定。')
   }
  }
  if(!ch.sid.size)throw Error(ch.dir+'場景.js 沒有場景。');
  ch.end=scenes.length-1;
  for(const kind of ['劇本','配音時間表']){
   const story=kind==='劇本',seen=new Set();cur=null;
   for(const r of await table(ch.dir+kind+'.js')){
    let [a,b,c,f,t]=r.a;
    if(!story&&a==='開場'){
     fields(r,3);need(ch.id==='00',r,'開場音只在序章使用。');intro.src=ch.dir+'音檔/'+safeFile(r,b);intro.duration=num(r,2,.1,3000);continue
    }
    if(a.startsWith('@')){
     fields(r,story?1:2,story?1:3);cur=ch.sid.get(a.slice(1));need(cur&&!seen.has(cur),r,'場號重複或在場景.js 找不到。');seen.add(cur);
     if(!story){need(!c||c==='整集'&&b!=='無',r,'共用錄音的第三欄請填「整集」。');cur.shared=c==='整集';cur.track=b==='無'?null:ch.dir+'音檔/'+safeFile(r,b);cur.clock=[];cur.soundRow=r}
     continue
    }
    need(cur,r,'請先寫 @場號。');
    if(story){
     fields(r,5);need(/^\d{1,6}$/.test(a)&&!cur.lines.some(x=>x.key===a),r,'每句編號請填 1 到 6 位數字，同一場不可重複。');
     const who=list(r,b,2),pair=c==='-'?'':list(r,c,ch.id==='00'?2:5);
     need([...pair].every(x=>cast[x][1]),r,'沒有立繪的角色只可放在說話人欄。');
     need(who.length===1||t.split('／').length===2,r,'兩位同時說話，台詞之間請放一個全形 ／。');
     need(/^[a-z0-9_-]+$/i.test(f),r,'演出欄可填 - 或英文字。');
     cur.lines.push({who,pair,fx:f,text:t,key:a,row:r})
    }else{
     fields(r,2);need(cur.track,r,'無配音的場次不需要填秒數。');
     let j=cur.clock.length, want=j===cur.lines.length?'結束':cur.lines[j]?.key;
     need(a===want,r,'對不上劇本，這行應為「'+(want||'已結束，請刪除此行')+'」。');
     let time=num(r,1,0,86400);need(j?time>cur.clock[j-1]:(cur.shared||time===0),r,'秒數須遞增。單場檔從 0 秒起算，整集可用絕對秒數。');cur.clock.push(time)
    }
   }
   for(const q of ch.sid.values())need(seen.has(q)&&q.lines.length,q.row,kind+'.js 少了 @'+q.id+' 或本場沒有台詞。')
  }
  for(const q of ch.sid.values()){
   if(q.shared){const prev=scenes.slice(0,q.idx).filter(o=>o.track===q.track&&o.shared).at(-1);need(!prev||q.clock[0]>=prev.clock.at(-1),q.soundRow,'同一整集錄音的場次時間重疊，請確認上一場的結束秒數。')}
   if(!q.track){q.clock=[0];for(const x of q.lines)q.clock.push(q.clock.at(-1)+Math.max(2.2,x.text.length*.105+1.1))}
   need(q.clock.length===q.lines.length+1,q.soundRow,'第 '+q.id+' 場請逐句填入秒數，最後補上「結束|秒數」。');
   need(!leadInfo[q.idx]||(q.track&&q.clock[1]-q.clock[0]>leadInfo[q.idx][0]),q.row,'有前奏的場景需要配音，且前奏須短於第一句。');
   cues.push(q.clock)
  }
  for(const x of ch.clips){x.index=scenes[x.scene].lines.findIndex(l=>l.key===x.key);need(x.index>=0,x.row,'試看指向不存在的台詞編號。')}
 }
 async function init(){
  try{
   await readConfig();for(const c of chapters)await chapter(c);
   
   for(const file of ['music','voice','actors','chapters','game'])await load('engine/'+file+'.js')
  }catch(e){problem(e)}
 }
 return {files,paths,cast,poseData,adjust,sprites,chapters,scenes,cues,leadInfo,intro,esc,problem,init};
})();
LM.init();

