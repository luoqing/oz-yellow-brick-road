'use strict';
const app=document.querySelector('#app'),journal=document.querySelector('#journal');
const $=(s,el=document)=>el.querySelector(s);
const roleIcon={'多萝西':'dorothy','稻草人':'scare','铁皮人':'tin','胆小狮':'lion','西方女巫':'witch','格琳达':'glinda','奥兹':'wizard','田鼠女王':'mouse','北方善女巫':'north'};
const portraits=new Set(['north','dorothy','paw','scare','tin','lion','glinda','witch','wizard','mouse']);
const shortTitles=chapters.map(ch=>ch.title);
const journeys=["多萝西和小狗托托住在草原上的小屋里。大风来了！先找到托托，抱紧它，一起躲进安全的地方。", "小屋落进了神奇的奥兹国。多萝西想回家，要去翡翠城找魔法师奥兹。黄砖路上，谁会和我们一起走？", "稻草人想要智慧，铁皮人想要心，狮子想要勇气。前面有深沟，还有大河。一起想办法，谁也别落下！", "过了大河，大家来到红花田。花香会让人睡着！先把多萝西送到安全的地方，再想办法救醒狮子。", "大家终于见到奥兹。他答应帮忙，却先请大家去找西方女巫。朋友被困住了！我们一起把他们救回来。", "女巫消失了，伙伴们回到翡翠城。奥兹会兑现愿望吗？托托听见屏风后有声音，过去看看吧。", "气球飞走了，多萝西还没回家。朋友们陪她去南方找善良的格琳达。也许，回家的办法就在身边。"];
const trailLines=[
 ['多萝西','刚才还是家里的地板。听，托托，银鞋踩在砖上，会唱歌呢。'],
 ['稻草人','我掉了一根草。别捡！回来的时候，它就能告诉我们路在哪儿。'],
 ['胆小狮','你听见水声了吗？我有一点怕。你走慢一点，我就跟上来了。'],
 ['铁皮人','轻些。那朵花在晃，也许有一只小田鼠正从它底下走过。'],
 ['多萝西','看那两扇门。我们几个要是走散了，就在门前碰头。'],
 ['铁皮人','彩绸在风里响。要是我的心也有声音，会不会和它一样？'],
 ['多萝西','别走得太快。现在，我想把你们每个人的脚步声都记下来。']
];
let lastTrailCue='';
const locations=[['旧木床','窗边','银鞋','第一块黄砖'],['玉米田','树林深处','油壶','林间空地'],['第一道沟','河边的大树','木桥','大河边'],['花田入口','田鼠的草地','小木车','花田出口'],['翡翠城门','银鞋的光','女巫的水桶','朋友的衣袖'],['绿色屏风','铁皮人的心','彩绸气球','广场边'],['瓷器街','锤头山','朋友身边','回家的路']];
const firstInstructions={"walk-keys": "用方向键走，也可以点地面。我们去床边找托托。", "walk-touch": "点一下地面，多萝西就会走过去。我们去床边找托托。"};
const encounters=[
 ['抱起托托','带小屋穿过云朵','和北方善女巫说话','听黄砖唱歌'],
 ['扶住稻草人','绕到树后看看','给铁皮人上油','和狮子说话'],
 ['和狮子一起过沟','看看倾斜的大树','踏上木桥','一起扎木筏'],
 ['看看红花','救草里的田鼠','帮田鼠女王系绳子','一起拉木车'],
 ['敲翡翠城门','寻找银鞋','和西方女巫说话','给稻草人填稻草'],
 ['听听屏风后面','接过丝绸心','帮忙缝热气球','呼唤托托'],
 ['走过瓷器街','呼唤飞猴','和朋友道别','碰响银鞋']
];
let wayfinding=null;
function touchControls(){return matchMedia('(pointer:coarse)').matches}
const previewLabels={
 '0-2':'听善女巫说话','1-0':'听稻草人说话','1-1':'听听树后的声音','1-2':'看看油壶',
 '1-3':'听狮子说话','2-1':'听听过河的线索','3-2':'看看小木车','4-1':'看看银光',
 '4-2':'听女巫说话','5-0':'听听屏风后面','5-2':'看看热气球','6-3':'听听银鞋的故事'
};
function installStick(){
 if(!touchControls())return;
 const stick=document.createElement('div');
 stick.id='stick';stick.setAttribute('role','group');stick.setAttribute('aria-label','拖动摇杆走路，松手停下');
 stick.innerHTML='<i></i><span>拖动走路</span>';
 $('.play').append(stick);
 let active=null;
 stick.reset=()=>{
  if(active!==null&&stick.hasPointerCapture(active))stick.releasePointerCapture(active);
  active=null;if(world)world.axis=null;
  stick.firstChild.style.transform='';stick.classList.remove('moving');
 };
 function move(e){
  if(active!==e.pointerId)return;
  if(!world||paused||mode!=='walk')return stick.reset();
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
  const dist=Math.hypot(x,z),scale=Math.min(1,r.width*.31/(dist||1));
  stick.firstChild.style.transform='translate('+x*scale+'px,'+z*scale+'px)';
  world.axis=dist<6?null:{x:x/dist,z:z/dist,power:Math.min(1,dist/(r.width*.30))};
 }
 stick.onpointerdown=e=>{
  if(!world||mode!=='walk'||paused||active!==null)return;
  e.preventDefault();active=e.pointerId;stick.setPointerCapture(active);
  world.autoApproach=false;world.destination=world.target=null;world.route=[];
  stick.classList.add('moving','learned');move(e);
 };
 stick.onpointermove=move;
 stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===active)stick.reset()};
}
const releaseStick=()=>$('#stick')?.reset();
window.addEventListener('blur',releaseStick);
document.addEventListener('visibilitychange',releaseStick);
function updateApproach(near){
 const w=wayfinding;if(mode!=='walk'||!w)return;
 $('#lens').hidden=!world||c===0&&s<2;const guide=$('#toMark'),going=!!world?.autoApproach&&!near;
 guide.hidden=near||!world;
 if(w.beacon){
  w.beacon.hidden=near;
  if(!near){
   const {x,y}=world.soundSpot();
   const safe=x<.42?Math.min(.62,Math.max(y,($('.playhead').getBoundingClientRect().bottom+32)/innerHeight)):y;
   w.beacon.style.left=(100*x)+'%';w.beacon.style.top=(100*safe)+'%';
  }
 }
 if(w.going!==going){
  w.going=going;guide.classList.toggle('going',going);
  $('span',guide).textContent=going?'停一下':w.beacon?'跟着声音走':'带我去下一步';
 }
 const nearby=near||going?null:world?.nearbyEncounter();
 const state=near||nearby?'near':'quiet';
 const stateKey=state+going+(nearby?.userData.encounter?.join('-')||'');if(w.state===stateKey)return;w.state=stateKey;
 const scene=$('.play');scene.dataset.approach=state;
 if(w.beacon)goal(near?'到了！点下方「绕到树后看看」':going?'跟着咯吱声，走到大树旁':'点小喇叭，去大树后找找谁在响');
 const b=w.button;b.hidden=state==='quiet';
 if(b.hidden)return;
  const key=nearby?.userData.encounter.join('-'),here=key===c+'-'+s;
  const label=here?'走近'+locations[c][s]:nearby?previewLabels[key]:encounters[c][s];
  b.innerHTML=(touchControls()?'':'<kbd>E</kbd>')+'<span>'+label+'</span>';
  b.dataset.preview=nearby&&!here?'true':'false';
}
const numerals='一二三四五六七';
const saveKey='oz-yellow-road-v1';let slot={c:0,s:0,phase:'walk',best:0,started:false,mute:false,music:true};
try{let raw=JSON.parse(localStorage.getItem(saveKey));if(raw&&Number.isInteger(raw.c)&&raw.c>=0&&raw.c<7&&Number.isInteger(raw.s)&&raw.s>=0&&raw.s<4&&['walk','action','reward','ending'].includes(raw.phase)){Object.assign(slot,raw);slot.best=Math.max(0,Math.min(7,Number(slot.best)||0))}}catch{}
if(![.7,1,1.4].includes(slot.walkSpeed))slot.walkSpeed=1;
$('#walkSpeed').value=String(slot.walkSpeed);
$('#walkSpeed').onchange=e=>{slot.walkSpeed=Number(e.target.value);if(world)world.walkSpeed=slot.walkSpeed;write()};
AudioBook.setMusic(slot.music===true);
let c=0,s=0,mode='cover',world=null,board=null,gameSession=0,epoch=0,locked=false,timers=new Set(),ticker=0,taskCleanup=()=>{},gold=0,selected=false,progress=0,total=0,spoken=[],paused=false,activeFarewell=-1,riverRescue=null;
function write(){try{localStorage.setItem(saveKey,JSON.stringify(slot))}catch{}}
let lastTravelWrite=0;
function travelPoint(){return world?{x:world.pos.x,distance:world.country.offset-world.pos.z,yaw:world.angle,c,s}:null}
function rememberWalk(){if(mode==='walk'&&world){slot.travel=travelPoint();write()}}
window.addEventListener('pagehide',rememberWalk);
function checkpoint(phase){Object.assign(slot,{c,s,phase,started:true});write()}
function later(fn,ms){let t;function fire(){timers.delete(t);if(paused||document.hidden){t=setTimeout(fire,140);timers.add(t)}else fn()}t=setTimeout(fire,ms);timers.add(t);return t}
function resetStep(){wayfinding?.beacon?.remove();$("#keyHelp")?.remove();releaseStick();$("#response")?.replaceChildren();riverRescue=null;wayfinding=null;epoch++;locked=false;selected=false;progress=0;total=0;activeFarewell=-1;timers.forEach(clearTimeout);timers.clear();cancelAnimationFrame(ticker);taskCleanup();taskCleanup=()=>{};AudioBook.stopVoice()}
function art(k){return 'assets/'+(k==='road'?'cover':k)+'.webp'}
function item(k){return 'assets/'+(portraits.has(k)?'p-':'item-')+k+'.webp'}
function img(k){return '<img alt="" class="articon '+(portraits.has(k)?'portrait':'')+'" src="'+item(k)+'">'}
function medal(k){return '<span class="medal">'+img(k)+'</span>'}
function dust(){return '<div class="dust" aria-hidden="true">'+Array.from({length:14},(_,i)=>'<i style="left:'+((i*37+8)%98)+'%;top:'+((i*23+61)%95)+'%;animation-delay:-'+(i*.83)+'s"></i>').join('')+'</div>'}
function button(parent,cls,label,fn){let b=document.createElement('button');b.type='button';b.className=cls;b.innerHTML=label;b.addEventListener('click',fn);parent.append(b);return b}
function soundLabel(){const mb=$('#musicSwitch');mb.textContent='背景音乐 · '+(slot.music?'开':'关');mb.setAttribute('aria-pressed',String(!!slot.music));const on=!slot.mute;$('#soundText').textContent=on&&AudioBook.ready?'声音已开，点此静音':'点击开启声音';$('#sound').setAttribute('aria-pressed',String(on&&AudioBook.ready));const unlock=$('#enableSound');if(unlock)unlock.hidden=on&&AudioBook.ready}
function read(files){spoken=[].concat(files);const token=epoch;
 AudioBook.speak(spoken,()=>{if(epoch===token&&AudioBook.enabled) $('.talk')?.classList.add('settled')},id=>{
  if(epoch!==token)return;const talk=$('.talk');if(!talk)return;
  if(world)world.speakerName=id.endsWith('-hint')||id==='retry'||firstInstructions[id]?'引导':$('#who').textContent;
  if(firstInstructions[id]){$('#hint').textContent=firstInstructions[id];talk.classList.add('settled')}
  else if(id.endsWith('-hint')||id==='retry')talk.classList.add('settled');
  else talk.classList.remove('settled');
 });
}
function free(keepMusic=false){gameSession++;resetStep();if(world){world.dispose();world=null}board=null;if(!keepMusic)AudioBook.pause()}
function cover(){free();document.body.classList.remove('playing');mode='cover';app.innerHTML='<div class="coverwrap"><section class="cover">'+dust()+'<div class="covertype"><div class="bookline">绿野仙踪 · 3D 探险</div><h1>黄砖路尽头</h1><p>风把小屋吹上了天。你能带多萝西回家吗？</p><button class="primary" id="begin">'+(slot.started&&slot.phase!=='ending'?'继续冒险':slot.phase==='ending'?'翻开结局':'踏上黄砖路')+'<span class="arrow">→</span></button><button class="tour-link" id="visitScenery">自由看风景</button></div></section></div><section class="shelf"><div class="shelfhead"><h2>七关探险</h2><small>已点亮　'+slot.best+' / 7</small></div>'+chapterTiles()+'</section>';
 $('#visitScenery').onclick=()=>scenicWalk();$('#begin').onclick=()=>begin(slot.c,slot.s,slot.phase);app.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>+b.dataset.ch===slot.best?(slot.phase==='reward'?begin(slot.best,0,'walk',slot.departure):begin(slot.c,slot.s,slot.phase)):showJournal(+b.dataset.ch))}
