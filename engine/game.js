'use strict';
const $=sel=>document.querySelector(sel), $$=sel=>Array.from(document.querySelectorAll(sel));
const {cast,scenes,cues,poseData,leadInfo,esc}=LM;
const art=name=>LM.paths[name];
const icon=name=>'<svg class="ico" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const modalOpen=()=>!$('#modal').hidden;
const key='lmm.maint.v21.', mem={};
function read(k){try{return JSON.parse(localStorage.getItem(key+k))??mem[k]}catch{return mem[k]}}
function write(k,v){mem[k]=v;try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{return false}}
const pref=Object.assign({pixel:false,mute:false,bgm:36,sfx:56,voice:85,speed:32},read('pref')||{});
const images={},tiny={},canvas=$('#world'),pen=canvas.getContext('2d');
let mode='cover',scene=0,index=0,px=0,dir=1,camera=0,aim=null,near=false,engage=false,walkTime=0,stepDelay=0;
let preview=false,lead=0,poseStep=0,auto=false,skip=false,letters=[],shown=0,reading=0,lastTime=0,moveTime=0,faceMap={},freeze=false,ready=false,boxPage='',toastTimer,turnTime=0;
const keys=new Set(),s=()=>scenes[scene],line=()=>s().lines[index];
const roster=['p0','p1','p2','p3',...new Set(scenes.flatMap(q=>q.npcs?.map(p=>p[0])||[]))];
const assets=Object.keys(LM.paths);
function fit(){document.documentElement.style.setProperty('--zoom',Math.min(innerWidth/1280,innerHeight/720))}
fit();addEventListener('resize',fit);
function notify(str){
 let n=$('#toast'); n.textContent=str;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,1900)
}
function anim(n,frames,ms,extra={}){
 if(!n||reduced)return;
 return n.animate(frames,{duration:ms,easing:'ease-out',...extra})
}
function setting(){
 write('pref',pref);score.mix();$('[data-do=audio]').innerHTML=icon(pref.mute?'mute':'sound')
}
async function boot(){
 $$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
 $$('[data-art]').forEach(el=>el.src=art(el.dataset.art));
 try{
 await Promise.all(assets.map(async n=>{
  let pic=images[n]=new Image();pic.src=art(n);
  await new Promise((ok,bad)=>{if(pic.complete&&pic.naturalWidth)return ok();pic.onload=ok;pic.onerror=()=>bad(n)});
  if(roster.includes(n)){
   let a=tiny[n]=document.createElement('canvas');a.width=Math.round(pic.width/pic.height*64);a.height=64;
   let g=a.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(pic,0,0,a.width,64);
  }
 }));
 }catch(e){LM.problem(Error('無法開啟圖片 '+(art(e)||e)));return}
 makeTickets();setting();home();ready=true;$('#loading').hidden=true;fromHelper();requestAnimationFrame(loop)
}
function stamp(){return {uid:s().uid,row:line().key,scene,index,px,dir,mode,routeFrom,origin:scenes[routeFrom].chapter,time:Date.now()}}
function save(manual=false){
 if(preview||!['map','dialog'].includes(mode))return;
 let ok=write(manual?'manual':'continue',stamp());
 if(manual){score.sound('save');notify(ok?'已儲存進度':'瀏覽器儲存受限，進度只留在本次遊戲')}
}
function valid(v){
 if(!v||!['map','dialog'].includes(v.mode))return false;
 const q=scenes.find(x=>x.uid===v.uid);
 if(!q||(v.mode==='map'&&!q.map))return false;
 v.scene=q.idx;v.index=v.mode==='map'?0:q.lines.findIndex(x=>x.key===v.row);
 v.routeFrom=LM.chapters.find(x=>x.id===v.origin)?.start||0;
 return v.index>=0
}
function restore(v){
 if(!valid(v))return;
 closeModal();stopAuto();scene=v.scene;index=v.index;px=v.px;dir=v.dir;routeFrom=v.routeFrom||0;
 preview=false;
 if(v.mode==='map')enterMap(false);else speak(true)
}
function changeMode(m){
 dub.stop();mode=m;$('#game').classList.toggle('episodeMap',m==='map'&&!!s().ep);keys.clear();aim=null;engage=false;
 $$('.screen').forEach(n=>n.hidden=n.id!==m);
 $('#topMenu').hidden=m==='cover';$('#game').focus({preventScroll:true});
 $('#place').hidden=!(m==='map'||m==='dialog');
 $('#place').innerHTML=icon('pin')+esc(s().place);
 $('#leave').hidden=!preview;
 $('#game').classList.toggle('preview',preview);
 score.select(m==='map'?scene:m==='finish'?9:-1);
 score.sync()
}
function home(){
 preview=false;
 closeModal();stopAuto();$('#actors').innerHTML='';faceMap={};
 changeMode('cover');$('#resume').disabled=!valid(read('continue'))
}
function stopAuto(){auto=false;skip=false;updateButtons()}
function updateButtons(){
 for(const [k,v] of [['auto',auto],['skip',skip]]){
  let el=$('[data-do='+k+']');el.classList.toggle('on',v);el.setAttribute('aria-pressed',String(v))
 }
}
let curtainEnd;
function interlude(callback,opening=false){
 freeze=true;keys.clear();let c=$('#curtain');c.hidden=false;c.querySelector('small').textContent=s().ep?'LET’S MUSIC　／　EP.'+s().chapter:'LET’S MUSIC　／　序';c.querySelector('strong').textContent=s().place;
 c.style.background=opening?'linear-gradient(#24193033,#20182eb8),url("'+art(s().opening)+'") center / cover':'#272539';
 c.style.textShadow='0px 3px 6px #160e29';anim(c,[{opacity:0},{opacity:1}],185);
 let once=false,tid;
 curtainEnd=()=>{
  if(once)return;once=true;clearTimeout(tid);curtainEnd=null;
  callback();freeze=false;c.hidden=true;
  anim($('#'+mode),[{opacity:.2},{opacity:1}],240);
 };
 tid=setTimeout(curtainEnd,opening?1550:710)
}
function start(ch=0){
 closeModal();stopAuto();preview=false;scene=routeFrom=LM.chapters[ch].start;index=0;dub.decode(scene);if(!ch)dub.decode('intro');score.sound('opening');interlude(()=>s().map?enterMap(true):speak(true),true)
}
function nextScene(){
 dub.stop();if(preview){closeSample();return}
 let prev=s();if(scene===scenes.length-1){finish();return}
 scene++;index=0;
 const go=()=>{if(s().map){stopAuto();enterMap(true)}else speak(true)};
 if(prev.chapter!==s().chapter){if(!prev.ep)write('prologue',true);interlude(go,true)}else if(prev.place!==s().place&&s().bg!=='car')interlude(go);else go()
}
function finish(){
 stopAuto();changeMode('finish');score.sound('opening');write('complete',true);write('completedFrom',routeFrom)
}
function enterMap(reset){
 if(reset){px=s().start;dir=s().target<px?-1:1;index=0}
 changeMode('map');dub.decode(scene);if(!scene&&reset&&LM.intro.src)dub.play('intro',0);camera=clamp(px-640,0,880);walkTime=moveTime=0;stepDelay=0;near=false;
 $('#actors').replaceChildren();faceMap={};$('#mark').style.top=s().mark+'px';
 paintMap(0,performance.now());save()
}
function sprite(name,x,ground,h,d=1,cut=1,up=0){
 let im=pref.pixel?tiny[name]:images[name], w=h*im.width/im.height;
 if(cut===1){
  pen.fillStyle='#361e3444';pen.beginPath();pen.ellipse(x,ground-3,h*.233,h*.047,0,0,Math.PI*2);pen.fill()
 }
 pen.save();pen.translate(Math.round(x),Math.round(ground));pen.scale(d,1);
 if(cut<1){pen.beginPath();pen.rect(-w,-h,w*2,h);pen.clip()}
 pen.imageSmoothingEnabled=!pref.pixel;pen.drawImage(im,-w/2,-h*cut-up,w,h);pen.restore()
}
function goToTarget(){
 if(mode!=='map'||freeze)return;
 if(near){interact();return}
 aim=s().target+Math.sign(px-s().target)*120;engage=true
}
function interact(){
 if(!near)return;
 keys.clear();aim=null;index=0;stopAuto();speak(true)
}
function paintMap(dt,now){
 let q=s(),dist=q.target-px,arrow=keys.has('ArrowRight')||keys.has('KeyD')?1:0;
 if(keys.has('ArrowLeft')||keys.has('KeyA'))arrow--;
 let move=arrow;
 if(aim!==null)move=Math.sign(aim-px);
 let before=px;
 if(move){
  dir=move;
  const dx=(keys.has('ShiftLeft')||keys.has('ShiftRight')?535:362)*dt;
  px=clamp(px+move*(aim===null?dx:Math.min(Math.abs(aim-px),dx)),90,2070)
 }
 let walking=px!==before;
 if(walking){
  walkTime+=Math.abs(px-before); stepDelay-=Math.abs(px-before);
  if(stepDelay<=0){score.sound('move');stepDelay=93}
 }else walkTime=0;
 dist=q.target-px;
 camera+=(clamp(px-640,0,880)-camera)*Math.min(1,dt*9);
 if(Math.abs(camera-Math.round(camera))<.025)camera=Math.round(camera);
 moveTime+=dt;
 pen.imageSmoothingEnabled=true;if(q.map==='stage')paintLiveMap(q,now);else pen.drawImage(images[q.map],-Math.round(camera),0,2160,720);
 for(let j=0;j<q.npcs.length;j++){
  let [n,x,y,h,d,cut]=q.npcs[j],up=reduced?0:(1+Math.sin(now*.0029+j*2.11))*1.5;
  if(!q.ep&&n==='czhu'&&moveTime<.9){x+=365*(1-moveTime/.9)**2;up+=Math.abs(Math.sin(moveTime*16))*8}
  const [scale,dx,dy]=LM.sprites[n];x+=dx;y+=dy;h*=scale;if(x-camera<-h||x-camera>1280+h)continue;
  sprite(n,x-camera,y,h,d,cut,up)
 }
 let x=px-camera,y=q.y,bob=reduced?0:walking?Math.abs(Math.sin(walkTime*Math.PI/94))*6:1.3+1.3*Math.sin(now*.003);
 let frame=walking?[1,2,3,2][Math.floor(walkTime/47)%4]:0;
 const [scale,dx,dy]=LM.sprites.p;x+=dx;y+=dy;sprite('p'+frame,x,y,264*scale,dir,1,bob);
 pen.save();pen.translate(x,y-264*scale-17-Math.sin(now*.004)*3);pen.beginPath();pen.moveTo(-12,-12);pen.lineTo(0,1);pen.lineTo(12,-12);pen.closePath();pen.lineWidth=6;pen.strokeStyle='#262338';pen.stroke();pen.fillStyle='#ffce51';pen.fill();pen.restore();
 for(let j=0;j<18;j++){
  let ax=((j*441-(reduced?0:now*(.005+j%4*.001))-camera*1.28)%1330+1330)%1330,ay=(j*67+Math.sin(now*.001+j)*8)%520;
  pen.fillStyle='rgba(255,250,216,'+(.38+.19*Math.sin(j+now*.0015))+')';pen.beginPath();pen.arc(ax,ay,1+j%3,0,7);pen.fill()
 }
 let at=Math.abs(dist)<=180;
 if(at&&!near)score.sound('reach');
 near=at;
 const mark=$('#mark'),goal=$('#goal'),xx=q.target-camera;
 mark.hidden=xx<-5||xx>1285||(scene===0&&xx<375);mark.style.left=clamp(xx,115,1165)+'px';
 let id=near?'at':dist>0?'r':'l';
 if(goal.dataset.state!==scene+id){
  mark.classList.toggle('near',near);goal.classList.toggle('near',near);
  goal.innerHTML='<strong>'+(near?'✓':dist>0?'→':'←')+'</strong>'+esc(q.goal);
  mark.innerHTML=near?'<kbd>空白鍵</kbd> '+esc(q.verb):'！ '+esc(q.verb);goal.dataset.state=scene+id
 }
 if(aim!==null&&Math.abs(aim-px)<.2){aim=null;if(engage&&near)interact();engage=false}
}
canvas.addEventListener('pointerdown',e=>{
 if(freeze||modalOpen()||mode!=='map')return;
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*1280/r.width+camera;
 if(Math.abs(x-s().target)<126){goToTarget();return}
 engage=false;aim=clamp(x,90,2070)
});
function loop(now){
 const dt=Math.min(.16,(now-(lastTime||now))/1000);lastTime=now;
 if(!freeze&&!modalOpen()&&!document.hidden){
  if(mode==='map')paintMap(dt,now);
  if(mode==='dialog'){
   if(!skip&&!dub.missing){
    let sec=dub.elapsed;
    if(lead&&(sec>=lead||pref.mute||pref.voice===0))revealLead(sec<lead);
    if(lead){requestAnimationFrame(loop);return}
    if(s().uid==='00.01'&&line().fx==='plea1'){
     let step=sec>=1.43?2:sec>=.87?1:0;
     if(poseStep!==step){poseStep=step;showActors({...line(),fx:'plea'+(step+1)})}
    }
    let f=clamp(sec/Math.max(.001,dub.length),0,1);
    $('#progress i').style.transform='scaleX('+f+')';
    $('#again').classList.toggle('playing',dub.active&&!dub.done&&!pref.mute&&pref.voice>0);
   }else if(lead)revealLead(false);
   reading+=dt*1000;
   if(shown<letters.length){
    const pre=index===0?(leadInfo[scene]?.[0]||0):0;
    const interval=Math.min(pref.speed,Math.max(6,(dub.length-pre)*800/letters.length));
    const count=!interval||skip?letters.length:Math.min(letters.length,Math.floor(reading/interval));
    if(count!==shown){shown=count;renderWords()}
   }else{
    turnTime+=dt*1000;
    if((skip&&turnTime>180)||(auto&&(dub.missing?turnTime>Math.max(1400,letters.length*93+600):dub.done)))advance(false)
   }
  }
 }
 requestAnimationFrame(loop)
}


