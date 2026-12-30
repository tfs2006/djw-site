const FACES=['The Mirror File','Witness Under Review','The Tape Kept It','Seed, Name, Signal']
const acts={'I':FACES[0],II:FACES[1],III:FACES[2],IV:FACES[3],Encore:'WHITEOUT',Interval:'The Tape Change'}
const limit=(x,l=0,h=1)=>Math.min(h,Math.max(x,l)),smooth=(x)=>limit(x)**2*(3-2*limit(x)),z2=x=>String(x).padStart(2,'0')
const stamp=s=>[Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(z2).join(':')
const frac=x=>x-Math.floor(x),rand=i=>frac(Math.sin(i*493.32+12)*2574.23)
const gold='#d8c49c',bone='#f1eee4',glow='#afffcb'
const currentCue=(o,t)=>o.cues.findLast(c=>c.t<=t+.001)
const phone=(o,t)=>({face:o.phase==='song'&&o.key==='25'&&t>=248.167,buzz:o.phase==='song'&&o.key==='21'&&[13.5,91.958,162.708].some(x=>t>=x&&t<x+5.5)})
class Projection{
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false})
  this.beam=new Light(canvas.width,canvas.height)
  this.video=document.createElement('video');this.video.muted=true;this.video.playsInline=true;this.video.preload='auto';this.video.disablePictureInPicture=true
  this.noise=document.createElement('canvas');this.noise.width=512;this.noise.height=288;
  let n=this.noise.getContext('2d'),px=n.createImageData(512,288),u=new Uint32Array(px.data.buffer)
  for(let i=0;i<u.length;i++)u[i]=(Math.random()*255|0)*65793+4278190080
  n.putImageData(px,0,0)
  this.beamer=true
 }
 reel(which,time,run){
  let v=this.video
  if(!which){if(!v.paused)v.pause();return false}
  if(this.id!==which){
   this.id=which;v.src='film/'+which+'.mp4';v.load();this.target=0
  }
  if(v.readyState<1)return false
  time=limit(time,0,Math.max(0,v.duration-.07))
  if(Math.abs(v.currentTime-time)>(run?.23:.075)&&!v.seeking){v.currentTime=time}
  if(run&&v.paused&&!v.ended)v.play().catch(()=>{})
  if(!run&&!v.paused)v.pause()
  return v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-time)<.45
 }
 render(o,t,run,opt){
  const ctx=this.ctx, w=1920,h=1080,center=960
  ctx.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0)
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)
  const draw=(alpha,fn)=>{if(alpha<=.001)return;ctx.save();ctx.globalAlpha*=limit(alpha);fn();ctx.restore()}
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const line=(x,y,u,v,c,stroke=1)=>{ctx.strokeStyle=c;ctx.lineWidth=stroke;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
  const type=(s,x,y,n,color=bone,space=0,mode=0,align='center')=>{
   ctx.save();ctx.fillStyle=color;ctx.font=(mode===1?'500 ':mode===2?'italic ':'')+n+'px '+(mode===1?'"Consolas",monospace':mode===3?'"Arial",sans-serif':'"Baskerville","Times New Roman",serif')
   ctx.textAlign=align;ctx.textBaseline='middle';ctx.letterSpacing=space+'px';ctx.shadowBlur=8;ctx.shadowColor='#000';ctx.fillText(s,x+space*.5,y);ctx.restore()
  }
  const dark=(v=1)=>draw(v,()=>rect(0,0,w,h,'#010405'))
  const fade=(s,height,top=false)=>{let q=top?0:h,r=q+(top?height:-height),g=ctx.createLinearGradient(0,q,0,r);g.addColorStop(0,'rgba(0,3,6,'+s+')');g.addColorStop(1,'rgba(0,3,6,0)');rect(0,0,w,h,g)}
  const seal=(x,y,r,c=gold)=>{ctx.save();ctx.translate(x,y);ctx.strokeStyle=c;ctx.lineWidth=Math.max(1.8,r*.029);ctx.beginPath();ctx.arc(0,0,r,-1.47,1.43);ctx.stroke();ctx.beginPath();ctx.arc(0,0,r,1.66,4.58);ctx.stroke();ctx.beginPath()
   for(let [xx,yy] of [[-.03,-1.23],[-.08,-.75],[.12,-.48],[-.08,-.17],[.04,.06],[-.10,.33],[.08,.67],[0,1.15]])ctx.lineTo(xx*r,yy*r)
   ctx.stroke();line(-1.23*r,0,-.44*r,0,c,1.8);line(.44*r,0,1.23*r,0,c,1.8);ctx.restore()}
  const halo=(r=150)=>{ctx.save();ctx.strokeStyle=glow;ctx.shadowColor='#3cff83';ctx.shadowBlur=24;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(947,480,r,Math.max(19,r*(r>250?.50:.21)),-.083,0,Math.PI*2);ctx.stroke();ctx.restore()}
  const snow=(a,n=480,fall=1)=>draw(a,()=>{
   for(let i=1;i<n;i++){
    let z=rand(i+193),speed=.022+z*z*.12,x=frac(rand(i)+t*speed*.1+.02*Math.sin(t*.82+i)),y=frac(rand(i+37)+fall*t*speed)
    ctx.fillStyle='rgba(213,231,236,'+(.15+.56*z)+')';let r=.85+z*z*4;ctx.fillRect(w*x,h*y,r,r*(1.15+z))
   }
  })
  const tv=(amt=1)=>draw(amt,()=>{ctx.globalCompositeOperation='screen';ctx.drawImage(this.noise,-rand(t)*900,-rand(t+.1)*500,2820,1580)})
  const k=+o.key||26, song=o.phase==='song',intro=o.phase==='intro',out=o.phase==='outro',hold=o.phase==='hold',remain=o.dur-t
  let i=Math.max(0,o.shots.findLastIndex(x=>x.at<=t)),shot=o.shots[i],last=o.shots[i+1]?.at||o.dur, age=t-shot.at,until=last-t
  let id=shot.pic,p=limit(age/(last-shot.at)),z=k*59+i*7+(intro?1:0),r=t/o.dur,flag=phone(o,t)
  // Fetch only the next shots and let the browser cache each image independently.
  this.beam.prepare(o.shots[i+1]?.pic)
  if(!o.shots[i+1])this.beam.prepare(BOOK[BOOK.indexOf(o)+1]?.shots[0]?.pic)
  let energy=window.LEVELS?.[o.key]
  let b=song&&energy?['bass','power','high'].map(s=>{let a=energy[s],ix=Math.floor(12*t),v=frac(12*t);return ((a[ix]||0)*(1-v)+(a[ix+1]||0)*v)}):[.09,.3,.12]
  let vname,vt=t,film=false
  if(song&&[12,13,18,19,20,26].includes(k)) {vname=o.key;film=id==='film'||k===26}
  if(id.startsWith('clip')){vname=id;vt=age;film=vt<7.95;id=({clip4:'three',clip7:'palm',clip2:'corridor',clip5:'c4',clip1:'tape',clip3:'archive',clip8:'phones',clip6:'tape'})[id]||'stage'}
  if(id==='film')id=({12:'radio',13:'corridor',18:'demand',19:'man',20:'erase',26:'cabin'})[k]
  let ok=this.reel(vname,vt,run)
  let movie=film&&ok?(vname.startsWith('clip')?smooth(age*2)*smooth((8-age)*2):k===26?1:smooth(age*1.5)*smooth(until*1.5)):0
  // The reel insert in 19 originally cut to a different pair of hands.
  // Match the Handler at the transport, then go in tight on the original moving reels.
  // Use the displayed film clock so seeking and pauses keep the insert in sync.
  const filmClock=ok?this.video.currentTime:t
  const insert=film&&k===19&&filmClock>=20&&filmClock<30
  if(insert){
   movie=0
   id='palm'
   p=limit((filmClock-20)/5)
  }
  let panels=song&&((k===5&&[0,4,7,12].includes(i))||(k>=9&&k<17&&((i%3===0&&id!=='film')||id==='empty')))?k===5?8:17-k:0
  let storm=k===6?(.06+.47*Math.pow(.5+.5*Math.sin(t*1.761),10)):k===21?.094:k===22?.24+.24*b[1]:k===25&&song?(flag.face?.27:.05+.21*r):0
  const lum=(hold?.45:1)*(.94+.06*smooth(age*1.3))*(intro?.89:1)
  const black25=out&&k===25&&(t<7||t>=32)
  if(!black25&&(movie<1||[12,13].includes(k))){
   this.beam.paint(ctx,id,{t,a:age,z,k:hold?11:k,p,b,r,lum,panels,storm})
  }
  if(insert){
   const v=this.video
   if(ok&&filmClock>=25){
    const ratio=.53
    ctx.drawImage(v,(1-ratio)*v.videoWidth,0,ratio*v.videoWidth,ratio*v.videoHeight,0,0,w,h)
   }
   // Retain the original embedded caption lines and pauses over the two cuts.
   const lines=filmClock<22.333?['The mirrors broke,','I broke them first']:
    filmClock<22.375?[]:filmClock<27.083?['But in the dark between the frames']:
    filmClock<27.792?[]:filmClock<29.292?['Something kept the worst']:['I never touched the deck again']
   ctx.save()
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='bold 89px "Consolas",monospace';ctx.letterSpacing='1.55px'
   ctx.lineJoin='round';ctx.lineWidth=11;ctx.strokeStyle='#020202';ctx.fillStyle='#fff'
   ctx.shadowColor='#000';ctx.shadowBlur=12
   lines.forEach((line,j)=>{
    const y=lines.length===1?775:677+98*j
    ctx.strokeText(line,960,y,1740);ctx.fillText(line,960,y,1740)
   })
   ctx.restore()
  }
  if(movie>0)draw(movie,()=>{
   const v=this.video
   let aspect=v.videoWidth/v.videoHeight,width=Math.min(w,h*aspect),height=width/aspect
   if(width<w-3){
    dark(.48)
    for(let dir of [-1,1])draw(.23,()=>{ctx.translate(960+dir*width/2,0);ctx.scale(-1,1);ctx.drawImage(v,dir===1?-width:0,0,width,h)})
    rect((w-width)/2-6,0,width+12,h,'#080c0c')
   }else rect(0,0,w,h,'#000')
   ctx.drawImage(v,(w-width)*.5,(h-height)*.5,width,height)
   if(width<w-3){rect((w-width)/2-1,0,1,h,gold);rect(960+width/2,0,1,h,gold)}
  })
  if(k===26&&intro)snow(.89,805)
  if(k===26&&out){snow(.6,345);dark(smooth((t-5)/5))}
  if(k===22&&!hold){snow(.76,1080,.6);tv(.10)}
  if(!out&&!hold&&movie<.1&&k<18&&id!=='print')snow(.26,115,-.16)
  if(hold){
   dark(.47);seal(960,251,45);type('T H E   T A P E   C H A N G E',960,390,53,bone,4)
   let secs=Math.ceil(remain)
   type(z2(Math.floor(secs/60))+':'+z2(secs%60),960,546,113,bone,8,1)
   type('ACT III     /     THE TAPE KEPT IT',960,700,28,gold,6,1)
   if(['book','winter'].includes(id))type('WHITEOUT      /      A SIDE STORY',960,967,24,bone,6,1)
   else type('ANAMNESIS',960,964,30,bone,13)
   return
  }
  if(out){
   if(k===8){
    if(t<12){dark(.46);type('CASE CLOSED',960,480,96,bone,19);type('F O R   N O W',960,610,27,gold,5,1)}
    else {dark(.95);halo(152);type('03:33',960,596,39,glow,9,1)}
   }
   if(k===25){
    if(t<7||t>=32)dark(1)
    if(t>=7&&t<32)dark(1-smooth((t-7)/6)*smooth((32-t)/4))
    if(t>=32)draw(smooth((t-32)/2)*smooth((50-t)/2),()=>{seal(960,397,40);type('You are in the file now.',960,558,87,bone,3)})
    return
   }
  }
  if(intro&&k===1&&t<9.8){
   dark(1-smooth((t-7)/2.8));draw(smooth((t-.8)/1.8)*smooth((9.8-t)/2),()=>{halo(150);type('03:33',960,624,64,glow,13,1)})
  }
  if(song&&k===1&&t<9){dark(1-smooth(t/7))}
  if(song&&k===23){
   draw(.8*smooth(t/6)*smooth((57-t)/8),()=>{
    function stem(x,y,a,size,j,seed){
     if(j>7)return
     let f=smooth((t-3-j*3.45)/4),u=x+Math.sin(a)*size*f,v=y-Math.cos(a)*size*f
     line(x,y,u,v,glow,Math.max(1,6-j*.8))
     if(f<.8)return
     stem(u,v,a+.07*Math.sin(t*.56+j)-.42*rand(seed*2),size*.85,j+1,seed*2)
     stem(u,v,a+.42*rand(seed+.7),size*.76,j+1,seed*2+1)
    }
    ctx.shadowColor='#5affe0';ctx.shadowBlur=8;stem(954,1081,-.18,177,0,7)
   })
  }
  if(song&&k===20&&!film){
   for(let j=0;j<16;j++)draw(.34,()=>rect(0,j*70,1920*smooth((age-j*.7)/5),2+7*rand(j),'#ffffee'))
  }
  if(song&&k===11&&id==='echo'){
   for(let j=1;j<=7;j++)draw(.16,()=>{ctx.strokeStyle=bone;ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(960,365,90+j*61+b[0]*27,0,6.284);ctx.stroke()})
  }
  if(song&&opt.feed&&((k===4&&[1,5,9].includes(i))||(k===16&&[2,6,9].includes(i)))){
   draw(smooth(age)*smooth(until),()=>{
    dark(.92);ctx.translate(960,540);ctx.scale(-1,1);ctx.filter='saturate(.15) contrast(1.1)'
    ctx.drawImage(opt.feed,-768,-432,1536,864)
   })
  }
  const roster=opt.names.length?opt.names:['L. NORTH','WITNESS  03','D. WOODBURY','WITNESS  08','REDACTED','WITNESS  16']
  if(song&&k===16&&[0,4,7,10].includes(i))draw(smooth(age/2)*smooth(until/2),()=>{
   dark(.62);for(let j=0;j<7;j++){
    let y=(j*144+1300-age*36)%1008+30
    const nm=roster[(j+i)%roster.length].trim().toUpperCase()
    draw(smooth((y-100)/130)*smooth((960-y)/130),()=>{
     type(z2(j+i+1)+'     '+nm,960,y,45,bone,5,1)
     rect(759,y-30,542*smooth((age-j*.66-1)/1.8),58,'#050608')
    })
   }
  })
  if(song&&k===13&&i===0){
   draw(smooth(age/3)*smooth(until/2),()=>{dark(.47);type(opt.place||'THE PASSAGE UNDER STILLWATER',960,505,48,bone,6)})
  }
  if(song&&k===24&&i<7){
   const n=opt.answers.length?opt.answers:['THE WITNESS','ECHO','THE HANDLER','THE VOICE','DAVID']
   draw(smooth(age/2)*smooth(until/2),()=>{
    let s=n[i%n.length].toUpperCase();dark(.39)
    type(s,960,635,62,bone,7);let len=Math.min(1460,s.length*54)
    rect(960-len/2,630,len*smooth((age-6)/1.3),9,'#bdc7b9')
   })
  }
  if(song&&k===21&&flag.buzz){tv(.12);type('03:33',960,836,48,glow,12,1)}
  if(song&&k===25){
   if(t>=231.042&&t<248.167){
    let f=limit((t-231.042)/17.125)
    dark(.68);halo(100+f*f*1120)
    if(t<242.167)type('COUNT WITH ME',960,630,42,bone,10)
    else type(t<245.167?'ONE':'TWO',960,535,123,bone,23)
   }
   if(flag.face){tv(.16);if(t<249.6)draw(smooth((249.6-t)/1.25),()=>type('THREE',960,735,104,bone,18))}
  }
  if(song&&k<=25&&!flag.face&&!(k===25&&t>231.042)){
   const show=limit(Math.max(smooth((12-t)/3),smooth((7-remain)/3),k===25?.82:0))
   draw(show*smooth(t/.65)*smooth(remain/.5),()=>{
    fade(.85,260)
    for(let a=0;a<25;a++){
     const x=960-12*46+a*46,c=a<k?a===k-1?glow:bone:'#70797b'
     rect(x-18,1009,36,2,c)
     if(a<k){rect(x-16,1002,32,3,c);type(z2(a+1),x,980,a===k-1?24:18,c,1,1)}
    }
   })
   if(t<10.4)draw(smooth(t/1.3)*smooth((10.4-t)/2),()=>{
    fade(.60,190,true);type('FRAGMENT  '+o.key,95,69,22,gold,4,1,'left');type(o.title,96,126,49,bone,1.2,0,'left')
   })
  }
  if((intro||out)&&!hold){
   const cue=currentCue(o,t)
   if(intro&&(k!==1||t>9)&&k<26){
    fade(.64,181,true);type('ACT  '+o.act+'     /     '+acts[o.act].toUpperCase(),960,73,22,gold,5,1)
   }
   if(k===3&&intro&&t>=40&&t<48){
    dark(.75);halo(192);type(t<41?'':t<43?'ONE':t<45?'TWO':'THREE',960,657,71,bone,17)
   }
   if(cue&&cue.role==='SCREEN'&&k===24){draw(smooth((t-32)/2)*smooth((56-t)/3),()=>{dark(.60);type(cue.line,960,555,81,bone,1.8)})}
   if(cue?.role==='DAVID'&&opt.lines){
    const life=Math.min((o.cues.find(c=>c.t>cue.t)?.t||o.dur)-cue.t,Math.max(5,cue.line.length/10.4))
    draw(smooth((t-cue.t)/.46)*smooth((cue.t+life-t)/.68),()=>{
     let lines=[''];ctx.font='54px "Times New Roman"'
     for(let word of cue.line.split(' ')){
      let last=lines.at(-1),candidate=last?last+' '+word:word
      if(ctx.measureText(candidate).width>1470)lines.push(word)
      else lines[lines.length-1]=candidate
     }
     fade(.96,525);let y=944-66*(lines.length-1)
     type('D A V I D    /    H A N D L E R',960,y-74,20,gold,2,1)
     lines.forEach((s,j)=>type(s,960,y+66*j,54,bone,.24))
    })
   }
   if(intro&&remain<3.5)draw(smooth((3.5-remain)/1.4)*smooth(remain/.4),()=>{dark(.72);seal(960,405,41);type(k===26?'WHITEOUT':o.key,960,595,k===26?81:107,bone,15)})
  }
 }
}