const scenicStops=[
 ['堪萨斯农舍',0,0,-.65,4.25,.055,.18],['黄砖路花境',0,2,.6,30,-.10,.12],
 ['林间小屋',1,2,-.5,147,.73,.24],['溪谷与木桥',2,2,1.3,231,-.30,.32],
 ['罂粟花田',3,1,1.9,287.5,.13,.225],['翡翠城门',4,0,-.4,394,-.04,.18],
 ['西方厨房庭院',4,2,10.22,431.75,-.78,.13],['气球广场',5,2,1,522,.01,.21],
 ['南方瓷器城',6,0,.38,591,-.20,.18],['日落归家',0,0,1,-7,.22,.19],['蹲下看罂粟',3,1,2.75*Math.sin(308.4*.075)+1.05*Math.sin(308.4*.119)+3.38,308.4,.44,.51],
 ['农舍床边',0,0,-2.75,4.55,1.42,.10,.57],['翡翠王宫',4,0,23,417,-.46,.055,1],['草原农舍外景',0,0,1,10,2.95,.10,1.40],
 ['云海俯瞰奥兹',0,2,0,52,-.44,.14],['翡翠宫殿内厅',5,0,0,484,-.50,.12],['西方城堡',4,2,23,437,-2.04,.16,.91]
];
function scenicWalk(first=0){
 free();mode='tour';shell();const play=$('.play');play.classList.add('scenic');$('#heading').textContent='自由看风景';
 $('.subtitle-rail').innerHTML='<nav class="scenic-controls"><select id="viewpoint" aria-label="选一处风景">'+scenicStops.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select><button type="button" id="balloonBoard" hidden>坐热气球</button><button type="button" id="circle">环绕一圈</button><button type="button" id="leaveScenery">回到封面</button></nav>';
 $('#leaveScenery').onclick=cover;
 try{world=new OzWorld(board,{navigation:()=>{},arrive:()=>{},gold:()=>{},obstacle:()=>{}})}catch{feedback('当前浏览器无法开启三维场景。');$('.scenic-controls').prepend('请启用浏览器图形加速。');return}
 const circle=$('#circle');
 function openStop(i){
  $('#balloonBoard').hidden=i!==7;circle.textContent='环绕一圈';const [,ch,step,x,d,yaw,pitch,zoom=1]=scenicStops[i];
  c=ch;s=step;world.cloudView=i===14;world.balloonView=i===7;world.hallView=i===15;world.inspectCastle=i===12||i===16;world.westView=i===16;world.inspectFlower=null;world.fieldWalk=i===4;AudioBook.setEnabled(!slot.mute);AudioBook.setChapter(ch);world.walkSpeed=slot.walkSpeed;world.load(ch,step);world.tourOrbit=0;world.sunset=i===9;world.pos.set(x,0,world.country.offset-d);world.angle=yaw;world.pitch=pitch;world.zoom=i===4?1.25:zoom;
  if(i===14)world.setScenicSky();
  if(i===15||i===16)world.props.visible=false;
  if(i===10){world.inspectFlower=world.pos.clone();world.inspectFlower.x+=.065;world.inspectFlower.z-=.020;world.inspectFlower.y=world.country.height(x,world.pos.z)+.737}
  world.sceneryOnly=true;world.party.visible=i===4;if(i===6&&world.witch)world.witch.visible=false;world.marker.visible=false;for(const g of world.tokens)g.visible=false;
  world.country.stream(x,world.pos.z);world.place(true);world.follow(0,true);
 }
 const boardRide=$('#balloonBoard'),viewpoint=$('#viewpoint');
 boardRide.onclick=()=>{
  if(world.balloonFlight){world.landBalloon();boardRide.disabled=true;boardRide.textContent='正在降落';return}
  if(world.boardBalloon(()=>{viewpoint.hidden=false;circle.hidden=false;boardRide.disabled=false;boardRide.textContent='再坐一次'})){
   viewpoint.hidden=true;circle.hidden=true;boardRide.textContent='返回广场';feedback('拖动画面，看看四周');
  }
 };
 world.onOrbitEnd=()=>{circle.textContent='环绕一圈'};
 circle.onclick=()=>{world.tourOrbit=world.tourOrbit?0:Math.PI*2;circle.textContent=world.tourOrbit?'停在这里':'环绕一圈'};
 $('#viewpoint').onchange=e=>openStop(Number(e.target.value));$('#viewpoint').value=String(first);openStop(first);
}
function shell(){document.body.classList.remove('options-open');$('#menuToggle').setAttribute('aria-expanded','false');document.body.classList.add('playing');app.innerHTML='<section class="play"><div class="playhead"><h1 id="heading"></h1><div id="progress" class="progress"></div><div id="objective" aria-live="polite"></div><small id="nextChapter"></small><div class="trail-controls"><button id="toMark" type="button" hidden><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8Z"/><path fill="#235142" d="m12 3.5 1.6 3.9 4.1.5-3.1 2.8.9 4.1-3.5-2.2-3.5 2.2.9-4.1-3.1-2.8 4.1-.5Z"/></svg><span>带我去下一步</span></button><button id="trailMap" type="button">探险地图</button><button id="lens" aria-label="切换视角" title="切换视角" type="button"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h4l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/></svg></button></div></div><div class="frame"><div id="board" class="board world"><div id="illustration"></div><div class="stageglass"></div></div></div><div class="subtitle-rail"><nav class="quest-dock" aria-label="探险操作"><div id="label" class="scene-label"></div><div class="tools" id="tools"></div></nav><div id="response" aria-live="polite"></div><section class="talk"><img id="face" class="face" alt=""><div><div class="who" id="who"></div><p class="speech" id="speech" aria-live="polite"></p><p class="hint" id="hint"></p></div><button class="listen" aria-label="再听一次" title="再听一次">◖))</button></section></div></section>';
 board=$('#board');installStick();
 $('#lens').onclick=()=>{
  if(paused||mode!=='walk'||!world)return;
  const name=['跟着走','从侧面看','从高处看'][world.cycleView()];
  feedback(name);
 };
 $('#toMark').onclick=()=>{
  if(paused||mode!=='walk'||!world||world.isNear())return;
  releaseStick();if(world.autoApproach){world.autoApproach=false;world.target=world.destination=null;world.route=[]}
  else world.goToMark();
  updateApproach(world.isNear());
 };
 $('#trailMap').onclick=()=>showJournal(c);$('.listen').onclick=()=>{AudioBook.start();read(spoken)}}
