// 地圖音樂和介面音效。對話期間由 dub.js 播放原聲。
const score=(()=>{
let ctx, master, fx, bg, noise, next=0, step=0, track=-1;
function start(){
 if(!window.AudioContext && !window.webkitAudioContext)return;
 if(!ctx){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  const bus=parent=>{let n=ctx.createGain();n.connect(parent);return n};
  master=bus(ctx.destination);fx=bus(master);bg=bus(master);
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  let a=noise.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  mix();setInterval(pump,55);
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
}
function mix(){
 if(ctx){
  const t=ctx.currentTime;
  master.gain.setTargetAtTime(pref.mute||document.hidden?0:.64,t,.019);
  fx.gain.setTargetAtTime(pref.sfx/100,t,.02);
  bg.gain.setTargetAtTime((track<0?0:pref.bgm/100)*(modalOpen()?.42:.8),t,.07);
 }
 dub.mix();
}
function note(out,f,t,secs,level,type='sine',end=0,rise=.011){
 let n=ctx.createOscillator(),g=ctx.createGain();n.type=type;n.frequency.value=f;
 if(end){n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(end,t+secs*.85)}
 g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(level,t+rise);g.gain.exponentialRampToValueAtTime(.0001,t+secs);
 n.connect(g);g.connect(out);n.start(t);n.stop(t+secs+.03)
}
function air(out,f,t,d,v,q=1){
 let n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();
 n.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;
 n.connect(b);b.connect(g);g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 n.start(t);n.stop(t+d)
}
const hz=k=>440*2**((k-69)/12);
const warm=[[41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[43,53,59,62,69],[36,52,55,59,62],[45,55,60,64,71],[38,53,57,60,65],[43,53,57,59,64]];
const cool=[[38,53,57,60,64],[34,53,57,60,62],[41,53,57,60,64],[40,55,59,62,67]];
const tune=[72,76,79,81,79,76,74,71,69,72,76,77,74,71,69,67];
function pump(){
 if(!ctx||ctx.state!=='running'||track===-1||document.hidden||pref.mute)return;
 if(next<ctx.currentTime)next=ctx.currentTime+.04;
 while(next<ctx.currentTime+.18){
  let dark=track===8, fast=track>=3&&!dark, a=dark?cool:warm;
  let beat=step%16, bar=Math.floor(step/16), c=a[bar%a.length],t=next,dt=15/(dark?78:fast?120:103);
  const play=(n,d,v,w='sine',delay=0)=>note(bg,hz(n),t+delay,d,v,w);
  if([0,6,10,14].includes(beat)){
   play(c[0]+(beat===10?7:beat===14?12:0),beat===0?.86:.48,.32,'triangle')
  }
  if((dark?[0,10]:[0,6,11]).includes(beat)){
   c.slice(1).forEach((p,i)=>{play(p,beat===0?1.8:.85,.101,'sine',i*.014);play(p+12,.31,.012,'triangle',i*.014)})
  }
  if(!dark){
   if([0,10].includes(beat))note(bg,130,t,.26,.29,'sine',44,.004);
   if(beat===4||beat===12){air(bg,1600,t,.18,.102,.8);note(bg,202,t,.12,.077,'triangle',108)}
   if(beat%2===0)air(bg,8100,t+.012,beat%4===0?.05:.11,.052,.7);
   if(bar%4!==3&&[2,5,8,14].includes(beat)){
    let p=tune[(bar%4)*4+[2,5,8,14].indexOf(beat)]+(fast?0:-12);
    play(p,.58,.072,'triangle');play(p+12,.21,.033);play(p,.43,.016,'sine',dt*3);
   }
  }else if(beat===2||beat===9){play(c[beat===2?3:4]+12,1.9,.09)}
  step++;next+=dt
 }
}
function select(i){
 if(i!==track){track=i;step=0;next=0}
}
function sound(name){
 if(!ctx||pref.mute)return;
 const t=ctx.currentTime, p=(freq,len,v=.12,delay=0,end=0,w='sine')=>note(fx,freq,t+delay,len,v,w,end);
 const chim=(notes,d=.085,l=.47)=>notes.forEach((k,i)=>{p(hz(k),l,.12,i*d);p(hz(k)*2,.19,.035,i*d)});
 switch(name){
  case 'tick':p(640,.065,.043,0,460);break;
  case 'move':air(fx,460,t,.13,.11);p(116,.11,.055,0,60);break;
  case 'steps':case 'exit':for(let j=0;j<4;j++){let u=j*(name==='steps'?.21:.48);air(fx,660,t+u,.22,.15);p(150,.16,.14,u,65)}break;
  case 'cash':chim([81,88],.13,.93);air(fx,2200,t,.16,.13);break;
  case 'bell':chim([83,79],.19,1.1);break;
  case 'heart':case 'star':case 'sing':case 'save':chim(name==='sing'?[72,76,79,83,81,79]:[76,79,84],name==='sing'?.195:.078);break;
  case 'shock':case 'impact':case 'angry':air(fx,850,t,.35,.17);p(170,.34,.22,0,50,'triangle');p(730,.13,.07,0,180);break;
  case 'pop':case 'reach':p(365,.17,.13,0,820);break;
  case 'drop':case 'sweat':case 'plea1':case 'plea2':case 'plea3':p(420,.31,.12,0,190,'triangle');p(240,.27,.10,.18,130);break;
  case 'push':air(fx,1100,t,.58,.15);p(700,.45,.09,0,145);break;
  case 'door':air(fx,1200,t,.16,.2);p(175,.18,.14,0,75);air(fx,290,t+.1,.6,.32);break;
  case 'engine':air(fx,245,t,.36,.5);p(98,.4,.17,0,38);p(46,1.95,.13,.34,122,'triangle');break;
  case 'reveal':chim([54,61,66,73],.16,1.6);break;
  case 'opening':chim([64,67,72,76,79],.091,.76);break
 }
}
function sync(){mix();dub.sync()}
return {start,mix,select,sound,sync,get context(){return ctx}};
})();
