'use strict';
// 先調整整套立繪，再套用當場的個別微調。座標以頭部為基準。
function placement(id,name){
 const [scale,x,y]=LM.adjust[name], [zoom,dx,dy]=s().offset[id]||[1,0,0];
 return [scale*zoom,x+dx,y+dy]
}
function showActors(row){
 if(s().ep){actorEP(row);return}
 $('#dialog').classList.remove('episode','liveSong','onStage');
 delete $('#dialog').dataset.cue;delete $('#dialog').dataset.act;
 $('#stageCard').replaceChildren();
 let {who,pair,fx}=row;const next={};
 for(let [j,id] of [...pair].entries()){
  let name=s().costumes[id]||cast[id][1],active=pair==='CU'||who.includes(id),solo=pair.length===1;
  if(id==='S')name=({shy:'shy',plea1:'shy',plea2:'cry',plea3:'beg'})[fx]||name;
  const old=faceMap[id],stay=old?.dataset.n===name;
  const node=stay?old:document.createElement('div');
  node.className='person'+(!active?' dim':'');
  const [factor,dx,dy]=placement(id,name);node.style.left=dx+(solo?640:pair==='CU'?(j?881:412):j?930:344)+'px';node.style.zIndex=active?2:1;
  node.dataset.n=name;next[id]=node;
  let [w,center,head,f]=poseData[name],mirror=!solo&&(!j&&f===-1||j&&f===1);
  w*=factor;
  if(!stay){
   let holder=document.createElement('div');holder.className='pose';let im=new Image();im.alt=cast[id][0];im.src=art(name);holder.append(im);node.append(holder);
   if(pair==='CU'){
    let tag=document.createElement('strong');tag.className='moonTag '+(j?'right':'left');tag.textContent=cast[id][0];node.append(tag);
   }
   $('#actors').append(node);
   anim(holder,[{opacity:0,translate:(j?32:-32)+'px 5px'},{opacity:1,translate:'0px 0px'}],205)
  }
  let p=node.firstChild;
  p.style.cssText='width:'+w+'px;left:'+(-w*(mirror?1-center:center))+'px;top:'+(dy+(id==='Z'?51:62)-head*w)+'px;transform:scaleX('+(mirror?-1:1)+')';
  node.getAnimations().forEach(a=>a.cancel());
  if(active){
   const jerk=['shock','impact','angry','plea3'].includes(fx);
   if(jerk)anim(node,[{translate:'0 0'},{translate:'-11px -16px'},{translate:'10px -7px'},{translate:'-6px -3px'},{translate:'0 0'}],345);
   else if(fx==='push')anim(node,[{translate:'0px 0px'},{translate:'-25px 5px',offset:.38},{translate:'-360px 20px',opacity:0}],980,{fill:'forwards'});
   else if(pair==='CU')anim(node,[{translate:(j?18:-18)+'px 5px',opacity:.5},{translate:'0 0',opacity:1}],440);
   else if(fx==='ignore')anim(node,[{translate:'0 0'},{translate:'60px 0',opacity:.6}],600,{fill:'forwards'});
   else if(['sigh','drop','plea1','plea2'].includes(fx))anim(node,[{translate:'0 0'},{translate:'0 18px'},{translate:'0 9px'}],630);
   else if(fx==='sing')anim(node,[{translate:'0 0',rotate:'0deg'},{translate:'0 -16px',rotate:'-2deg'},{translate:'0 0',rotate:'0deg'}],550,{iterations:4});
   else if(!['-','cash'].includes(fx))anim(node,[{translate:'0 8px'},{translate:'0 -11px'},{translate:'0 0'}],370)
  }
 }
 Object.values(faceMap).forEach(n=>{if(!Object.values(next).includes(n))n.remove()});faceMap=next;
 let m=$('#mood');m.getAnimations().forEach(a=>a.cancel());
 const emot={angry:'💢',shock:'⁉',drop:'⋯',impact:'!!',star:'✦',sing:'♫',sweat:'💧',heart:'♥',blush:'！',ignore:'⋯',cash:'＄',plea3:'!!',sigh:'⋯'};
 m.textContent=emot[fx]||'';
 const side=pair.length===1?0:who.length>1?2:pair.indexOf(who);
 m.style.left=(pair.length===1?808:side===2?595:side===1?1084:110)+'px';
 m.style.color=(fx==='heart'||fx==='blush')?'#ff7695':'#ffce54';
 if(m.textContent)anim(m,[{scale:0,opacity:.2},{scale:1.25,opacity:1},{scale:1}],270);
 if(['impact','plea3','reveal','star','sing'].includes(fx))anim($('#rays'),[{opacity:0},{opacity:.8,offset:.16},{opacity:0}],fx==='sing'?2200:920)
}
function actorEP(row){
 const {who,pair,fx}=row;
 const group=pair.length, solo=group===1;
 const pin=['logo','choice','result','drum','round','prize'].includes(fx);
 const centers=pair==='SH'?[344,1016]:pair==='SF'?[355,971]:solo?[pin?318:640]:group===2?(fx==='logo'?[213,1060]:[327,953]):group===3?[229,640,1050]:group===4?[168,485,797,1113]:[152,391,633,879,1123];
 const next={}, all=(![...who].some(id=>pair.includes(id))||fx==='band'||who==='M');
 
 $('#dialog').classList.add('episode');
 $('#dialog').classList.toggle('onStage',s().bg==='stage');
 $('#dialog').classList.toggle('liveSong',who==='M');
 $('#dialog').dataset.cue=fx;
 $('#dialog').dataset.act=s().uid;
 for(const [j,id] of [...pair].entries()){
  const name=s().costumes[id]||cast[id][1], active=all||who.includes(id),old=faceMap[id],node=old||document.createElement('div');
  node.className='person'+(!active?' dim':'');
  const [factor,dx,dy]=placement(id,name);node.style.left=(centers[j]+dx)+'px';node.style.zIndex=active?(group===5?(j===2?5:j%2?4:3):j===1?4:3):1;
  node.dataset.n=name;next[id]=node;
  if(!old){
   const holder=document.createElement('div'),im=new Image();holder.className='pose';
   im.alt=cast[id][0];im.src=art(name);if(name==='host')im.className='hostMask';
   holder.append(im);node.append(holder);$('#actors').append(node);
   anim(holder,[{opacity:0,translate:(centers[j]<640?-26:26)+'px 3px'},{opacity:1,translate:'0 0'}],170)
  }
  const [width,center,head,f]=poseData[name],mirror=(centers[j]<630&&f===-1||centers[j]>650&&f===1);
  const w=Math.round(width*factor*(group===5?.66:group===4?.73:group===3?.85:fx==='logo'&&!solo?.83:1)),y=group===5?(j%2?123:79):(group===3?(j===1?63:85):62);
  const el=node.firstChild;
  el.style.cssText='width:'+w+'px;left:'+Math.round(-w*(mirror?1-center:center))+'px;top:'+Math.round(y+dy-head*w)+'px;transform:scaleX('+(mirror?-1:1)+')';
  node.getAnimations().forEach(a=>a.cancel());
  if(active&&(!auto||!skip)){
   if(['angry','shock','censor','impact'].includes(fx))anim(node,[{translate:'0 0'},{translate:'-10px -14px'},{translate:'10px -6px'},{translate:'-5px 3px'},{translate:'0 0'}],320);
   else if(['pop','star','heart','door','reveal'].includes(fx))anim(node,[{translate:'0 0'},{translate:'0 -14px'},{translate:'0 0'}],290);
   else if(fx==='sweat'||fx==='drop')anim(node,[{translate:'0 0'},{translate:'0 15px'},{translate:'0 0'}],450)
  }
 }
 for(const [id,node] of Object.entries(faceMap))if(!next[id])node.remove();
 faceMap=next;
 const cards=$('#stageCard');cards.className=fx;cards.replaceChildren();
 const label=esc(s().band||s().part);
if(fx==='logo'){
  cards.innerHTML='<small>夜曲之獸</small><img src="'+art('nocturne')+'" alt="夜曲之獸彩虹標誌">'
 }else if(pin){
  const copy={round:['ROUND 01','資源爭奪戰'],prize:['第一名獎勵','頂級公寓住宿券'],choice:['現場抽題','早八的鐵板麵<em>或</em>早八的鐵板麵加蛋'],drum:['現場抽題','即將揭曉…'],result:['第一輪指定題目','早八的鐵板麵加蛋']};
  cards.innerHTML='<small>'+copy[fx][0]+'</small><strong>'+copy[fx][1]+'</strong>'
 }else if(fx==='band'||who==='M'){
  cards.innerHTML='<small>'+(who==='M'?'ON AIR':'LIVE')+'</small><strong>'+label+'</strong>';
 }
 if(cards.childNodes.length)anim(cards,[{opacity:.1,scale:'.92'},{opacity:1,scale:'1'}],230);
 const m=$('#mood'),signals={shock:'⁉',angry:'!!',drop:'⋯',impact:'!!',star:'✦',heart:'♥',sweat:'…',pop:'!',censor:'×××',door:'♪',reveal:'✦'};
 const actorAt=centers[Math.max(0,pair.indexOf(who))]??640;
 m.textContent=signals[fx]||'';m.style.color=['heart','angry','censor'].includes(fx)?'#ff89ad':'#ffda64';
 m.style.left=clamp(actorAt+(actorAt>830?-213:137),92,1100)+'px';
 m.getAnimations().forEach(a=>a.cancel());if(m.textContent)anim(m,[{scale:0,opacity:.1},{scale:1.2,opacity:1},{scale:1}],220);
 if(fx==='impact'||fx==='reveal'||fx==='result')anim($('#rays'),[{opacity:0},{opacity:.6,offset:.12},{opacity:0}],430);
 
}
function paintLiveMap(q,now){
 const t=reduced?0:now/1300;
 // 新舞台保留中央燈牆。場景橫移時只讓畫面略為平移。
 const offset=Math.round((camera/880)*128);
 pen.drawImage(images.stage,-offset,-18,1408,765);
 pen.save();pen.globalCompositeOperation='screen';
 for(let k=0;k<5;k++){
   const x=175+410*k-camera,shade=pen.createLinearGradient(0,0,0,609);
   shade.addColorStop(0,'#ffedbc33');shade.addColorStop(1,'#ffbcde0a');pen.fillStyle=shade;
   const a=65*Math.sin(t*.7+k);
   pen.beginPath();pen.moveTo(x-9,-10);pen.lineTo(x+9,-10);pen.lineTo(x+a+108,593);pen.lineTo(x+a-108,593);pen.fill()
 }
 const pos=q.target-camera;
 if(pos>-200&&pos<1480){
  const glow=pen.createLinearGradient(0,0,0,600);glow.addColorStop(0,'#ffd58244');glow.addColorStop(1,'#fff3be11');
  pen.fillStyle=glow;pen.beginPath();pen.moveTo(pos-18,0);pen.lineTo(pos+18,0);pen.lineTo(pos+120,608);pen.lineTo(pos-120,608);pen.fill();
  pen.beginPath();pen.ellipse(pos,608,120,20,0,0,Math.PI*2);pen.fillStyle='#ffca7880';pen.fill();
  pen.strokeStyle='#ffe49f';pen.lineWidth=2;pen.stroke()
 }
 pen.restore()
}
