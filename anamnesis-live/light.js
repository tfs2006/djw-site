/* Camera and lighting for the Mirror Room, dimensions in proscenium units. */
class Light {
 constructor(width,height){
  this.canvas=document.createElement("canvas"); this.canvas.width=width;this.canvas.height=height;
  this.stills={};
  this.lastPicture=new Image()
  this.lastPicture.src='art/house.jpg'
  try{this.init()}catch(error){this.g=null;console.warn('Using canvas projection.',error)}
  this.canvas.addEventListener('webglcontextlost',()=>{this.g=null})
  this.prepare(BOOK[0].shots[0].pic)
 }
 prepare(id){
  const pair=window.PLATES?.[id]
  if(!pair)return
  let m=this.stills[id]
  if(m&&(!m.failed||performance.now()<m.failed+5000))return m
  const pic=new Image(),depth=new Image()
  m=this.stills[id]={pic,depth}
  pic.onerror=depth.onerror=()=>{m.failed=performance.now()}
  pic.src=pair[0]
  if(this.g)depth.src=pair[1]
  return m
 }
 init(){
  const g=this.g=this.canvas.getContext("webgl2",{antialias:false,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!g)return
  const program=g.createProgram()
  const compile=(kind,src)=>{
   let sh=g.createShader(kind);g.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src);g.compileShader(sh);
   if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
   g.attachShader(program,sh)
  }
  compile(g.VERTEX_SHADER, ` 
   layout(location=0)in vec2 pos;
   uniform sampler2D relief;
   uniform vec4 frame,cam;
   uniform vec4 mirror;
   out vec2 uv;out float d;out vec2 edge;
   void main(){
    edge=pos;uv=pos;
    d=textureLod(relief,uv,0.).r;
    // Reconstruct a relief surface on the sight lines of the source lens.
    float dist=1./(.63+1.22*d);
    vec2 v=(pos-frame.xy)*frame.zw;
    vec3 world=vec3(v*dist,dist);
    world.xy-=cam.xy*(1.-.98*dist);
    world.z-=cam.z;
    float ang=cam.w;
    world.xy=mat2(cos(ang),sin(ang)*1.77778,-sin(ang)/1.77778,cos(ang))*world.xy;
    if(mirror.w>0.){
      float x=(pos.x-.5)*mirror.z;
      vec3 rot=vec3(x*cos(mirror.y),(.5-pos.y)*.99,x*sin(mirror.y));
      world=vec3(mirror.x+rot.x,-rot.y,mirror.w+rot.z);
      uv=vec2(.5+(pos.x-.5)*.28+(mirror.x*.08),pos.y);
      if(mirror.x<0.)uv.x=1.-uv.x;
    }
    gl_Position=vec4(world.x,-world.y,.3*world.z-.35,world.z);
   } ` )
  compile(g.FRAGMENT_SHADER, ` 
   uniform sampler2D plate;
   uniform vec4 fx,beat,air,mirror,grade,metal;
   uniform vec2 dim;
   in vec2 uv;in vec2 edge;in float d;out vec4 frag;
   float rand(vec2 st){
    vec3 q=fract(st.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
   }
   float noise(vec2 st){
    vec2 i=floor(st),f=fract(st);f=f*f*(3.-2.*f);
    return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),
     mix(rand(i+vec2(0,1)),rand(i+vec2(1)),f.x),f.y);
   }
   float gray(vec3 col){return dot(col,vec3(.28,.62,.10));}
   void main(){
    vec2 xy=gl_FragCoord.xy/dim; xy.y=1.-xy.y;
    vec2 uv0=uv;float t=fx.x;float b=beat.x;float hi=beat.z;
    float row=floor(gl_FragCoord.y*.32),tm=floor(t*15.);
    float grain=rand(gl_FragCoord.xy+tm)-.5;
    float tear=rand(vec2(floor(row*.125),tm));
    float glitch=fx.z;
    if(glitch>0.)uv0.x+=glitch*step(.936,tear)*(.06*tear-.045);
    vec3 s=texture(plate,uv0).rgb;
    float white=gray(s);float ink=air.y;
    if(ink>.001){
     vec2 db=vec2(.0016,.001);
     float e=abs(white-gray(texture(plate,uv0+db).rgb))+abs(white-gray(texture(plate,uv0-db.yx).rgb));
     float shade=smoothstep(.0,.88,white+grain*.046);
     float hatch=smoothstep(.2,.8,sin((xy.y-xy.x*1.78)*800.+noise(xy*72.)*6.+tm*.18));
     vec3 paper=vec3(.94,.898,.824)*(shade+(.095*hatch+.1)*shade*(1.-shade)-e*1.4+grain*.05);
     // Keep the relief on the silver signet legible under the charcoal pass.
     if(metal.z>0.){
      float f=1.-smoothstep(.64,1.3,length((uv0-metal.xy)/metal.zw));
      paper=mix(paper,vec3(.94,.913,.86)*max(0.,1.37*white-.046+grain*.036),f);
     }
     s=mix(s,clamp(paper,0.,1.),ink);
    }else{
     s=mix(s,vec3(white),grade.w);
     s*=grade.rgb;
    }
    vec2 pp=xy-vec2(.5,.44);
    float mist=noise(vec2(xy.x*4.+t*.041,xy.y*3.-t*.075));
    float shaft=0.;
    if(air.x>0.){
      float h=xy.y+.16;
      for(int i=0;i<6;i++){
       float k=float(i);
       float anchor=.5+(k-2.5)*.158;
       float tip=.5+.44*sin(.52*t*.42+1.337*k+air.w);
       float ray=(xy.x-mix(anchor,tip,h*.76))/(.016+h*.086);
       float focus=max(0.,1.-ray*ray);
       shaft+=focus*focus*(.47+.26*sin(1.22*t+k*1.11)+.6*b);
      }
      shaft*=air.x*(.24+mist*.55)*(.12+hi*.22)*(1.-.82*xy.y)*(1.-.78*d);
    }
    vec3 light=mix(vec3(.62,.82,1.),vec3(.54,1.,.69),beat.w);
    if(grade.r>1.05)light=vec3(1.,.70,.4);
    s*=.91+.118*beat.y+.065*b;
    s+=light*(shaft+.046*mist*(1.-d))*air.z;
    if(fx.w>0.){
     float e=noise(vec2(37.*xy.x+2.*sin(13.*xy.y+t*.6),232.*xy.y+t*.48));
     float caustic=pow(max(0.,1.-abs(e-.51)*4.),4.);
     s+=light*caustic*.134*fx.w*smoothstep(.60,1.,xy.y);
    }
    if(glitch>0.){
     float line=step(.94,rand(vec2(row,tm)));
     s=mix(s,vec3(grain+.5),glitch*(.1+.43*line+.33*step(.93,tear)));
    }
    s*=1.-.89*dot(pp,pp);
    s+=grain*.030;
    if(mirror.w>0.){
     vec2 rim=min(edge,1.-edge);
     s*=.8;
     s+=vec3(.72,.9,1.)*(.46*(1.-smoothstep(0.,.010,min(rim.x,rim.y*5.)))+.06*pow(edge.x,4.));
     s+=.09*pow(max(0.,cos((edge.x+edge.y*.5+t*.12)*5.)),5.);
    }
    frag=vec4(max(vec3(0.),s*fx.y),1.);
   } ` )
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
  g.useProgram(program)
  let par=n=>g.getUniformLocation(program,n)
  this.v=(n,...a)=>g.uniform4f(par(n),...a)
  g.uniform1i(par('plate'),0);g.uniform1i(par('relief'),1);g.uniform2f(par('dim'),this.canvas.width,this.canvas.height)
  let va=[],idx=[],cols=200,rows=124
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   va.push(i/cols,j/rows)
   let a=j*(cols+1)+i
   if(i<cols&&j<rows)idx.push(a,a+1,a+cols+1,a+1,a+cols+2,a+cols+1)
  }
  const load=(k,b)=>{g.bindBuffer(k,g.createBuffer());g.bufferData(k,b,g.STATIC_DRAW)}
  load(g.ARRAY_BUFFER,new Float32Array(va));load(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx))
  g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
  this.render=()=>g.drawElements(g.TRIANGLES,idx.length,g.UNSIGNED_SHORT,0)
  g.clearColor(0,0,0,1);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
 }
 bind(id){
  const g=this.g,m=this.prepare(id)
  if(!m||!m.pic.complete||!m.pic.naturalWidth||!m.depth.complete||!m.depth.naturalWidth)return false
  for(let i=0;i<2;i++){
   g.activeTexture(g.TEXTURE0+i)
   if(!m[i]){
    m[i]=g.createTexture();g.bindTexture(g.TEXTURE_2D,m[i])
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i?m.depth:m.pic)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
    g.generateMipmap(g.TEXTURE_2D)
   }else g.bindTexture(g.TEXTURE_2D,m[i])
  }
  return true
 }
 paint(ctx,id,opt){
  const g=this.g,m=this.prepare(id)
  if(!m?.pic.complete||!m.pic.naturalWidth){
   if(this.lastPicture.complete&&this.lastPicture.naturalWidth)ctx.drawImage(this.lastPicture,0,0,1920,1080)
   return
  }
  this.lastPicture=m.pic
  const {t,a,z,k,p,b,r,lum,panels,storm}=opt,v=this.v
  const ar=m.pic.naturalWidth/m.pic.naturalHeight
  const hall=/^(stage|c[259]|l[15]|veil|empty|aisle|choir|three|corridor)$/.test(id)
  const close=/^(mask|singer|eye|name|deal|guitar|david|reach|c1|seed|man|box|print|field|l6|c4|c8)$/.test(id)
  let f=z%2?p:1-p
  let zoom=(hall?1.04:1.06)+f*(hall?.12:.084)
  if(id==='eye')zoom=1+.052*p
  if(id==='book')zoom=.46
  const bias=({stage:.59,empty:.59,mask:.38,field:.4,name:.39,eye:.452,singer:.448,guitar:.50,deal:.436,reach:.451,david:.508,box:.526,drift:.58,archive:.52,radio:.485,echo:.398,seed:.55,three:.46,signal:.455,veil:.59,c1:.49,l6:.452,l4:.443,c7:.46})[id]||.5
  let scaleX=2*zoom*Math.max(1,ar/1.77778),scaleY=2*zoom*Math.max(1,1.77778/ar)
  let cx=.5+.015*(2*p-1)*Math.sin(z*4.23)
  let cy=bias+.011*(2*p-1)
  if(!g||g.isContextLost()||!m.depth.complete||!m.depth.naturalWidth){
    ctx.save();ctx.globalAlpha=Math.min(lum,1);ctx.drawImage(m.pic,960-960*scaleX*cx,540-540*scaleY*cy,960*scaleX,540*scaleY);ctx.restore();return
  }
  g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  if(!this.bind(id))return
  let green=k===23?Math.min(1,t*.04):k>=24&&k<=25?.40:0
  let graphite=k>=18&&k<=22&&!['demand','erase','phones','drift'].includes(id)
  let warm=k===8&&r>.58, cold=k<9&&!warm
  let drift=Math.sin(t*.21+z*3)
  v('cam',drift*(close?.012:.031),.011*Math.cos(t*.27),.022*f,(k==15?.043:.006)*Math.sin(z+t*.18))
  v('frame',cx,cy,scaleX,scaleY)
  v('metal',...(id==='reach'?[922/1536,435/1024,21/1536,25/1024]:id==='palm'?[1325/1536,332/1024,91/1536,77/1024]:[0,0,0,0]))
  v('grade',...(warm?[1.16,1,.82,.12]:cold?[.83,.975,1.10,.68]:k===23?[.90,1.11,.94,.12]:k===25&&id!=='eye'?[.99,1,1.02,.92]:k===9?[.67,.94,1.18,.55]:[1,1,1.02,.08]))
  v('air',hall?1.15:close?.14:.44,graphite?.82:0,hall?1:.52,z)
  v('beat',b[0],b[1],b[2],green)
  v('fx',t,lum,storm,k===9?1:hall&&k<11?.57:0)
  v('mirror',0,0,0,0);this.render()
  if(panels>0){
   if(this.bind(k===5?'three':k>8?'corridor':'print')){
    g.clear(g.DEPTH_BUFFER_BIT)
    v('fx',t,lum*.85,.0,0);v('air',.1,0,.3,z)
    for(let j=panels-1;j>=0;j--){
     let dir=j%2?1:-1,u=Math.floor(j/2),depth=.77+u*.18
     let x=dir*(.66-.056*u+(k===15?.12:.04)*Math.sin(t*.37+u))
     v('mirror',x,dir*(.5+.65*Math.sin(t*.44+dir+u*.62)),.153,depth);this.render()
    }
   }
  }
  ctx.drawImage(this.canvas,0,0,1920,1080)
 }
}