function refreshHeading(){AudioBook.score(c,s);$('#toMark').hidden=true;document.querySelector('.play').dataset.phase=mode;let ch=chapters[c];$('.play').style.setProperty('--accent',ch.color);$('#heading').textContent='第'+numerals[c]+'关 · '+ch.title;$('#progress').innerHTML='<span>探险 '+(s+1)+'/4</span>'+[0,1,2,3].map(i=>'<i class="'+(i<=s?'on':'')+'"></i>').join('');$('#label').innerHTML='<b>✦</b> '+ch.place}
function goal(text){
 $('#objective').textContent=text;
 $('#nextChapter').textContent='';
}
function say(who,line,hint){if(world)world.speakerName=who;const talk=$('.talk');talk.classList.remove('settled');later(()=>{if($('#speech')?.dataset.line===line&&!AudioBook.speaking)talk.classList.add('settled')},Math.max(5800,line.length*260));$('#face').src=item(roleIcon[who]||'dorothy');$('#who').textContent=who;if(roleIcon[who]){const icon=new Image();icon.alt='';icon.src=item(roleIcon[who]);$('#who').prepend(icon)}$('#speech').dataset.line=line;$('#speech').textContent=line;$('#hint').textContent=hint}
function mobileCaption(){
 const el=$('#speech');if(!el?.dataset.line)return;
 let text=el.dataset.line;
 if(innerWidth<=600&&AudioBook.speaking&&!$('.talk').classList.contains('settled')){
  const limit=Math.max(8,Math.floor((innerWidth-105)/17)),parts=[];
  for(const clause of text.match(/[^，。！？；、……]+[，。！？；、……]*|[，。！？；、……]+/g)||[text]){
   for(let i=0;i<clause.length;i+=limit)parts.push(clause.slice(i,i+limit));
  }
  const offset=AudioBook.voiceFraction*text.length;let count=0;
  text=parts.find(part=>(count+=part.length)>offset)||parts.at(-1);
 }
 if(el.textContent!==text)el.textContent=text;
}
setInterval(mobileCaption,120);
function feedback(text){if(!board)return;$('#response')?.replaceChildren();let f=document.createElement('div');f.className='feedback';f.setAttribute('role','status');f.textContent=text;$('#response').append(f);later(()=>f.remove(),1750)}
const clues={
 '0-2':'想想看，哪一样能穿在脚上？','1-1':'树叶沙沙响，咯吱声从树干后面传来。','1-2':'说话时，哪里会一上一下动？',
 '1-3':'狮子有点害怕，怎么邀请他呢？','2-1':'哪样东西又长又结实，能搭到对岸？','2-3':'谁有一双大翅膀，能飞到河中央？',
 '3-0':'谁和稻草人一样，闻不到花香？','3-1':'离开红花，哪儿更安全？','3-2':'要拉车，绳子得系在哪儿？',
 '4-0':'找一找，什么能戴在眼睛上？','4-1':'看看哪里闪着银光。','4-2':'刚刚是谁说怕水？','4-3':'摸摸看，哪只袖子瘪了？',
 '5-0':'什么东西能藏住一个人？','5-1':'还记得谁停下脚，怕踩到小瓢虫吗？','5-3':'找找看，人群里有没有黑色的小耳朵？','6-1':'想想看，上次请飞猴帮忙时，头上戴着什么？'
};
function wrong(b){AudioBook.fx('soft');b?.animate?.([{transform:'translateX(-2px)'},{transform:'translateX(2px)'},{transform:'translateX(0)'}],{duration:160});feedback(clues[c+'-'+s]||chapters[c].steps[s].guide);read(['retry',c+'-'+s+'-hint'])}
function begin(ci,si,phase='walk',arrival=null){if(ci===0&&si===1&&phase==='walk'){si=0;arrival=null}const saved=arrival||(slot.c===ci&&slot.s===si&&slot.phase==='walk'&&phase==='walk'&&slot.travel?.c===ci&&slot.travel?.s===si?slot.travel:null);free(mode==='reward');c=ci;s=si;gold=0;lastTrailCue='';AudioBook.start();AudioBook.setEnabled(!slot.mute);AudioBook.setChapter(c);window.scrollTo(0,0);
 if(phase==='ending'){ending();return}if(phase==='reward'){reward();return}shell();refreshHeading();
 try{world=new OzWorld(board,{navigation:(d,near)=>{const token=c+'-'+s;
 if(s===3&&c!==3&&c!==4&&mode==='walk'&&d>7&&d<13&&lastTrailCue!==token){lastTrailCue=token;const [who,line]=trailLines[c];say(who,line,'沿路继续走，到伙伴身边再交谈。');read('trail-'+c)}
 if(performance.now()-lastTravelWrite>1500){rememberWalk();lastTravelWrite=performance.now()}updateApproach(near)},
 riverStuck:()=>riverRescue?.(),
 encounter:(ci,si)=>{
  if(mode!=='walk'||paused)return;
  if(ci===1&&si===3&&(c<1||c===1&&s<3))return;
  if(ci===c&&si===s){if(world.isNear())world.interact();else world.goToMark();return}
  const peek=encounterPreviews[ci+'-'+si];
  if(peek){say(peek[0],peek[1],'');read('peek-'+ci+'-'+si)}
 },
 pick:name=>{if(mode!=='action'||paused||locked)return false;let match=name;if(c===5&&s===3&&name==='床底')match='人群里';if(c===1&&s===2&&name==='铁皮人')match='下巴';if(c===4&&s===3&&name==='稻草人')match='衣袖';const b=[...document.querySelectorAll('.hot')].find(b=>b.dataset.name===match);if(b)b.click();return !!b},
 brick:i=>{if(mode==='action'&&!locked)document.querySelectorAll('.node')[i]?.dispatchEvent(new Event('footfall'))},
 path:i=>{if(mode!=='action'||paused||locked)return false;const b=document.querySelectorAll('.node')[i];if(b)b.click();return !!b},
 arrive:()=>{if(mode==='walk'&&!paused){slot.learnedInteract=true;action()}},gold:n=>{gold=n;if($('#gold'))$('#gold').textContent='✦ '+n},obstacle:reason=>{if(!$('#response')?.textContent)feedback(reason==='path'?'前面挡住了，点一下小路再试试。':'轻一点！瓷杯挡住了路，绕过去或轻轻跳过。')}});world.walkSpeed=slot.walkSpeed;world.load(c,s);const session=gameSession;world.ready.catch(()=>{if(gameSession===session&&world){world.dispose();world=null;if(mode==='walk')walk()}})}
 catch(error){console.warn('3D unavailable',error.message);world?.dispose();world=null}
 if(phase==='action'){if(world)world.pos.copy(world.mark);action()}else{walk(true);if(world&&saved&&[saved.x,saved.distance,saved.yaw].every(Number.isFinite)){world.pos.set(saved.x,0,world.country.offset-saved.distance);world.angle=saved.yaw;world.country.stream(world.pos.x,world.pos.z);world.place(true);world.follow(0,true)}}}
