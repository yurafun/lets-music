"use strict";
// 本機音檔交由瀏覽器直接播放。手動在段落邊界暫停，自動跟隨同一個音檔的時間軸。
const dub=(()=>{
 const cache=new Map();
 let current=null,part=-1,page=-1,timer=0,done=false,missing=false,stream=false,pending=0,serial=0;
 const isIntro=()=>part==='intro';
 const file=k=>k==='intro'?LM.intro.src:LM.scenes[k]?.track;
 const start=()=>isIntro()||part===-1?0:LM.cues[part][page];
 const end=()=>isIntro()?LM.intro.duration:part===-1?0:LM.cues[part][page+1];
 const allowed=()=>!document.hidden&&!modalOpen()&&(isIntro()?mode==='map':mode==='dialog'&&!skip);
 function load(k){
  if(!file(k))return null;
  if(!cache.has(k)){
   let a=new Audio();a.preload='auto';a.src=file(k);cache.set(k,a);
   if(cache.size>4){for(const [key,v] of cache)if(v!==current&&key!==k){cache.delete(key);break}}
  }
  return cache.get(k)
 }
 function decode(k){
  const a=load(k);if(!a||a.readyState||a.error)return Promise.resolve(a?.error?null:a);
  return new Promise(resolve=>{
   const settle=()=>{a.removeEventListener('loadedmetadata',settle);a.removeEventListener('error',settle);resolve(a.error?null:a)};
   a.addEventListener('loadedmetadata',settle);a.addEventListener('error',settle)
  })
 }
 function mix(){
  if(!current)return;
  current.muted=pref.mute||document.hidden;
  current.volume=(isIntro()?.49:1)*Math.min(1,Math.max(0,pref.voice/100));
 }
 function pause(){clearTimeout(timer);current?.pause()}
 function stop(){
  ++serial;pause();
  if(current)current.onended=current.onerror=current.onplaying=current.onseeked=current.onloadedmetadata=null;
  current=null;part=page=-1;done=missing=false;pending=0
 }
 function error(){
  if(missing||!current)return;
  pause();missing=true;
  notify('原聲未能播放，請檢查 '+file(part)+'。可繼續讀取台詞。')
 }
 function boundary(){
  clearTimeout(timer);if(!current||current.paused||current.seeking||missing||done)return;
  const left=(stream&&!isIntro()?LM.cues[part].at(-1):end())-current.currentTime;
  if(left<=.004){done=true;pause();return}
  timer=setTimeout(boundary,Math.max(5,Math.min(500,left*1000-7)))
 }
 function sync(){
  if(!current||missing)return;
  mix();
  if(!allowed()||done){pause();return}
  if(current.error){error();return}
  if(!current.readyState)return;
  if(pending!==null){
   if(pending>=current.duration){error();return}
   current.currentTime=pending;pending=null;
  }
  if(current.paused){
   const token=serial;
   current.play().catch(e=>{if(token===serial&&e.name!=='AbortError')error()});
  }
  boundary()
 }
 function play(k,i,forward=false,at=0){
  if(forward&&k===part&&page+1===i&&stream&&current&&!done&&!missing){page=i;boundary();return}
  stop();part=k;page=i;current=load(k);stream=!isIntro()&&auto;
  if(!current){missing=true;return}
  pending=start()+at;
  current.onended=()=>{done=true;clearTimeout(timer)};
  current.onerror=error;current.onloadedmetadata=sync;current.onplaying=current.onseeked=boundary;
  sync()
 }
 function changeAuto(){
  if(!current||isIntro()||stream===auto)return;
  stream=auto;
  if(!stream&&current.currentTime>=end()){pause();done=true}
  else sync()
 }
 return {play,stop,decode,mix,sync,changeAuto,
  get part(){return part},get page(){return page},get active(){return !!current&&!current.paused&&!current.seeking&&!done},
  get length(){return end()-start()},get live(){return !!current?.readyState},get missing(){return missing},
  get elapsed(){return done?end()-start():Math.max(0,(pending??current?.currentTime??0)-start())},
  get done(){return done||missing||part===-1||(pending===null&&!!current&&!current.seeking&&current.currentTime>=end()-.003)}
 }
})();
