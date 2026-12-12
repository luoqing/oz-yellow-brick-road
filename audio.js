// A single instrumental continues through the journey; dialogue ducks its gain.
const AudioBook=(()=>{
let ctx,main,music,voice=null,request=0,enabled=true,sceneActive=false;
let underscore=.40;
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
// Two strokes of a dry, sticking joint. Keep it on the effects bus even with music off.
let hinge;
async function jointCreak(pan,level=1){
 if(!ctx||!enabled)return;
 try{hinge??=await recording('joint-creak')}catch{return}
 if(!enabled||!sceneActive)return;
 const src=ctx.createBufferSource(),gain=ctx.createGain(),bus=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
 src.buffer=hinge;gain.gain.value=level;if(bus.pan)bus.pan.value=pan;
 src.connect(gain).connect(bus).connect(main);src.onended=()=>bus.disconnect();src.start();
}
// A low, breathy call, with a shorter second pulse that trails away.
function roar(){
 if(!ctx||!enabled)return;
 const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(rate*1.28),rate),x=b.getChannelData(0);
 let phase=0,rumble=0;
 for(let i=0;i<x.length;i++){
  const t=i/rate,env=Math.min(1,t*9)*Math.pow(1-t/1.28,1.1)*(.9+.1*Math.sin(28*t));
  rumble=.88*rumble+.12*(2*Math.random()-1);
  phase+=Math.PI*2*(67+37*Math.sin(t*3.9)+5*Math.sin(55*t)+rumble*42)/rate;
  const call=Math.sin(phase)+.6*Math.sin(phase*2)+.42*Math.sin(phase*3.01)+.18*Math.sin(phase*.497);
  x[i]=env*Math.tanh(call*1.15+1.8*rumble);
 }
 const src=ctx.createBufferSource();src.buffer=b;
 for(const [freq,q,gain] of [[285,1.3,.61],[785,1.7,.36],[1520,1.7,.14]]){
  const f=ctx.createBiquadFilter(),g=ctx.createGain();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
  g.gain.value=gain;src.connect(f).connect(g).connect(main);
 }
 src.start();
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
// Sample the decoded track itself. Replacing a reading never leaves stale mouth cues.
const jawTracks=new WeakMap();
function jawTrack(buffer){
 if(jawTracks.has(buffer))return jawTracks.get(buffer);
 const pcm=buffer.getChannelData(0),hop=Math.round(buffer.sampleRate*.032);
 const track=new Float32Array(Math.ceil(pcm.length/hop));
 track.round=new Float32Array(track.length);
 for(let j=0;j<track.length;j++){
  let power=0;const end=Math.min((j+1)*hop,pcm.length);
  for(let i=j*hop;i<end;i+=3)power+=pcm[i]*pcm[i];
  const rms=Math.sqrt(3*power/hop);
  // Low-frequency voiced segments round the lips more than fricatives.
  let flips=0;
  for(let i=j*hop+1;i<end;i++)if((pcm[i-1]<0)!==(pcm[i]<0))flips++;
  track.round[j]=Math.max(0,1-flips/64)*Math.min(1,rms/.055);
  track[j]=Math.min(1,Math.max(0,(rms-.009)/.138)**.64);
 }
 jawTracks.set(buffer,track);return track;
}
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
 if(music)music.gain.setTargetAtTime(underscore,ctx.currentTime,.14);
}
async function speak(files,done,onClip){
 stopVoice();if(!enabled||document.hidden){done?.();return}
 start();if(!ctx){done?.();return}
 const id=request,queue=[].concat(files);
 // Fetch each hint while its line plays to avoid a false idle gap between clips.
 for(const next of queue.slice(1))recording(next).catch(()=>{});
 for(const clip of queue){
  try{
   const buffer=await recording(clip);
   if(id!==request)return;
   if(ctx.state!=='running')await ctx.resume();
   if(id!==request)return;
   const source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);
   const ended=new Promise(resolve=>{source.onended=()=>{source.disconnect();resolve()}});
   voice={source,clip,track:jawTrack(buffer),start:ctx.currentTime};
   music.gain.setTargetAtTime(underscore*.32,ctx.currentTime,.06);source.start();onClip?.(clip);
   await ended;if(id!==request)return;voice=null;
  }catch(error){if(id!==request)return;console.warn('语音播放失败',clip,error);document.dispatchEvent(new Event('ozvoiceerror'));voice=null}
 }
 music.gain.setTargetAtTime(underscore,ctx.currentTime,.14);done?.();
}
// Keep the road theme continuous. Leave space for the storm, creak and chase.
function score(c,s){
 underscore=[[.17,.24,.37,.42],[.39,.10,.24,.40],[.23,.31,.38,.20],
  [.20,.13,.32,.42],[.34,.19,.14,.37],[.22,.38,.44,.23],[.38,.28,.30,.46]][c]?.[s]??.39;
 if(music)music.gain.setTargetAtTime(underscore*(voice?.32:1),ctx.currentTime,.45);
}
return {start,fx,speak,score,jointCreak,roar,footstep,brickNote,setMusic(v){if(musicEnabled===v)return;musicEnabled=v;v?playSong():stopSong()},get musicPlaying(){return Boolean(song)},stopVoice,get voiceFraction(){return voice?Math.min(1,(ctx.currentTime-voice.start)/voice.source.buffer.duration):0},setChapter(c){start();score(c,0);if(!sceneActive){sceneActive=true;playSong()}},pause(){sceneActive=false;stopSong();stopVoice()},setEnabled(v){const changed=enabled!==v;enabled=v;if(!v){stopVoice();ctx?.suspend()}else{start();if(changed&&!song)playSong()}},get enabled(){return enabled},get speaker(){return voice&&ctx.state==='running'?voiceCast[voice.clip]||'':''},
 get roundness(){
  if(!voice)return 0;
  const i=Math.floor((ctx.currentTime-voice.start)/.032),r=voice.track.round;
  return ((r[i-1]||0)+2*(r[i]||0)+(r[i+1]||0))*.25;
 },
 get mouthOpening(){
  if(!voice||ctx.state!=='running')return 0;
  const frame=(ctx.currentTime-voice.start)/.032,i=Math.floor(frame),samples=voice.track;
  return (samples[i]||0)*(1-frame+i)+(samples[i+1]||0)*(frame-i);
 },get ready(){return ctx?.state==='running'&&enabled},get speaking(){return !!voice&&ctx?.state==='running'},visibility(){if(document.hidden){stopVoice();ctx?.suspend()}else if(enabled)ctx?.resume().catch(()=>{})}};
})();
document.addEventListener('visibilitychange',()=>AudioBook.visibility());