function walk(initial=false){resetStep();mode='walk';checkpoint('walk');refreshHeading();$('#illustration').innerHTML='';board.classList.remove('phase-done');if(world){world.setWalk(s,initial);world.paused=false}else $('#illustration').innerHTML='<img class="picture" src="'+art(chapters[c].steps[s].art)+'" alt="">';
 const tools=$('#tools');tools.innerHTML='<div class="walkctrl"></div>';const ctrl=$('.walkctrl',tools),dest=locations[c][s];
 const go=button(ctrl,'walkto encounter','',()=>{
  if(!world){slot.learnedInteract=true;action();return}
  if(world.isNear()||world.nearbyEncounter()){world.interact();return}
  world.goToMark();go.blur();
 });
 wayfinding={button:go,first:c===0&&s===0,state:''};
 if(world&&!touchControls()&&(initial||s===0)){
  const hint=document.createElement('small');hint.id='keyHelp';hint.textContent='W ↑ 前进　S ↓ 后退　A D 左右　F 看向目标';
  $('.playhead').append(hint);later(()=>hint.remove(),11000);
 }
 const first=wayfinding.first;if(!first)$('#stick')?.classList.add('learned');
 goal(first?'去床边找托托':c===0&&s===2?'去见北方善女巫，穿上银鞋':c===0&&s===3?'踩响三块黄砖，走向玉米田':'去'+dest+'，'+encounters[c][s]);
 say(s===0?'旁白':'多萝西',s===0?journeys[c]:'往前走，去'+dest+'看看。','');
 if(c===1&&s===1&&world){
  const b=wayfinding.beacon=button($('.play'),'sound-spot','',()=>{
   if(mode!=='walk'||paused||!world)return;
   releaseStick();world.goToMark();b.blur();
  });
  b.setAttribute('aria-label','跟着咯吱声走到大树旁');
  b.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 9q3 3 0 6M19 6q6 6 0 12"/></svg>';
  const st=chapters[c].steps[s];goal('点小喇叭，去大树后找找谁在响');say(st.who,st.line,st.guide);read(['1-1','1-1-hint']);
 }else if(first)read(['walk-0-0',touchControls()?'walk-touch':'walk-keys']);
 else if(s===0)read('walk-'+c+'-0');else{$('.talk').classList.add('settled');spoken=['walk-'+c+'-'+s]}
 updateApproach(!world||world.isNear());
}
function finishTask(sound){if(locked||paused)return;locked=true;AudioBook.stopVoice();AudioBook.fx(sound||'ok');world?.effect();if(c===0&&s===2)world?.wearShoes();board.classList.add('phase-done');let e=epoch;const key=c+'-'+s,reply=replies[key];
 const celebrate=()=>{say(reply[0],reply[1],'');read('reply-'+key)};
 if(reply){
  if(key==='2-0'&&world){
   const landed=()=>{if(world?.lionLeap&&!world.lionLeap.landed)later(landed,90);else celebrate()};later(landed,500);
  }else if(key==='1-0'&&world)later(celebrate,1050);
  else celebrate();
 }
 function advance(){if(e!==epoch)return;if((world?.encore?.kind==='stork'&&world.encore.time<6.75)||(world?.rescue&&c===3&&s===0&&world.rescue.time<6.55)||(world?.lionLeap&&!world.lionLeap.landed)||(world?.searchTin&&!world.searchTin.done)||(world?.strawLift&&world.strawLift.time<4.5)||(reply&&AudioBook.speaking)){later(advance,150);return}board.classList.remove('phase-done');if(s===3){slot.best=Math.max(slot.best,c+1);reward()}else if(c===5&&s===2&&world?.plazaBalloon){offerBalloon()}else {s++;walk()}}later(advance,Math.max(reply?Math.max(2800,reply[1].length*125):0,world&&c===2&&s===0?11000:world&&c===1&&s===0?5700:world&&c===1&&s===1?3900:world&&c===1&&s===2?4600:world&&c===3&&s===0?6750:world&&c===3&&s===1?2350:world&&c===5&&s===0?2000:world&&c===5&&s===1?2200:world&&c===2&&s===2?5600:world&&c===0&&s===2?2250:c===2&&s===3?6850:c===5&&s===3?4300:(c===4&&s===2||c===2&&s===1)?1650:950))}
