'use strict'
const $=id=>document.getElementById(id)
const view=$('picture'),scene=new Projection(view),fileWall=new Drawers()
let wing=null
const deck=new Audio(),warmup=new Audio(),connected=location.origin==='http://127.0.0.1:3333',fullLength=8040
const states={intro:'Testimony',outro:'Transition',hold:'Interval',song:'Recording'}
// A scene starts with the Handler's testimony. Existing song links skip it.
const params=new URLSearchParams(location.search)
const cuePhase=params.has('scene')?'intro':'song'
const fragment=(params.get('scene')??params.get('fragment'))?.toLowerCase()
const admission=Math.max(0,BOOK.findIndex(o=>o.phase===cuePhase&&(o.key==='E'?'whiteout':o.key)===fragment))
let idx=admission,started=false,playing=false,pausedAtGate=false,output=null,srcReady=false,scanning=false,runId=0,first=true,lastFrame=0,lastHud=0,lastTouch=0,tipTimer=0,lastFlag='',busy=false
let camera=null,delay=[],capTimer=0,standby=false
let continuous=true
let buffering=false,bufferTimer=0,retryAt=null
function buffer(active){
 if(buffering===active)return
 buffering=active;clearTimeout(bufferTimer)
 if(active){
  scene.video.pause()
  bufferTimer=setTimeout(()=>{if(buffering)$('loading').hidden=false},400)
 }else $('loading').hidden=true
}
const running=()=>playing&&!buffering&&!deck.paused&&!deck.seeking&&deck.readyState>=2
const info=()=>BOOK[idx],at=()=>limit((deck.currentTime||0)-(continuous?info().start:0),0,info().dur)
const straight=()=>!$('separate').checked&&!$('manual').checked&&!$('waitEncore').checked
const msg=(s,ms=4000)=>{$('alert').textContent=s;$('alert').hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('alert').hidden=true,ms)}
const poster=()=>!$('entry').hidden
const nowText=()=>stamp(info().start+at())
if(admission){
 const song=BOOK[admission]
 const act=song.key==='E'?'Encore':'Act '+song.act
 const part=song.key==='E'?act:act+' / Fragment '+song.key
 $('overview').hidden=true
 $('selection').hidden=$('beginning').hidden=false
 $('selectionMeta').textContent=part+'  ·  '+(song.phase==='intro'?'Full scene':stamp(song.dur).slice(3))
 $('selectionTitle').textContent=song.title
 document.querySelector('#entry .z').textContent=act+' / '+acts[song.act]
 $('enter').setAttribute('aria-describedby','selectionMeta selectionTitle')
 document.title=song.title+' • '+part+' / ANAMNESIS Live'
}
function options(){
 let parse=el=>$(el).value.split(',').map(s=>s.trim().slice(0,19)).filter(Boolean)
 let old=delay.findLast(row=>row.clock<performance.now()-3000)
 return {names:parse('names'),place:$('place').value.toUpperCase().trim(),answers:parse('answers'),lines:$('lines').checked,feed:old&&performance.now()-old.clock<3600?old.node:null}
}
function cameraOff(){
 camera?.srcObject?.getTracks().forEach(t=>t.stop());camera=null;clearInterval(capTimer);delay=[]
 $('cam').textContent='Enable camera';$('camnote').textContent=''
}
$('cam').onclick=async()=>{
 if(camera){cameraOff();return}
 try{
  let stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:360},audio:false})
  camera=document.createElement('video');camera.srcObject=stream;camera.muted=true;camera.playsInline=true
  await camera.play();$('cam').textContent='Disable camera';$('camnote').textContent='Camera active. Output only in songs 04 and 16.'
  capTimer=setInterval(()=>{
   if(!camera||camera.readyState<2||!started||!['04','16'].includes(info().key)){delay=[];return}
   const v=delay.length>32?delay.shift().node:document.createElement('canvas')
   v.width=640;v.height=360;v.getContext('2d').drawImage(camera,0,0,640,360)
   delay.push({node:v,clock:performance.now()})
  },100)
 }catch(e){cameraOff();$('camnote').textContent='Camera unavailable. Using the built-in scenes.'}
}
function relay(force=false){
 if(!connected)return
 let o=info(),t=at(),payload={key:o.key,phase:o.phase,t,dur:o.dur,playing:started&&running(),...phone(o,t)}
 let flag=[o.key,o.phase,payload.playing,payload.buzz,payload.face].join('/')
 if(!force&&flag===lastFlag||busy)return
 lastFlag=flag;busy=true
 fetch('/cue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 .then(r=>$('relay').textContent=r.ok?'Witness relay connected. Open /booth on the show PC for cards and QR.':'Witness relay unavailable.')
 .catch(()=>$('relay').textContent='Phone link lost. Projection playback continues.').finally(()=>busy=false)
}
if(connected)setInterval(()=>relay(true),420)
$('relay').textContent=connected?'Contacting the Witness relay…':'Web edition. The optional phone relay runs only with the local touring kit. The visual cues in 21 and 25 play here.'
function showUI(){
 lastTouch=performance.now();document.body.classList.remove('quiet')
}
function closePanel(){
 $('drawer').hidden=true;showUI()
}
function panel(kind){
 if(!$('drawer').hidden&&!$(kind).hidden){closePanel();return}
 $('drawer').hidden=false
 $('order').hidden=kind!=='order';$('desk').hidden=kind!=='desk'
 document.querySelectorAll('.mhead button').forEach(e=>e.classList.toggle('on',e.hasAttribute('data-'+kind)))
 showUI();hud()
 if(kind==='order')document.querySelector('.piece.active')?.scrollIntoView({block:'nearest'})
}
for(let el of document.querySelectorAll('[data-order]'))el.onclick=()=>panel('order')
for(let el of document.querySelectorAll('[data-desk]'))el.onclick=()=>panel('desk')
$('close').onclick=closePanel
let aName
BOOK.forEach((o,i)=>{
 if(o.phase!=='intro'&&o.phase!=='hold')return
 if(o.act!==aName){
  aName=o.act;let el=document.createElement('div');el.className='ph';el.textContent=(['Interval','Encore'].includes(o.act)?o.act:'Act '+o.act)+'   /   '+acts[o.act]
  $('lineup').appendChild(el)
 }
 let piece=document.createElement('div');piece.className='piece';piece.dataset.key=o.key
 let who=o.key==='break'?'Ⅱ':o.key==='E'?'✦':o.key
 piece.innerHTML='<button><strong>'+who+'</strong>'+o.title+'</button>'
 piece.firstChild.onclick=()=>{go(i,0,true);closePanel()}
 if(o.phase==='intro'){
  let song=document.createElement('button');song.className='song';song.title='Play the recording'
  song.innerHTML='<svg><use href="#play"/></svg>'+stamp(BOOK[i+1].dur).slice(3)
  song.onclick=()=>{go(i+1,0,true);closePanel()};piece.appendChild(song)
 }
 $('lineup').appendChild(piece)
 const tick=document.createElement('i');tick.style.left=o.start/fullLength*100+'%';$('ticks').appendChild(tick)
})
function display(){
 $('entry').hidden=true;$('transport').hidden=false;$('finish').hidden=true;started=true
}
async function sound(){
 const token=++runId;playing=true;pausedAtGate=false
 buffer(true)
 try{await deck.play();if(token!==runId)return;buffer(false)}
 catch(e){
  if(token!==runId)return
  if(deck.error){audioFailed();return}
  pause()
  msg(e.name==='NotAllowedError'?'Press Play to continue the show.':'Playback interrupted. Press Play to retry.',7500)
 }
 hud();relay()
}
function pause(){
 ++runId;playing=false;buffer(false);deck.pause();scene.video.pause();hud();showUI();relay()
}
function go(i,t=0,play=true,gate=false){
 if(i<0)i=0
 if(i>=BOOK.length){end();return}
 display();idx=i;runId++;let o=info();deck.pause();scene.video.pause();buffer(false);playing=false;first=false;pausedAtGate=gate
 $('alert').hidden=true;retryAt=null
 continuous=straight()
 const file=new URL(continuous?'audio/House.m4a':o.file,document.baseURI).href
 if(deck.src!==file||deck.error){
  deck.src=file;deck.load()
 }
 const offset=limit(t,0,o.dur-.01)
 deck.currentTime=(continuous?o.start:0)+offset
 scene.beam.prepare(o.shots.findLast(shot=>shot.at<=offset)?.pic)
 if(!continuous&&BOOK[i+1]){warmup.preload='auto';warmup.src=BOOK[i+1].file}
 if(play)sound()
 if(!play)showUI()
 hud();lastFrame=0;relay()
}
function needsGo(i,entering=false){
 const cue=BOOK[i]
 return $('manual').checked&&cue?.phase==='song'||$('waitEncore').checked&&cue?.key==='E'&&(entering||cue.phase==='intro')
}
function begin(){
 const gate=needsGo(admission,true)
 go(admission,0,!gate,gate)
 if(gate)msg('Awaiting GO. Press Play or Enter to start the recording.',6500)
}
function toggle(){
 if(!started){begin();return}
 if(playing)pause()
 else if(deck.error||retryAt!==null)go(idx,retryAt??at(),true)
 else{$('alert').hidden=true;sound()}
}
function next(){
 let i=idx+1
 if(BOOK[i]?.phase==='hold'&&$('skipBreak').checked)i++
 let gate=needsGo(i)
 go(i,0,!gate,gate)
}
function follow(){
 if(!started||!playing||!continuous||deck.seeking||deck.readyState<1)return
 const clock=deck.currentTime
 let which=BOOK.findLastIndex(s=>s.start<=clock+.000001)
 if(which<0||which===idx)return
 if(BOOK[which].phase==='hold'&&$('skipBreak').checked){go(which+1);return}
 idx=which;hud();relay()
}
deck.ontimeupdate=follow
deck.onended=()=>{if(started&&deck.ended){if(continuous)end();else next()}}
deck.onwaiting=deck.onseeking=()=>{if(playing)buffer(true)}
deck.onplaying=deck.onseeked=()=>{if(playing&&!deck.paused&&!deck.seeking&&deck.readyState>=2)buffer(false)}
function audioFailed(){
 if(!started||!deck.error||retryAt!==null)return
 if(continuous){$('separate').checked=true;msg('Continuous track unavailable. Switching to individual files.');go(idx,at(),playing);return}
 retryAt=at();pause();msg('Audio interrupted. Press Play to retry this section.',8500)
}
deck.onerror=audioFailed
for(let id of ['separate','waitEncore','manual'])$(id).onchange=()=>{
 updateEntryLabel()
 if(started&&continuous!==straight())go(idx,at(),playing,pausedAtGate)
}
function updateEntryLabel(){
 if(admission)$('enterLabel').textContent=(needsGo(admission,true)?'Cue ':'Play ')+(cuePhase==='intro'?'scene':BOOK[admission].key==='E'?'encore':'fragment')
}
updateEntryLabel()
deck.volume=.85
function end(){
 pause();started=false;closePanel();$('alert').hidden=true;$('finish').hidden=false;$('transport').hidden=true;cameraOff()
 for(let win of [wing,output])if(win&&!win.closed)win.document.querySelector('canvas')?.getContext('2d').clearRect(0,0,1920,1080)
}
function home(){
 end();idx=admission;first=true;pausedAtGate=false;closePanel()
 $('entry').hidden=false;$('finish').hidden=true;hud()
}
function cueText(el,name,copy){
 if(el.dataset.key===name+copy)return
 const label=document.createElement('small');label.textContent=name;el.replaceChildren(label,document.createTextNode(copy));el.dataset.key=name+copy
}
function hud(){
 let o=info(),t=started?at():0,u=o.start+t,unit=o.act==='Interval'?'Tape change':o.act==='Encore'?'Encore':'Act '+o.act+'  /  '+o.key
 let label=unit+'  •  '+states[o.phase],status=pausedAtGate?'Awaiting GO':buffering?'Buffering':playing?'On air':started?'Paused':'Ready'
 $('title').textContent=o.title;$('detail').textContent=label
 $('liveStatus').textContent=status+'   /   '+label
 $('liveTitle').textContent=o.title
 $('liveTime').textContent=stamp(u)+'    ·    '+stamp(o.dur-t)+' left'
 $('at').textContent=stamp(u)
 if(!scanning){$('seek').value=u;$('seek').style.setProperty('--pct',(u/fullLength*100)+'%')}
 $('icon').setAttribute("href",playing?'#pause':'#play');$('go').textContent=playing?'Pause':'GO'
 $('jump').textContent=o.phase==='intro'?'To song':o.phase==='hold'?'Skip interval':'Next section'
 $('jump').hidden=idx===BOOK.length-1
 let c=currentCue(o,t) || o.cues[0],nc=o.cues.find(x=>x.t>t+.001),future=nc?o:BOOK[idx+1]
 cueText($('prompt'),c.role+'   /   '+stamp(c.t),c.line)
 if(future){
  let nc2=nc||future.cues[0],left=nc?nc2.t-t:o.dur-t
  cueText($('coming'),'Next    ·    '+Math.max(0,Math.ceil(left))+'s   /   '+nc2.role,nc2.line)
 }else $('coming').replaceChildren()
 for(let e of document.querySelectorAll('.piece'))e.classList.toggle('active',(started||admission>0)&&e.dataset.key===o.key)
}
async function fs(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await $('theater').requestFullscreen()
 }catch{msg('Fullscreen is unavailable in this browser. Try rotating your device.')}
}
if(!document.fullscreenEnabled)$('fullBtn').hidden=true
function seek(s){
 let point=limit(s,0,fullLength-.05),i=BOOK.findLastIndex(u=>u.start<=point)
 go(i,point-BOOK[i].start,playing)
}
function mute(){deck.muted=!deck.muted;$('mute').classList.toggle('off',deck.muted)}
$('seek').oninput=()=>{scanning=true;let v=+$('seek').value;$('at').textContent=stamp(v);$('seek').style.setProperty('--pct',v/fullLength*100+'%')}
$('seek').onchange=()=>{scanning=false;seek(+$('seek').value);$('seek').blur()}
$('volume').oninput=()=>{deck.volume=+$('volume').value;if(deck.muted)mute()}
$('mute').onclick=mute;$('fullBtn').onclick=fs
$('go').onclick=()=>started?toggle():go(admission)
$('toggle').onclick=toggle
$('prev').onclick=()=>go(idx-1);$('nextBtn').onclick=$('jump').onclick=()=>go(idx+1)
$('skip').onclick=()=>{let s=info().cues.find(c=>c.t>at()+.4);if(s)go(idx,s.t,true);else go(idx+1)}
$('enter').onclick=begin;$('beginning').onclick=()=>go(0)
$('home').onclick=$('again').onclick=home
$('transport').ondblclick=e=>{if(e.target===$('transport'))fs()}
$('transport').onclick=e=>{if(e.target!==$('transport'))return;if(!$('drawer').hidden){closePanel();return}showUI()}
$('entry').onclick=e=>{if(!e.target.closest('button'))closePanel()}
function openOutput(side){
 const cur=side?wing:output
 if(cur&&!cur.closed){cur.focus();return}
 const win=window.open('',side?'anamnesisDrawers':'anamnesisProjection','popup,width=1140,height=650')
 if(!win){msg('Allow this page to open the projector window.');return}
 if(side)wing=win;else output=win
 const d=win.document;d.title=side?'ANAMNESIS • File wall':'ANAMNESIS • Projection'
 d.body.style.cssText='background:black;margin:0;display:grid;place-items:center;height:100vh;overflow:hidden;cursor:none'
 let v=d.createElement('canvas');v.width=1920;v.height=1080;v.style.width='min(100vw,177.777778vh)'
 d.body.replaceChildren(v);d.body.ondblclick=()=>{if(d.fullscreenElement)d.exitFullscreen();else d.body.requestFullscreen()}
 win.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();toggle()}})
 msg('Projector open. Double-click its image for fullscreen.')
}
$('out').onclick=()=>openOutput(false)
$('wall').onclick=()=>openOutput(true)
window.addEventListener('pagehide',()=>{cameraOff();for(let win of [output,wing])if(win&&!win.closed)win.close()})
window.addEventListener('pointermove',showUI)
window.addEventListener('pointerdown',showUI)
window.addEventListener('focusin',showUI)
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 let key=e.key.toLowerCase()
 if(key==='escape'){closePanel();return}
 if(e.target.tagName==='INPUT'&&(['text','range'].includes(e.target.type)||key===' '))return
 if(e.target.closest('a')||key===' '&&e.target.closest('button')&&e.target.matches(':focus-visible')&&e.target.id!=='toggle')return
 if(key==='enter'&&e.target.closest('button')&&e.target.matches(':focus-visible'))return
 if(key==='c'){panel('desk');return}
 if(key==='r'){panel('order');return}
 if(key==='f'){fs();return}
 if(key==='m'){mute();return}
 if(key===' '||key==='enter'){e.preventDefault();if(!e.repeat&&(key===' '||!playing))toggle();return}
 if(!started)return
 if(key===']')go(idx+1)
 if(key==='[')go(idx-1)
 if(key==='arrowleft'||key==='arrowright'){e.preventDefault();seek(info().start+at()+(key==='arrowright'?10:-10));showUI()}
})
function draw(ts){
 requestAnimationFrame(draw)
 if(!started)return
 follow()
 if(ts-lastHud>176){hud();lastHud=ts;relay()}
 if(ts-lastTouch>2450&&$('drawer').hidden&&playing&&!scanning)document.body.classList.add('quiet')
 if(ts-lastFrame<(playing?30:90))return
 lastFrame=ts
 scene.render(info(),at(),running(),options())
 if(output&&!output.closed){let el=output.document.querySelector('canvas');if(el)el.getContext('2d').drawImage(view,0,0)}
 if(wing&&!wing.closed){let el=wing.document.querySelector('canvas');if(el)fileWall.render(el,info(),at(),view)}
}
hud();requestAnimationFrame(draw)
