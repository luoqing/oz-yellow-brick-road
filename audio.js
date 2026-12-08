// A single instrumental continues through the journey; dialogue ducks its gain.
const AudioBook=(()=>{
let ctx,main,music,voice=null,request=0,enabled=true,sceneActive=false;
let musicEnabled=true,song=null,songId=0;
function stopSong(){songId++;if(song){song.stop();song.disconnect();song=null}}
async function playSong(){
 stopSong();if(!ctx||!sceneActive||!musicEnabled||!enabled)return;
 const id=songId,path='assets/music/road-home.mp3';
 try{
  const response=await fetch(typeof OFFLINE==='undefined'?path:OFFLINE[path]);
  if(!response.ok)throw Error('music '+response.status);
  const buffer=await ctx.decodeAudioData(await response.arrayBuffer());if(id!==songId)return;
  song=ctx.createBufferSource();song.buffer=buffer;song.loop=true;song.connect(music);song.start();
 }catch(e){console.warn('配乐加载失败',e)}
}
function start(){if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();ctx.onstatechange=()=>document.dispatchEvent(new Event("ozsoundstate"));main=ctx.createGain();main.gain.value=.52;main.connect(ctx.destination);music=ctx.createGain();music.connect(main);music.gain.value=.39}if(enabled&&!document.hidden)ctx.resume().catch(()=>{});}
function tone(n,t,d,w,vol,bus=music,slide=0){if(!ctx||!enabled)return;let o=ctx.createOscillator(),g=ctx.createGain(),hz=440*2**((n-69)/12);o.type=w;o.frequency.setValueAtTime(hz,t);if(slide)o.frequency.exponentialRampToValueAtTime(hz*2**(slide/12),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.04,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(bus);o.start(t);o.stop(t+d+.02)}
function noise(d,cut,vol){if(!ctx||!enabled)return;const buffer=ctx.createBuffer(1,d*ctx.sampleRate,ctx.sampleRate);let arr=buffer.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;let src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime;src.buffer=buffer;f.type='lowpass';f.frequency.value=cut;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+d*.18);g.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(f).connect(g).connect(main);src.start(t)}
function jointCreak(pan){
 if(!ctx||!enabled)return;
 const bus=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
 if(bus.pan)bus.pan.value=pan;bus.connect(main);
 const now=ctx.currentTime;tone(76,now,.21,'triangle',.16,bus,-8);tone(81,now+.17,.26,'sine',.11,bus,-13);
 setTimeout(()=>bus.disconnect(),650);
}
let footIndex=0;
function footstep(ground){
 if(!ctx||!enabled)return;const t=ctx.currentTime,alt=(footIndex++%2)*2;
 if(ground==='grass'){noise(.18,3200,.32);tone(37+alt,t,.09,'sine',.15,main,-5)}
 else if(ground==='wood'){noise(.095,1150,.21);tone(47+alt,t,.13,'triangle',.18,main,-5)}
 else if(ground==='soil'){noise(.15,1600,.22);tone(35+alt,t,.09,'sine',.14,main,-5)}
 else{noise(.065,2450,.22);tone(51+alt,t,.09,'triangle',.14,main,-9)}
}
function brickNote(i){if(ctx&&enabled){footstep('brick');tone([74,78,81][i],ctx.currentTime+.025,.49,'sine',.23,main)}}
const effects={bark:[[58,.08,-12],[61,.11,-13]],silver:[[84,.25,0],[91,.43,0]],step:[[54,.075,-5]],tin:[[80,.28,0],[87,.15,0]],oil:[[82,.17,5]],purr:[[41,.35,3]],leap:[[59,.32,12]],wood:[[51,.10,-4],[55,.13,-7]],bird:[[89,.135,5],[94,.18,-4]],mouse:[[91,.11,3]],rope:[[58,.16,3]],wheel:[[51,.18,3],[58,.20,4]],glass:[[88,.46,0]],heart:[[52,.2,-1],[55,.24,-2]],stitch:[[78,.10,2]],wing:[[73,.22,7]],ok:[[72,.14,0],[76,.17,0],[79,.30,0]],soft:[[68,.18,2]],award:[[67,.2,0],[71,.22,0],[74,.25,0],[79,.58,0]]};
function fx(name){if(!ctx||!enabled)return;if(name==='land'){noise(.45,230,.32);tone(43,ctx.currentTime,.38,'sine',.28,main,-12);return}if(['splash','rustle','curtain','wing'].includes(name))noise(.38,name==='splash'?4200:1600,.13);
 let t=ctx.currentTime+.01;for(let [n,d,s] of effects[name]||[]){tone(n,t,d,['wood','bark','wheel'].includes(name)?'triangle':'sine',.21,main,s);t+=d*.67}}
const recordings=new Map();
function recording(clip){
 if(!recordings.has(clip)){
  const url=typeof OFFLINE==='undefined'?'assets/voice/'+clip+'.mp3':OFFLINE['assets/voice/'+clip+'.mp3'];
  const decoded=fetch(url).then(r=>{if(!r.ok)throw Error('voice '+r.status);return r.arrayBuffer()}).then(bytes=>ctx.decodeAudioData(bytes));
  recordings.set(clip,decoded);decoded.catch(()=>recordings.delete(clip));
  if(recordings.size>9)recordings.delete(recordings.keys().next().value);
 }
 return recordings.get(clip);
}
function stopVoice(){
 request++;if(voice){const previous=voice;voice=null;previous.source.stop()}
 if(music)music.gain.setTargetAtTime(.43,ctx.currentTime,.14);
}
async function speak(files,done,onClip){
 stopVoice();if(!enabled||document.hidden){done?.();return}
 start();if(!ctx){done?.();return}
 const id=request;
 for(const clip of [].concat(files)){
  try{
   const buffer=await recording(clip);
   if(id!==request)return;
   if(ctx.state!=='running')await ctx.resume();
   if(id!==request)return;
   const source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);
   const ended=new Promise(resolve=>{source.onended=()=>{source.disconnect();resolve()}});
   voice={source,clip,start:ctx.currentTime};
   music.gain.setTargetAtTime(.14,ctx.currentTime,.06);source.start();onClip?.(clip);
   await ended;if(id!==request)return;voice=null;
  }catch(error){if(id!==request)return;console.warn('语音播放失败',clip,error);document.dispatchEvent(new Event('ozvoiceerror'));voice=null}
 }
 music.gain.setTargetAtTime(.43,ctx.currentTime,.14);done?.();
}
return {start,fx,speak,jointCreak,footstep,brickNote,setMusic(v){if(musicEnabled===v)return;musicEnabled=v;v?playSong():stopSong()},get musicPlaying(){return Boolean(song)},stopVoice,get voiceFraction(){return voice?Math.min(1,(ctx.currentTime-voice.start)/voice.source.buffer.duration):0},setChapter(){start();if(!sceneActive){sceneActive=true;playSong()}},pause(){sceneActive=false;stopSong();stopVoice()},setEnabled(v){const changed=enabled!==v;enabled=v;if(!v){stopVoice();ctx?.suspend()}else{start();if(changed&&!song)playSong()}},get enabled(){return enabled},get mouthOpening(){
 if(!voice||ctx.state!=='running')return 0;
 const envelope=dorothyMouth[voice.clip];if(!envelope)return 0;
 const sample=(ctx.currentTime-voice.start)*25,index=Math.floor(sample);
 if(index>=envelope.length)return 0;
 const a=parseInt(envelope[index],16),b=parseInt(envelope[index+1]||'0',16);
 return (a+(b-a)*(sample-index))/15;
},get ready(){return ctx?.state==='running'&&enabled},get speaking(){return !!voice&&ctx?.state==='running'},visibility(){if(document.hidden){stopVoice();ctx?.suspend()}else if(enabled)ctx?.resume().catch(()=>{})}};
})();
document.addEventListener('visibilitychange',()=>AudioBook.visibility());