function offerBalloon(){
 const tools=$('#tools');mode='balloon';$('.talk').classList.add('settled');tools.replaceChildren();
 const next=()=>{s++;walk()};
 button(tools,'encounter','坐气球试飞',()=>{
  if(world.boardBalloon(next)){
   tools.replaceChildren();const land=button(tools,'encounter','返回广场',()=>{world.landBalloon();land.disabled=true;land.textContent='正在降落'});
   feedback('拖动画面，看看四周');
  }
 });
 button(tools,'quiet','去找托托 →',next);
}
function stageArt(key){$('#illustration').innerHTML='<img class="picture zoom" src="'+art(key)+'" alt="'+chapters[c].place+'场景特写">'}
const encounterPreviews={"0-2": ["北方善女巫", "小姑娘，先照顾好托托。等你准备好了，我会告诉你回家的线索。"], "1-0": ["稻草人", "你好！我在玉米田里。等你走到这里，能和我聊聊天吗？"], "1-1": ["铁皮人", "吱呀……我在树旁边。我的关节生锈了，需要一点油。"], "1-2": ["铁皮人", "这是一壶润滑油。我生锈的下巴正需要它。"], "1-3": ["胆小狮", "你们好！别被我的吼声吓到，其实我也有点怕。"], "2-1": ["稻草人", "前面的水很深。等伙伴们到齐了，我们一起想个办法。"], "3-2": ["田鼠女王", "这是拉东西的小木车。小小的力气合起来，也能帮大忙。"], "4-1": ["多萝西", "这地方有银色的光。先和伙伴们一起走，别走散了。"], "4-2": ["西方女巫", "谁在碰我的水桶？我最讨厌水！"], "5-0": ["奥兹", "屏风后面有声音。等到了这里，记得仔细听一听。"], "5-2": ["奥兹", "这是一只热气球。等我们准备好，再一起试着飞。"], "6-3": ["多萝西", "这双银鞋一直陪着我。它会知道回家的路吗？"]};
const pictureCell={'大树':0,'树后':0,'河水':1,'云朵':2,'草地':3,'草丛':3,'树冠':4,'树根':5,'花朵':6,'花丛':6,'田鼠':7,'白鹳':8,'托托':9,'木车':10,'铜锅':11,'窗户':12,'窗台':12,'吊篮':13,'屋顶':14,'人群里':15};
function stampIcon(n){
 return `<span aria-hidden="true" class="spot-art" style="background-image:url('${art('oz-choices')}');background-position:${(n%4)*100/3}% ${Math.floor(n/4)*100/3}%"></span>`;
}
const drawnItems={
 '衣袖':'<path fill="#458db5" d="M5 23Q5 4 24 8L56 36 37 56Z"/><path fill="#224769" d="m32 51 19-20 7 6-20 21Z"/><path fill="#f3bf51" d="m14 27 8-9 9 8-8 9Z"/>',
 '屏风':'<path fill="#177460" d="M5 12 22 6 42 12 59 6V52L42 58 22 52 5 58Z"/><path d="M22 6V52M42 12V58"/><path fill="#ffcb64" d="M32 19 38 31 32 42 26 31Z"/>',
 '石柱':'<path fill="#f1dfbd" d="M17 13H47V52H17Z"/><path d="M25 18V49M33 18V49M40 18V49"/><path fill="#d7ae71" d="M10 6H54V15H10ZM10 51H54V59H10Z"/>',
 '地砖':'<path fill="#76a8aa" d="M3 32 32 12 61 32V39L32 57 3 39Z"/><path fill="#c5e3d4" d="M3 32 32 12 61 32 32 51Z"/><path d="M17 22 46 42M17 42 46 22"/>'
};
function choiceIcon(label){
 if(label==='女巫')return '<span class="spot-art witch-face" style="background-image:url('+art('oz-chapters-1')+')"></span>';
 if(label in pictureCell)return stampIcon(pictureCell[label]);
 if(drawnItems[label])return '<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#805631" stroke-width="2.3" stroke-linejoin="round">'+drawnItems[label]+'</svg>';
 const key={'草帽':'cap','女巫':'witch','银鞋':'shoes','稻草人':'scare','铁皮人':'tin','下巴':'tin'}[label];
 return key?img(key):label
}
function spot(cls,label,x,y,fn){const b=button($('#tools'),cls,choiceIcon(label),fn);b.setAttribute('aria-label',label);b.dataset.name=label;return b}
function rack(){let r=document.createElement('div');r.className='rack';$('#tools').append(r);return r}
function action(roared=false){resetStep();delete $('.play').dataset.approach;mode='action';checkpoint('action');refreshHeading();board.classList.remove('phase-done');$('#tools').innerHTML='';let st=chapters[c].steps[s],q=st.puzzle;if(!roared)world?.action(s);
 if(c===1&&s===3&&!roared){
  locked=true;goal('听！谁在林子里？');say('胆小狮','嗷呜……','');
  if(world)world.roarAt=world.elapsed;AudioBook.roar();
  later(()=>action(true),1320);return;
 }
 const zoomed=!world;if(zoomed)stageArt(st.art);else $('#illustration').innerHTML='';
 if(world&&c===1&&s===1){
  goal('绕到树后，看看是谁在响');say('','咯吱，咯吱……','');finishTask('soft');return
 }
 if(q.kind==='pickup'){
  goal('抱好托托，小屋就要起飞了');
  const next=()=>{s=1;action()};
  const found=chapters[0].steps[1];say(found.who,found.line,'');read('0-1');AudioBook.fx('bark');
  const afterLift=()=>{const voiceEnd=performance.now()+4200;function advance(){if(AudioBook.speaking&&performance.now()<voiceEnd)later(advance,140);else next()}advance()};
  if(world)world.pickUpToto(afterLift);else later(afterLift,2350);
  return;
 }
 if(q.kind==='flight'){
  goal('点云里的星星，带小屋飞过去');
  if(world){ride('flight',st.sound);return}
  say(st.who,'小屋飞进了云里。沿着星星走！','依次点亮三颗星。');read('flight');
  const row=rack();for(let i=0;i<3;i++){const b=button(row,'steer','✦ '+(i+1),()=>{b.disabled=true;AudioBook.fx('silver');if(i===2)finishTask(st.sound);else row.children[i+1].disabled=false});b.disabled=i>0}
  return;
 }
 goal(st.guide);
 if(q.kind!=='raft'){
  say(st.who,st.line,st.guide);read(q.kind==='gesture'||q.kind==='heels'?[c+'-'+s]:[c+'-'+s,c+'-'+s+'-hint']);
 }
 const ok=()=>{if(world&&q.kind==='gesture'&&c===3&&s===3){if(mode!=='ride')ride('cart',st.sound)}else finishTask(st.sound)};
 if(q.kind==='raft'){
  const show=(who,line,id)=>{
   const hint={'river-plan':'点木头，排成木筏','raft-rope':'点绳子，绑紧木头','raft-board':'点脚印，上木筏','river-crossing':'看，稻草人正在撑船'}[id]||st.guide;
   goal(hint);say(who,line,hint);read(id);
  };
  let assembly=0;
  const advance=()=>{
   assembly++;if(world)world.raftStep=assembly;
   $('#tools').replaceChildren();
   const n=assembly;
   if(n===1){show('铁皮人','把木头并在一起，再用绳子绑紧。','raft-rope');button(rack(),'card',img('rope'),advance)}
   else if(n===2){show('多萝西','木筏扎好了！大家坐稳，一起渡河。','raft-board');button(rack(),'card','<span aria-hidden="true" style="font-size:40px">👣</span><span class="sr">坐上木筏</span>',advance)}
   else{if(world){world.riverSailing=true;world.strandedTime=0}else later(()=>riverRescue?.(),4700);show('旁白','木筏漂到河中央，稻草人用长篙撑着船。','river-crossing')}
  };
  show('铁皮人','过了木桥，又是一条大河。帮我准备木头，我们扎一只木筏吧！','river-plan');
  button(rack(),'card',img('logs')+'<span class="sr">准备木头</span>',advance);
  riverRescue=()=>{riverRescue=null;show(st.who,st.line,'2-3');$('#tools').replaceChildren();
   const choices=rack();
   [['mouse','田鼠'],['feather','白鹳'],['paw','托托']].forEach(([ico,name],i)=>button(choices,'card',stampIcon(i+7)+'<span class="sr">'+name+'</span>',()=>i===1?ok():wrong()));
  };
 }
 else if(q.kind==='pick'){let r=rack();q.choices.forEach(([ico,label],i)=>{let b=button(r,'card',img(ico)+'<span class="sr">'+label+'</span>',()=>i===q.answer?ok():wrong(b))})}
 else if(q.kind==='find'){let pins=q.spots.map(([name,x,y],i)=>spot('hot',name,x,y,()=>{if(i===q.answer){ok()}else wrong()}))
  if(c===1&&s===1){
   function listen(){
    if(locked)return;
    if(!AudioBook.speaking){
     AudioBook.jointCreak(0);
     pins[q.answer].classList.add('sounding');later(()=>pins[q.answer].classList.remove('sounding'),850);
    }
    later(listen,AudioBook.speaking?450:3000)
   }
   later(listen,560);
  }
 }
 else if(q.kind==='link'){let src=button($('#tools'),'card source',(q.item==='mouse'?stampIcon(7):img(q.item))+'<span class="sr">'+q.label+'</span>',()=>{selected=true;src.classList.add('selected');src.setAttribute('aria-pressed','true')});src.setAttribute('aria-pressed','false');
 function deliver(i){if(!selected){feedback('先拿起'+q.label+'吧。');AudioBook.fx('soft');return}if(i===q.answer)ok();else wrong()}
 let pins=q.spots.map(([name,x,y],i)=>{let b=spot('hot',name,x,y,()=>deliver(i));b.dataset.drop=i;if(world&&c===1&&s===2)b.hidden=true;return b});
 let ghost=null,activePointer=null;const dragEvents=new AbortController();
 function endDrag(){ghost?.remove();ghost=null;activePointer=null}
 function move(e){if(ghost&&e.pointerId===activePointer){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'}}
 src.ondragstart=e=>e.preventDefault();src.onpointerdown=e=>{if(locked||activePointer!==null)return;e.preventDefault();activePointer=e.pointerId;selected=true;src.classList.add('selected');src.setAttribute('aria-pressed','true');ghost=src.firstElementChild.cloneNode(true);ghost.classList.add('ghost');document.body.append(ghost);move(e)};
 const opts={capture:true,signal:dragEvents.signal};
 document.addEventListener('pointermove',move,opts);
 document.addEventListener('pointerup',e=>{if(e.pointerId!==activePointer)return;endDrag();const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');
  if(dest)deliver(+dest.dataset.drop);else if(world){const target=world.recipientAt(e.clientX,e.clientY),index=q.spots.findIndex(([name])=>name===target);if(index>=0)deliver(index)}
 },opts);
 document.addEventListener('pointercancel',e=>{if(e.pointerId===activePointer)endDrag()},opts);
 taskCleanup=()=>{endDrag();dragEvents.abort()}
 }
 else if(q.kind==='path'){
  let next=0;const road=Boolean(world&&c===0&&s===3);
  const nodes=q.spots.map(([x,y],i)=>{
   const b=spot('node '+q.style+(i===0?' next':''),String(i+1),x,y,()=>{
    if(locked||i!==next)return;if(road)world.walkToBrick(i);else advance(i);
   });if(road)b.addEventListener('footfall',()=>advance(i));return b;
  });
  function advance(i){if(locked||i!==next)return;
   nodes[i].classList.remove('next');nodes[i].classList.add('done');nodes[i].textContent='✓';world?.moveStep(i);
   if(road)AudioBook.brickNote(i);else AudioBook.fx(st.sound);
   if(++next===3)ok();else nodes[next].classList.add('next');
  }
 }
 else if(q.kind==='gesture'){
  const duration=c===1?1950:c===2?1400:2200;let elapsed=0,last=performance.now(),frame=0;
  function play(now){if(!paused&&!document.hidden)elapsed+=Math.min(80,now-last);last=now;
   world?.interactProgress(Math.min(1,elapsed/duration));
   if(elapsed<duration||AudioBook.speaking){frame=requestAnimationFrame(play);return}ok();
  }
  frame=requestAnimationFrame(play);taskCleanup=()=>cancelAnimationFrame(frame);
 }
 else if(q.kind==='farewell'){let r=rack(),seen=new Set();goodbyes.forEach(([name,line,ico],i)=>{let b=button(r,'card',img(ico)+'<span class="sr">'+name+'</span>',()=>{if(locked||b.disabled||seen.has(i))return;seen.add(i);b.disabled=true;if(world){world.gestureTime=2.6;world.farewell={index:i+2,time:0}}b.classList.add('done');say(name,line,seen.size===3?'最后一次拥抱。':'还有伙伴想和你说话。');activeFarewell=i;spoken=['farewell-'+i];
 if(seen.size===3){r.querySelectorAll('button').forEach(x=>x.remove());const go=button(r,'primary','抱紧托托 →',ok);go.focus()}
 AudioBook.speak(spoken);})})}
 else if(q.kind==='heels'){
  const shoe=button($('#tools'),'card heel',img('shoes')+'<span class="sr">点一下银鞋回家</span>',()=>{
   if(locked||shoe.disabled)return;
   shoe.disabled=true;
   function chime(n){
    if(world)world.gestureTime=.46;
    shoe.animate([{transform:'scale(1)'},{transform:'scale(1.12) rotate(-6deg)'},{transform:'scale(1)'}],{duration:430});
    if(n===3){
     AudioBook.fx('silver');
     if(!world){ok();return}
     const flash=document.createElement('div');flash.className='home-glow';board.append(flash);
     later(()=>{world.homeAtDusk();$('#tools').replaceChildren();$('.playhead').style.visibility='hidden';goal('到家啦！')},580);
     later(()=>flash.remove(),1600);later(ok,4120);return
    }
    AudioBook.fx('silver');later(()=>chime(n+1),640);
   }
   chime(1);
  });
 }
}
function ride(kind,sound){
 if(paused||locked||!world)return;mode='ride';document.querySelector('.play').dataset.phase=mode;cancelAnimationFrame(ticker);taskCleanup();AudioBook.stopVoice();let air=kind==='flight';$('#tools').innerHTML='<div class="count" id="caught">✦ 0 / 3</div><div class="rack flightctrl" data-caught="0"></div>';
 let ctrl=$('.flightctrl');if(!air)['左','中','右'].forEach((label,i)=>button(ctrl,'steer',label,()=>world.steer(i-1)));
 say(air?'多萝西':'田鼠女王',air?'哇，我们飞到云上了！看，云缝里的金光给我们指路呢。':'绳子系牢了。你来带路，我们把狮子拉到绿草地！',air?'点一下云里的星星。':'点左、中、右，穿过三个发光的路标。');
 read(air?'flight':'haul');world.startRide(kind,n=>{ctrl.dataset.caught=n;$('#caught').textContent='✦ '+n+' / 3'},()=>{mode='action';finishTask(sound)})
}
function clampPercent(x){return Math.max(8,Math.min(92,x))}
const memoryThemes=['踏上黄砖路','我们结伴走','一起想办法','小小的力气','把朋友找回来','心愿在身边','银鞋带我回家'];

function restPage(index, label, title, description, actions) {
 const path=index===6?'assets/home-embrace.webp':'assets/keepsake-'+index+'.webp';
 const image=typeof OFFLINE==='undefined'?path:OFFLINE[path];
 return `<section class="chapter-rest rest-${index}" aria-labelledby="rest-title">
  <div class="rest-inner">
   <figure class="memory-object"><img src="${image}" alt="${index===6?'夕阳下，艾姆婶婶紧紧抱住多萝西，托托也扑了过来':chapters[index].keepsake}"></figure>
   <div class="rest-copy"><div class="rest-label">${label}</div>
    <h1 id="rest-title">${title}</h1><p>${description}</p>
    <div class="rest-actions">${actions}</div>
   </div>
  </div>
 </section>`;
}
// This is a story atlas. Project walked distance onto the painted landmarks,
// including the return to the Emerald City after visiting the west.
const waypoints=[[4.2,12,26],[5.6,12,16],[45,20,29],[65,24,36],[86,30,28],[121,41,22],[141,44,21],[161,49,22],[194.5,55,19],[233,58,20],[239,64,20],[246,69,19],[266,65,32],[274,68,32],[281,72,33],[293,78,27],[313,83,30],[333,91,32],[353,90,44],[389,49,70],[417,55,63],[430,82,62],[433,84,59],[449,76,67],[485,47,64],[505,50,68],[525,60,52],[545,62,58],[581,38,73],[601,32,74],[621,27,75],[641,15,71]];
const chapterDistances=[[4.2,5.6,45,65],[86,121,141,161],[194.5,233,239,274],[293,313,333,353],[389,430,433,449],[485,505,525,545],[581,601,621,641]];
function atlasPin(){
 const live=mode!=='cover'&&mode!=='ending',ci=live?c:slot.c,si=live?s:slot.s;
 let d=chapterDistances[ci][si];
 if(mode==='walk'&&world)d=travelPoint().distance;
 else if(!live&&slot.phase==='walk'&&slot.travel?.c===ci&&slot.travel.s===si)d=slot.travel.distance;
 else if(world?.riverSailing&&world.stranded&&ci===2&&si===3)d=world.country.offset-world.stranded.raft.position.z;
 const end=waypoints.findIndex(([n])=>n>=d);
 if(end<=0)return waypoints[end===0?0:waypoints.length-1].slice(1);
 const [a,x,y]=waypoints[end-1],[b,u,v]=waypoints[end],t=(d-a)/(b-a);
 return [x+(u-x)*t,y+(v-y)*t]
}
const atlasPlaces=['风起小屋','玉米田','蓝松峡谷','红花田','西方城堡','翡翠城','日落归家'];
function routeMap(chosen){
 const [px,py]=atlasPin();
 const stops=[[14,33],[36,33],[62,40],[88,39],[79,78],[47,82],[17,83]].map(([x,y],i)=>
  `<button type="button" data-j="${i}" class="place-mark ${i<slot.best?'visited':''}" style="left:${x}%;top:${y}%" aria-pressed="${i===chosen}" aria-label="第${numerals[i]}关 ${shortTitles[i]}">${i<slot.best?'★ ':''}${i+1} ${atlasPlaces[i]}</button>`).join('');
 return `<div class="oz-map"><img class="map-land" src="${art('oz-atlas')}" alt="从堪萨斯小屋出发，穿过玉米田、峡谷和花海，前往西方城堡与翡翠城，最后回家">${stops}<span class="player-pin" role="img" aria-label="多萝西在这里" style="left:${px}%;top:${py}%"><img src="${item('dorothy')}" alt=""></span></div>`
}
function companionMap(){
 const names=['稻草人','铁皮人','胆小狮'],places=['玉米田边','林间小路','森林出口'];
 return '<div class="map-companions">'+names.map((name,i)=>{
  const met=slot.best>=2||slot.c===1&&slot.s>[0,2,3][i];
  const now=slot.c===1&&[0,1,3][i]===(slot.s===2?1:slot.s)&&mode!=='reward';
  return '<div class="'+(met?'met':now?'here':'ahead')+'">'+(medal(['scare','tin','lion'][i]))+'<span><b>'+name+'</b><small>'+places[i]+' · '+(met?'已同行':now?'在这里':'待相遇')+'</small></span></div>';
 }).join('')+'</div>';
}
function chapterTiles(finished=-1){
 return '<div class="chapter-tiles">'+chapters.map(({title},i)=>{
  const lit=i<slot.best,active=i===finished,upcoming=i===slot.best;
  const state=lit?'已点亮':upcoming?'下一关':'未到达';
  return `<button type="button" class="chapter-tile ${lit?'lit':'dim'}${active?' just-lit':''}" data-ch="${i}" aria-label="第${numerals[i]}关 ${title}，${state}" ${!lit&&!upcoming?'disabled':''}>
   <span class="tile-window"><span class="tile-scene" style="background-image:url('${art('oz-chapters-'+(i>>2))}');background-position:${i%2*100}% ${i%4>1?100:0}%"></span></span>
   <span class="tile-name"><em>${i+1}</em>${title}</span>${lit?'<span class="lit-star" aria-hidden="true">★</span>':''}</button>`
 }).join('')+'</div>'
}
const nextRiddles=['玉米田里的帽子，怎么自己动起来了？','害怕的时候，也能保护朋友吗？','这么红的花，闻起来会怎样？','是谁在翡翠城里等我们？','奥兹真的会魔法吗？','还有什么，能带多萝西飞回家？','一路走来，谁最先发现了自己的本领？'];
function reward(){
 if(world)slot.departure=travelPoint();
 resetStep();mode='reward';checkpoint('reward');if(world)world.paused=true;
 document.body.classList.remove('playing');if(board)board.closest('.play')?.classList.add('at-rest');
 const page=document.createElement('section');page.className='route-rest';
 page.innerHTML=`<div class="chapter-panel">
  <header><h1>${c===6?'七关都点亮了！':'第'+numerals[c]+'关完成！'}</h1><span>已点亮　<b>${slot.best}</b> / 7</span></header>
  ${chapterTiles(c)}
  <div class="pass-footer"><div><p>${chapters[c].end}</p><p class="riddle">${nextRiddles[c]}</p></div><button class="primary" id="next">${c===6?'回到家了':'下一关 · '+shortTitles[c+1]}　→</button></div>
 </div>`;
 if(!world)app.replaceChildren();app.append(page);
 AudioBook.fx('award');read(c+'-end');
 $('#next').onclick=()=>c===6?ending():begin(c+1,0,'walk',slot.departure?.c===c?slot.departure:null);
 page.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{
  const n=+b.dataset.ch;
  if(n===c+1)$('#next').click();
  else if(n===c)read(c+'-end');
  else if(n<slot.best)begin(n,0)
 });
}
function ending(){
 document.body.classList.remove('playing');free(mode==='reward');mode='ending';c=6;s=3;slot.best=7;checkpoint('ending');AudioBook.setChapter(6);
 app.innerHTML=restPage(6,'七关完成　·　黄砖路尽头','欢迎回家','“艾姆婶婶，我回来了！”多萝西一头扑进婶婶怀里。托托也摇着尾巴，挤进了这个大大的拥抱。',
  '<button class="rest-next" id="memories">查看探险地图</button><button id="homeward">走进家门</button><button id="again">再走一次</button>');
 read('homecoming');$('#memories').onclick=()=>showJournal();$('#homeward').onclick=()=>scenicWalk(9);$('#again').onclick=()=>begin(0,0);
}
function showJournal(index){
 if(!journal.open){releaseStick();paused=true;if(world){world.paused=true;world.keys.clear()}AudioBook.pause();journal.showModal()}
 const chosen=Number.isInteger(index)?index:(mode==='cover'?slot.c:c);
 const ch=chapters[chosen],body=$('#journalBody');
 const here=mode==='cover'?slot.c:c,step=mode==='cover'?slot.s:s;
 const present=chosen===here;
 const preview=present&&chosen===4&&step===0?7:present&&chosen===4&&step===2?10:present&&chosen===6&&step===0?8:present&&chosen===5&&step<2?9:chosen;
 const landmarks=['农舍与风车','玉米田旁的林间小屋','独木桥与大河','红花田','西方城堡','热气球广场','日落时的家','翡翠城门','南方瓷器城','翡翠宫殿','西方城堡的厨房'];
 body.innerHTML=`<div class="journalhead"><h2>探险地图</h2><span>已点亮　${slot.best} / 7</span><button class="close" aria-label="收起地图">×</button></div>
 <div class="map-layout">${routeMap(chosen)}<div class="map-copy">
 <figure><img src="${art('landmark-'+preview)}" alt="${landmarks[preview]}实机场景"><figcaption>${landmarks[preview]}</figcaption></figure>
 <h3>第${numerals[chosen]}关 · ${shortTitles[chosen]}</h3>
 <p>${present&&['walk','action','ride'].includes(mode)?'现在去'+locations[here][step]+'，'+encounters[here][step]+'。':chosen<slot.best?'已点亮 · '+ch.keepsake:journeys[chosen]}</p>
 ${chosen===1?companionMap():''}<div class="map-buttons"></div></div></div>`;
 const buttons=$('.map-buttons',body);
 $('.close',journal).onclick=()=>journal.close();body.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>showJournal(+b.dataset.j));
 if(chosen===c&&mode==='walk'&&world)button(buttons,'primary','带我去这里',()=>{journal.close();world.goToMark()});
 if(chosen<slot.best)button(buttons,'quiet','重游这一关 →',()=>{journal.close();begin(chosen,0)});
}
journal.onclose=()=>{paused=false;if(world)world.paused=mode==='reward';if(mode!=='cover'){AudioBook.setChapter(c);if(mode==='action'||mode==='ride')read(spoken)}};
$('#atlas').onclick=()=>showJournal();$('#home').onclick=()=>{rememberWalk();cover()};function enableSound(){
 slot.mute=false;AudioBook.setEnabled(true);AudioBook.setChapter(mode==='cover'?0:c);AudioBook.fx('silver');
 if(['walk','action','ride'].includes(mode)&&spoken?.length)read(spoken);
 soundLabel();write();
}
$('#musicSwitch').onclick=()=>{slot.music=!slot.music;AudioBook.setMusic(slot.music);soundLabel();write()};
$('#sound').onclick=()=>{if(slot.mute||!AudioBook.ready){enableSound();return}slot.mute=true;AudioBook.setEnabled(false);soundLabel();write()};
$('#enableSound').onclick=enableSound;
document.addEventListener('ozsoundstate',soundLabel);
document.addEventListener('ozvoiceerror',()=>feedback('语音加载失败，可在菜单里重听对白。'));
soundLabel();cover();

