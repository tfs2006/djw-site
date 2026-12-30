/* Dedicated 25-drawer wall for the rear projection. No operator overlays. */
class Drawers {
 constructor(){
  this.build=document.createElement('canvas');this.build.width=1920;this.build.height=1080
  this.key='';this.highlight=null
 }
 plate(o,t,n){
  const g=this.build.getContext('2d'),cold=n!==8||o.phase!=='outro'
  g.fillStyle='#030405';g.fillRect(0,0,1920,1080)
  for(let j=0;j<25;j++){
   let x=j%5*384,y=Math.floor(j/5)*216,lit=j<n,active=j===n-1,shine=active?1:lit?.68:.11
   g.save();g.translate(x+2,y+2)
   let fade=g.createLinearGradient(15,0,366,219)
   fade.addColorStop(0,active?'#526560':'#23292b');fade.addColorStop(.53,active?'#253b38':'#101617');fade.addColorStop(1,'#080b0d')
   g.fillStyle=fade;g.fillRect(0,0,380,212);g.lineWidth=2
   g.strokeStyle='#060807';g.strokeRect(4,4,372,204)
   g.strokeStyle=active?'#b3dfcc73':'#77808254';g.strokeRect(7,7,366,198)
   for(let r=0;r<90;r++){
    g.fillStyle='rgba(120,135,137,'+.06*rand(j+r)+')'
    g.fillRect(4+rand(r*2+j)*265,rand(r-j)*196+7,85*rand(r)+5,.9)
   }
   let metal=g.createLinearGradient(0,41,0,166)
   metal.addColorStop(0,'#9a9182');metal.addColorStop(.15,'#675d50');metal.addColorStop(.60,'#373530');metal.addColorStop(.77,'#99938a');metal.addColorStop(1,'#46433a')
   g.shadowColor='#000c';g.shadowBlur=12;g.shadowOffsetY=10
   g.fillStyle=metal;g.fillRect(84,37,212,100);g.fillStyle='#080e10';g.fillRect(99,46,182,80)
   g.shadowBlur=0;g.shadowOffsetY=0
   g.fillStyle=lit?active?'#b4f6d2':'#e7e0cf':'#566064'
   g.font='50px Consolas, monospace';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='6px'
   if(lit){g.shadowColor=g.fillStyle;g.shadowBlur=12}
   g.fillText(z2(j+1),193,88)
   g.shadowBlur=0
   for(let px of [66,314]){
    g.beginPath();g.arc(px,86,4,0,Math.PI*2);g.fillStyle='#555956';g.fill()
    g.fillStyle='#121312';g.fillRect(px-4,85,8,2)
   }
   g.shadowColor='#000';g.shadowBlur=12;g.shadowOffsetY=9;g.fillStyle=metal
   g.fillRect(132,149,116,16);g.fillStyle='#8e8b81';g.fillRect(132,149,116,1.6);g.shadowOffsetY=0
   if(lit){
    g.fillStyle=active?'#b4f6d2':cold?'#ccd6de':'#e7cd93'
    g.shadowColor=g.fillStyle;g.shadowBlur=14;g.fillRect(13,4,354,2)
    g.globalAlpha=.16;g.shadowBlur=35;g.fillRect(24,8,332,4)
   }
   g.globalAlpha=1-shine;g.fillStyle='#000407b2';g.fillRect(0,0,380,212)
   g.restore()
  }
 }
 render(panel,o,t,screen){
  let g=panel.getContext('2d'),n=o.key==='break'?17:o.key==='E'?0:+o.key-(o.phase==='intro'?1:0)
  if(o.key==='E'||o.key==='25'&&o.phase==='outro'||o.key==='08'&&o.phase==='outro'&&t>=12){
   g.drawImage(screen,0,0);return
  }
  let face=phone(o,t).face
  let key=[n,o.phase,o.key,face].join('-')
  if(this.key!==key){this.key=key;this.plate(o,t,n)}
  if(face){
   for(let j=0;j<25;j++)g.drawImage(screen,j%5*384+3,Math.floor(j/5)*216+3,378,210)
   return
  }
  g.drawImage(this.build,0,0)
  if(n>=1&&o.phase==='song'){
   const power=window.LEVELS?.[o.key]?.power[Math.floor(t*12)]||0
   g.save()
   g.translate((n-1)%5*384,Math.floor((n-1)/5)*216)
   const spill=g.createLinearGradient(0,0,0,130)
   spill.addColorStop(0,'rgba(180,255,220,'+(.08+.24*power)+')');spill.addColorStop(1,'#80ffcc00')
   g.fillStyle=spill;g.fillRect(8,6,368,130);g.restore()
  }
 }
}