function revealLead(jump){
 if(!lead)return;
 if(jump)dub.play(scene,index,false,lead);
 lead=0;$('#lead').hidden=true;$('#dialog').classList.remove('intro');reading=turnTime=0
}
function speak(fresh=false,forward=false){
 if(fresh){
  changeMode('dialog');$('#actors').replaceChildren();faceMap={};
  $('#back').src=art(s().bg);$('#back').style.objectPosition=(s().focus??50)+'% 50%';
  anim($('#box'),[{translate:'0 32px',opacity:.5},{translate:'0 0',opacity:1}],220)
 }
 const r=line();poseStep=0;showActors(r);
 $('#progress i').style.transform='scaleX(0)';
 $('#again').classList.remove('playing');
 lead=(!skip&&!pref.mute&&pref.voice&&index===0&&leadInfo[scene])?leadInfo[scene][0]:0;
 $('#dialog').classList.toggle('intro',!!lead);$('#lead').hidden=!lead;
 if(lead)$('#lead span').textContent=leadInfo[scene][1];
 $('#speaker').innerHTML=Array.from(r.who,k=>'<span style="--accent:'+cast[k][2]+'">'+icon('note')+(esc(cast[k][0])+(s().outside===k?'（門外）':''))+'</span>').join('');
 $('#box').style.setProperty('--accent',cast[r.who[0]][2]);
 $('#box').classList.toggle('both',r.who.length===2);
 if(r.who.length===2)$('#box').style.setProperty('--other',cast[r.who[1]][2]);
 const txt=r.who.length===2?r.text.replace('／','\n'):r.text;
 $('#sentence').className=txt.length>60?'small':txt.length<15&&['cash','shock','impact','plea3','pop'].includes(r.fx)?'shout':'';
 letters=Array.from(txt);shown=skip||!pref.speed?letters.length:0;turnTime=reading=0;renderWords();
 if(skip)dub.stop();else dub.play(scene,index,forward);
 if(index===Math.max(0,s().lines.length-2)&&scene<scenes.length-1&&!preview&&!skip)dub.decode(scene+1);
 save()
}
function renderWords(){
 let target=$('#sentence'),r=line();
 if(r.who.length===2){
  const spans=r.text.split('／').map(t=>{let n=document.createElement('span');n.textContent=Array.from(t).slice(0,Math.ceil(shown/letters.length*Array.from(t).length)).join('');return n});
  target.replaceChildren(...spans)
 }else{
  const rest=document.createElement('span');rest.style.visibility='hidden';rest.setAttribute('aria-hidden','true');
  rest.textContent=letters.slice(shown).join('');target.replaceChildren(letters.slice(0,shown).join(''),rest)
 }
 $('#turn').hidden=shown<letters.length
}
function advance(manual=true){
 if(mode!=='dialog'||freeze||modalOpen())return;
 if(manual){
  if(skip){stopAuto();speak();return}
  stopAuto();dub.changeAuto();
  if(lead){revealLead(true);return}
 }
 if(shown<letters.length){shown=letters.length;renderWords();return}
 if(index+1<s().lines.length){index++;speak(false,!manual&&auto)}else nextScene()
}
function closeModal(){
 $('#modal').hidden=true;boxPage='';keys.clear();score.sync();$('#game').focus({preventScroll:true})
}
function modal(title,kind,body){
 keys.clear();aim=null;engage=false;if(skip){stopAuto();if(mode==='dialog')speak()}boxPage=kind;
 $('#modal').hidden=false;$('#modal h3').textContent=title;
 $('#content').innerHTML=body;$('#content').scrollTop=0;score.sync()
}
function back(){
 if(['help','slots','reset','confirm'].includes(boxPage))menu();else closeModal()
}
const button=(what,label,cls='')=>'<button class="'+cls+'" data-do="'+what+'">'+label+'</button>';
function menu(){
 const playing=!preview&&(mode==='map'||mode==='dialog'),logable=!preview&&(playing||mode==='finish'||(mode==='cover'&&read('complete')));
 modal('遊戲選單','menu',
 '<div class="actions">'+(playing?button('save',icon('save')+'存檔'):'')+
 button('slots','讀檔')+(logable?button('log','對話回顧'):'')+button('help','操作說明')+'</div>'+
 '<div class="row">地圖人物<div>'+button('chibi','二頭身 Q 版',pref.pixel?'':'sel')+button('pixel','像素顯示',pref.pixel?'sel':'')+'</div></div>'+
 '<div class="row">對話速度<div>'+[[54,'慢'],[32,'一般'],[14,'快'],[0,'整句']].map(([n,l])=>button('speed'+n,l,pref.speed===n?'sel':'')).join('')+'</div></div>'+
 [['voice','劇情原聲'],['bgm','探索配樂'],['sfx','遊戲音效']].map(([k,label])=>'<label class="row">'+label+'<div><input type="range" min="0" max="100" data-val="'+k+'" value="'+pref[k]+'"><output>'+pref[k]+'</output></div></label>').join('')+
 '<div class="actions">'+button('audio',icon(pref.mute?'mute':'sound')+(pref.mute?'開啟聲音':'全部靜音'))+(mode!=='cover'?button('home','回到標題'):'')+button('close',playing?'繼續遊戲':preview?'繼續播放':'關閉','primary')+'</div>')
}
function help(){
 modal('操作說明','help','<p><b>地圖探索</b><br>按住 ←、→ 或 A、D 走動，按住 Shift 加快。靠近黃色提示後按空白鍵、Enter 或 E 互動。滑鼠點地面可移動，點左上角目標可直接走向目的地並互動。</p><p><b>劇情對話</b><br>點畫面、按空白鍵或 Enter，第一次顯示整句，再按一次換句。點「自動」跟著原聲換句。按 R 或點「重聽」可再聽一次。點「快轉」會略過原聲，再點一下便恢復播放。轉場時點一下可跳至台詞。進入探索地圖會自動暫停快轉。</p><p><b>進度與聲音</b><br>Esc 開啟選單。自動進度和一格手動存檔保留在這台電腦的瀏覽器。請固定檔案位置與瀏覽器，無痕模式或清除瀏覽資料會使紀錄失效。配音和背景聲使用同一條原聲，可在選單一起調整音量。片段試看不會更動遊戲進度。</p>'+button('menu','返回選單'))
}
function logs(){
 const end=mode==='finish'||mode==='cover', current=end?scenes.length-1:scene;
 let parts='',last='';const from=mode==='cover'?(read('completedFrom')||0):routeFrom;
 scenes.slice(0,current+1).forEach((v,k)=>{
  if(k<from)return;const rows=v.lines.slice(0,k===current&&!end?(mode==='map'?0:index+1):v.lines.length);
  if(rows.length&&last!==(v.part||v.place)){parts+='<h4>'+(v.ep?'EP.'+v.chapter+'　'+esc(v.part):esc(v.place))+'</h4>';last=v.part||v.place}
  for(const r of rows)for(const [j,c] of [...r.who].entries()){
   parts+='<div class="entry"><b style="color:'+cast[c][2]+'">'+esc(cast[c][0])+(v.outside===c?'（門外）':'')+'</b><span>'+esc(r.who.length===2?r.text.split('／')[j]:r.text)+'</span></div>'
  }
 });
 modal('對話回顧','log',parts||'<p>還沒有讀過的對話。先走到黃色標記旁互動吧！</p>');
 $('#content').scrollTop=$('#content').scrollHeight
}
function saveLabel(x){
 return valid(x)?(esc(scenes[x.scene].chapterTitle+' · '+(scenes[x.scene].ep?scenes[x.scene].part:scenes[x.scene].place)))+' · '+(x.mode==='map'?'探索':'第 '+(x.index+1)+' 句')+'　'+new Date(x.time).toLocaleString('zh-TW',{hour12:false}):'尚無存檔'
}
function slots(){
 const rows=[['continue','自動進度'],['manual','手動存檔']].map(([key,label])=>{
  const d=read(key);return '<div class="row"><section>'+label+'<p>'+saveLabel(d)+'</p></section>'+(valid(d)?button('load'+key,'讀取'):'')+'</div>'
 });
 modal('讀取進度','slots',rows.join('')+'<p>讀取手動存檔會更新自動進度。</p>'+button('menu','返回選單'))
}