function closeGameMenu(){document.body.classList.remove('options-open');$('#menuToggle').setAttribute('aria-expanded','false')}
$('#menuToggle').onclick=()=>{releaseStick();const help=$('#menuGuide');help.hidden=!['action','ride'].includes(mode);help.textContent='怎么玩';const open=document.body.classList.toggle('options-open');$('#menuToggle').setAttribute('aria-expanded',String(open))};
$('#menuHome').onclick=()=>{closeGameMenu();$('#home').click()};
$('#gameMenu').addEventListener('click',e=>{if(e.target.closest('button'))closeGameMenu()});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.bar'))closeGameMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeGameMenu()});
const fullscreenButton=$('#fsToggle');
if(!document.fullscreenEnabled)fullscreenButton.hidden=true;
fullscreenButton.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
document.addEventListener('fullscreenchange',()=>{fullscreenButton.textContent=document.fullscreenElement?'退出全屏':'进入全屏'});

$('#menuGuide').onclick=()=>{
 if(mode==='action'||mode==='ride'){const text=$('#hint')?.textContent;if(text)feedback(text);if(mode==='action'&&!['pickup','heels'].includes(chapters[c].steps[s].puzzle.kind))read(c+'-'+s+'-hint')}
};
$('#menuRepeat').onclick=()=>{
 const line=$('#speech')?.dataset.line;
 if(line)say($('#who').textContent,line,$('#hint').textContent);
 $('.listen')?.click();
};

if(location.hash==='#poppy')scenicWalk(10);

if(location.hash==='#flowerfield')scenicWalk(4);

if(location.hash==='#bedroom')scenicWalk(11);

if(location.hash==='#balloon')scenicWalk(7);

if(location.hash==='#emerald')scenicWalk(12);
if(location.hash==='#farm')scenicWalk(13);