function clip(k,i=0){
 closeModal();preview=true;scene=k;index=i;stopAuto();auto=true;updateButtons();speak(true);
 if(lead)revealLead(true)
}
$('#content').addEventListener('input',e=>{
 if(!e.target.dataset.val)return;
 pref[e.target.dataset.val]=+e.target.value;e.target.nextElementSibling.textContent=e.target.value;setting()
});
async function activate(a){
 if(!ready||freeze)return;
 score.start();if(a!=='audio'&&a!=='go'&&a!=='again')score.sound('tick');
 switch(a){
  case 'start':showChapters();break;
  case 'playZero':requestStart(0);break;
  case 'playOne':requestStart(1);break;
  case 'confirmOne':start(1);break;
  case 'restart':start(0);break;
  case 'liveClips':liveClips();break;
case 'resume':restore(read('continue'));break;
  case 'audio':pref.mute=!pref.mute;setting();if(boxPage==='menu')menu();break;
  case 'expand':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('請按 F11 切換全螢幕')}break;
  case 'save':if(valid(read('manual'))){modal('覆蓋手動存檔','confirm','<p>'+saveLabel(read('manual'))+'</p><div class="actions">'+button('close','取消')+button('saveYes','覆蓋','primary')+'</div>')}else{save(true);closeModal()}break;
  case 'saveYes':save(true);closeModal();break;
  case 'auto':{
    let wasSkip=skip;auto=!auto;skip=false;turnTime=0;updateButtons();if(wasSkip)speak();else dub.changeAuto();break}
  case 'again':if(mode==='dialog'){skip=false;updateButtons();speak();if(lead)revealLead(true)}break;
  case 'clips':clips();break;
  case 'clip1':case 'clip6':clip(Number(a.slice(-1)));break;
  case 'exitClip':closeSample();break;
  case 'skip':skip=!skip;auto=false;turnTime=0;updateButtons();if(skip){dub.stop();revealLead(false)}else speak();break;
  case 'go':goToTarget();break;
  case 'log':logs();break;
  case 'home':if(mode==='map'||mode==='dialog')save();home();break;
  case 'menu':menu();break;
  case 'slots':slots();break;
  case 'help':help();break;
  case 'pixel':case 'chibi':pref.pixel=a==='pixel';setting();menu();break;
  case 'close':closeModal();break;
  default:
    chapterAction(a);
    if(a.startsWith('sample-')){const [,k,i]=a.split('-');clip(+k,+i)}
    if(a.startsWith('speed')){pref.speed=Number(a.slice(5));setting();menu()}
    if(a.startsWith('load'))restore(read(a.slice(4)));
 }
}
document.addEventListener('click',e=>{
 if(!ready)return;
 if(freeze){curtainEnd?.();return}
 const n=e.target.closest('[data-do]');
 if(n){activate(n.dataset.do);return}
 if(e.target===$('#modal')){back();return}
 if(!modalOpen()&&e.target.closest('#dialog'))advance()
});
document.addEventListener('keydown',e=>{
 if(!ready||e.altKey||e.metaKey||e.ctrlKey)return;
 let k=e.code,ok=['Space','Enter','KeyE','NumpadEnter'].includes(k);
 if(!freeze&&mode==='chapters'&&!modalOpen()){
  if(k==='Escape'){e.preventDefault();home();return}
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){
   e.preventDefault();
   const n=$$('.ticket').indexOf(document.activeElement);
   const left=k==='ArrowLeft'||k==='KeyA';
   ticketPage(clamp(n<0?ticketOffset+(left?0:1):n+(left?-1:1),0,LM.chapters.length-1),true);return
  }
  
if(ok){e.preventDefault();if(!e.repeat)activate(e.target.closest('button')?.dataset.do||$$('.ticket')[ticketOffset].dataset.do);return}
 }
 if(k==='Escape'){e.preventDefault();if(!freeze&&!e.repeat)modalOpen()?back():menu();return}
 if(modalOpen())return;
 if(k==='KeyR'&&mode==='dialog'&&!e.repeat){activate('again');return}
 if(e.target.closest('button')&&e.target.matches(':focus-visible')&&ok&&k!=='KeyE'&&mode==='cover')return;
 if(ok||['ArrowLeft','ArrowRight','KeyA','KeyD','ShiftLeft','ShiftRight'].includes(k))e.preventDefault();else return;
 if(e.repeat)return;
 if(freeze){if(ok)curtainEnd?.();else if(curtainEnd&&s().map&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k)){curtainEnd();keys.add(k)}return}
 score.start();
 if(ok){
  if(mode==='cover')activate('start');
  else if(mode==='map'){if(near)interact();else notify(s().goal+'，也可以點左上角目標')}
  else if(mode==='dialog')advance();else if(mode==='finish')home();
 }else if(mode==='map'){keys.add(k);aim=null;engage=false}
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>keys.clear());
window.addEventListener('pagehide',()=>{if(!freeze)save()});
document.addEventListener('visibilitychange',()=>{keys.clear();score.sync()});
boot().catch(LM.problem);
