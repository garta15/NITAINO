/* Portada 3D, actos e intro. Igual que la página de referencia; solo cambian los textos. */
{
const R=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
if(!R)document.documentElement.classList.add('js');
/* ---------- nav: active pill follows the section ---------- */
const pills=$$('.pills a');const MAP={resumen:'viaje',candidatos:'gobernadora',casos:'cruces',metodo:'noticias'};
const nio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const id=MAP[e.target.id]||e.target.id;pills.forEach(a=>a.classList.toggle('on',a.dataset.s===id))}}),{rootMargin:'-45% 0px -50% 0px'});
['viaje','resumen','senado','fichas','gobernadora','candidatos','cruces','casos','noticias','metodo'].forEach(id=>{const el=document.getElementById(id);if(el)nio.observe(el)});
/* ---------- the reel: real 3D scene from the photo's depth ---------- */
const V=$('#viaje'),scene=$('#scene'),glc=$('#gl'),cw=$('#cw'),cds=[...cw.querySelectorAll('.cd')];
const mistEl=$('#mist'),boltEl=$('#bolt'),fade=$('#fade'),prog=$('#prog'),actl=$('#actl'),cue=$('#cue'),sub=$('#sub'),rain=$('#rain'),nav=$('#nav'),shade=$('#shade');
const FX=1081,IW=1248,IH=832,CX=624,CY=416,EXT=208,CH=1040,BASE=400,ZW=150,ZS=420;
const names=['Portada','Acto I · Los datos','Acto II · La vara','Acto III · La cautela','Acto IV · Las cuentas'];
let W=0,H=0,k0=1,yoff=0,R3port=false,mx=0,my=0,tx=0,ty=0,live=false,THREEok=!!window.THREE,R3=null;

/* cubic-bezier easing + keyframe evaluator for the GL timeline */
const bez=(x1,y1,x2,y2)=>{const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
  const sx=t=>((ax*t+bx)*t+cx)*t,sy=t=>((ay*t+by)*t+cy)*t,dx=t=>(3*ax*t+2*bx)*t+cx;
  return x=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let i=0;i<6;i++){const e=sx(t)-x,d=dx(t);if(Math.abs(e)<1e-5||!d)break;t-=e/d}return sy(clamp(t))}};
const E={rv:bez(.2,.65,.3,1),io:bez(.45,0,.55,1),tilt:bez(.55,0,.2,1),rot:bez(.6,0,.25,1),push:bez(.45,0,.3,1)};
const seg=(t,pts)=>{if(t<=pts[0][0])return pts[0][1];for(let i=0;i<pts.length-1;i++){const[a,va,e]=pts[i],[b,vb]=pts[i+1];if(t<=b){const u=(e||(x=>x))((t-a)/(b-a));return va+(vb-va)*u}}return pts[pts.length-1][1]};

/* rain */
const rc=rain.getContext('2d');let drops=[],storm=0,flashV=0;
const rainSize=()=>{const d=Math.min(2,devicePixelRatio||1);rain.width=W*d;rain.height=H*d;rc.setTransform(d,0,0,d,0,0);
  drops=Array.from({length:Math.round(W*H/5200*4)},()=>({x:Math.random()*W*1.2,y:Math.random()*H,l:10+Math.random()*18,v:11+Math.random()*9,a:.12+Math.random()*.22}))};
const rainDraw=()=>{const n=Math.round(drops.length/4*(1+3*storm)),sp=1+.9*storm,sl=.16+.34*storm;rc.clearRect(0,0,W,H);rc.lineWidth=1+storm*.7;
  for(let i=0;i<n;i++){const q=drops[i];q.y+=q.v*sp;q.x-=q.v*sp*sl;if(q.y>H){q.y=-q.l;q.x=Math.random()*W*1.5}
  rc.strokeStyle=`rgba(225,232,255,${Math.min(.7,q.a*(1+.9*storm))})`;rc.beginPath();rc.moveTo(q.x,q.y);rc.lineTo(q.x-q.l*sl*(1+storm*.6),q.y+q.l*(1+storm*.6));rc.stroke()}};

/* ---------- build the scene ---------- */
const loadTex=(T,src)=>new Promise((res,rej)=>new T.TextureLoader().load(src,t=>{t.encoding=T.sRGBEncoding;t.anisotropy=8;res(t)},undefined,rej));
const build3D=async()=>{
  const T=window.THREE;
  const renderer=new T.WebGLRenderer({canvas:glc,antialias:true,powerPreference:'high-performance'});
  renderer.outputEncoding=T.sRGBEncoding;renderer.setClearColor(0x0d0a12);
  const sc=new T.Scene();
  const cam=new T.PerspectiveCamera(2*Math.atan(624/FX)*180/Math.PI,1,.1,3000);cam.zoom=1.04;
  const [sky,fgT,buf]=await Promise.all([loadTex(T,'back.jpg'),loadTex(T,'fg.webp'),new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);res({w:im.width,h:im.height,d:x.getImageData(0,0,im.width,im.height).data})};im.onerror=rej;im.src='depth.png'})]);
  [sky,fgT].forEach(t=>{t.minFilter=T.LinearMipmapLinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping});
  /* sky: a far plane carrying the extended sky plate */
  const sg=new T.BufferGeometry(),sp=[],su=[],si=[],N=8;
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u=-260+i*(IW+520)/N,v=-EXT-420+j*(CH+660)/N,s=ZS/FX;
    sp.push((u-CX)*s,-(v-CY)*s,-ZS);su.push(u/IW,1-(v+EXT)/CH)}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;si.push(a,c,b,b,c,d)}
  sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setAttribute('uv',new T.Float32BufferAttribute(su,2));sg.setIndex(si);
  const skyM=new T.MeshBasicMaterial({map:sky,depthWrite:false});const skyMesh=new T.Mesh(sg,skyM);skyMesh.renderOrder=0;sc.add(skyMesh);
  /* foreground: the photo lifted onto its depth (plaza, building, palms, flags) */
  const nx=buf.w,ny=buf.h,Zq=new Uint16Array(nx*ny);for(let n=0;n<nx*ny;n++)Zq[n]=buf.d[n*4]*256+buf.d[n*4+1];
  const pos=new Float32Array(nx*ny*3),uv=new Float32Array(nx*ny*2);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const n=j*nx+i,u=i*(IW-1)/(nx-1)+.5,v=j*(IH-1)/(ny-1)+.5,z=Zq[n]/100;
    pos[n*3]=(u-CX)/FX*z;pos[n*3+1]=-(v-CY)/FX*z;pos[n*3+2]=-z;uv[n*2]=u/IW;uv[n*2+1]=1-v/IH}
  const idx=new Uint32Array((nx-1)*(ny-1)*6);let p=0;
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;idx[p++]=a;idx[p++]=c;idx[p++]=b;idx[p++]=b;idx[p++]=c;idx[p++]=d}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(pos,3));fg.setAttribute('uv',new T.BufferAttribute(uv,2));fg.setIndex(new T.BufferAttribute(idx,1));
  const solid=new T.Mesh(fg,new T.MeshBasicMaterial({map:fgT,alphaTest:.5}));solid.renderOrder=2;
  const soft=new T.Mesh(fg,new T.MeshBasicMaterial({map:fgT,transparent:true,depthWrite:false}));soft.renderOrder=3;
  sc.add(solid,soft);
  /* dark wet stone in front of the photo's edge, seen only during the aerial move */
  const gc=document.createElement('canvas');gc.width=8;gc.height=256;const gx=gc.getContext('2d'),gg=gx.createLinearGradient(0,0,0,256);
  gg.addColorStop(0,'#3a332c');gg.addColorStop(1,'#0e0c0b');gx.fillStyle=gg;gx.fillRect(0,0,8,256);
  const gt=new T.CanvasTexture(gc);gt.encoding=T.sRGBEncoding;
  const ground=new T.Mesh(new T.PlaneGeometry(140,20),new T.MeshBasicMaterial({map:gt}));ground.rotation.x=-Math.PI/2;ground.position.set(0,-2.42,3);ground.renderOrder=1;sc.add(ground);
  /* the name, in 3D between the sky and the dome */
  const word=new T.Group();sc.add(word);
  const letters=[],F=256,WORD='POLÍTICO',KICK='Mide a tu';
  const ltex=(ch,font,pad)=>{const c=document.createElement('canvas'),x=c.getContext('2d');x.font=font;const m=x.measureText(ch);
    const asc=m.fontBoundingBoxAscent||F*.95,desc=m.fontBoundingBoxDescent||F*.25;
    c.width=Math.ceil(m.width+pad*2);c.height=Math.ceil(asc+desc+pad*2);const y=c.getContext('2d');y.font=font;y.fillStyle='#fff';
    y.shadowColor='rgba(0,0,0,.45)';y.shadowBlur=pad*.6;y.shadowOffsetY=pad*.15;y.textBaseline='alphabetic';y.fillText(ch,pad,pad+asc);
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return{t,w:m.width,cw:c.width,ch:c.height,asc,pad}};
  const WF=`900 ${F}px "Big Shoulders Display"`,KF=`300 ${F}px "Public Sans"`;
  [...WORD].forEach(ch=>{const L=ltex(ch,WF,F*.35);const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:L.t,transparent:true,depthWrite:false,opacity:0}));m.renderOrder=1;word.add(m);letters.push({m,L})});
  const KL=ltex(KICK,KF,F*.35),kick=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:KL.t,transparent:true,depthWrite:false,opacity:0}));kick.renderOrder=1;word.add(kick);
  const meas=document.createElement('canvas').getContext('2d');
  const layoutWord=()=>{meas.font=`900 100px "Big Shoulders Display"`;const mm=meas.measureText(WORD),wpe=mm.width/100,cap=(meas.measureText('M').actualBoundingBoxAscent||72)/100;
    const navB=nav.getBoundingClientRect().bottom/k0,vh=H/k0,WB=R3port?Math.min(410,Math.max(240,yoff+.4*vh)):Math.min(410,Math.max(380,yoff+.5*vh));
    const fs=Math.max(40,Math.min(.625*IW/wpe,.92*(W/k0)/wpe,(WB-yoff-(navB+.04*vh))/((cap+.42)*1.06)));
    const s=ZW/FX,sc2=fs/F*s,bv=WB-EXT;const yb=-(bv-CY)*s;
    let tot=letters.reduce((a,l)=>a+l.L.w,0)*sc2,x=-tot/2;
    letters.forEach(l=>{const L=l.L;l.m.scale.set(L.cw*sc2,L.ch*sc2,1);l.bx=x+L.w*sc2/2;l.by=yb+(L.ch/2-(L.pad+L.asc))*-sc2;l.em=fs*s;x+=L.w*sc2;l.m.position.set(l.bx,l.by,-ZW)});
    const kf=.15*fs,ks=kf/F*s;kick.scale.set(KL.cw*ks,KL.ch*ks,1);
    const kb=bv-cap*fs-.26*fs;kick.userData.by=-(kb-CY)*s+(KL.ch/2-(KL.pad+KL.asc))*-ks;kick.userData.em=kf*s;kick.position.set(0,kick.userData.by,-ZW);
    word.userData.h=CH*s};
  const resize=()=>{W=scene.clientWidth;H=scene.clientHeight;k0=Math.max(Math.min(W/IW,H/700),H/CH);const port=W/H<.9;if(port)k0=W/Math.min(IW,720*Math.max(1,(W/H)/.46));
    const sf=Math.max(0,(W/k0-IW)/2/(W/k0));scene.style.setProperty('--sf',(sf*100).toFixed(2)+'%');scene.classList.toggle('wide',sf>0);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,W<820?1.5:2));renderer.setSize(W,H,false);
    const vw=W/k0,vh=H/k0;yoff=port?Math.max(-340,Math.min(120,1185-vh)):Math.max(0,Math.min(790-vh,CH-vh));R3port=port;cam.aspect=1;cam.setViewOffset(1248,1248,(1248-vw)/2,yoff,vw,vh);cam.updateProjectionMatrix();layoutWord();if(!R)rainSize()};
  resize();let rw=W,rh=H;addEventListener('resize',()=>{const w=scene.clientWidth,h=scene.clientHeight;if(w===rw&&Math.abs(h-rh)<140)return;rw=w;rh=h;resize()});
  return{T,renderer,sc,cam,skyM,fgM:[solid.material,soft.material],letters,kick,word,resize};
};

/* camera poses: aerial over the plaza star -> rest; scroll flies toward the doors */
const pose=(t,p)=>{
  const a=seg(t,[[1.25,0,E.tilt],[2.85,1]]),r=seg(t,[[1.25,0,E.rot],[2.85,1]]);
  let x=0,y=2.6*(1-a),z=-12*(1-a),rx=-1.3*(1-r);
  z+=seg(t,[[2.9,0,E.push],[4.6,-2.2],[4.9,-2.2,E.io],[6.9,0]]);
  const p2=clamp(p/.43),e=p2<.5?2*p2*p2:1-Math.pow(-2*p2+2,2)/2;
  z+=-6.5*e;y+=.32*e;rx+=.035*e;x+=Math.sin(p2*Math.PI)*.55;
  return{x:x+tx*.9,y:y-ty*.35,z,rx:rx-ty*.01,ry:-tx*.018};
};
const P0=0,TOT=7.9;let lastBest=0;let clockT=R?TOT:0;
const frame=()=>{
  if(!R3)return;
  const r=V.getBoundingClientRect(),tot=V.offsetHeight-H,p=clamp(-r.top/tot),t=clockT-P0;
  if(live){tx+=(mx-tx)*.05;ty+=(my-ty)*.05}
  storm=R?0:clamp((p-.47)/.36);const now=performance.now()/1000;
  const q=pose(t,p),c=R3.cam;c.position.set(q.x+Math.sin(now*11)*.03*storm,q.y+Math.sin(now*17.3)*.018*storm,q.z);c.rotation.set(q.rx,q.ry,Math.sin(now*6.7)*.004*storm);
  R3.skyM.color.setScalar((1-.52*storm)*(1+flashV));R3.fgM.forEach(m=>m.color.setScalar((1-.4*storm)*(1+flashV*.35)));
  mistEl.style.opacity=.7*storm;boltEl.style.opacity=Math.min(1,flashV*(.3+.6*storm));
  const wf=1-clamp((p-.04)/.12),drift=seg(t,[[3,.06,bez(.3,0,.4,1)],[4.8,0]])*R3.word.userData.h;
  R3.letters.forEach((l,i)=>{const u=E.rv(clamp((t-2.45-i*.054)/.7));l.m.material.opacity=u*wf;l.m.position.y=l.by+(1-u)*-.14*l.em-drift});
  const ku=E.rv(clamp((t-2.45)/.65));R3.kick.material.opacity=ku*wf;R3.kick.position.y=R3.kick.userData.by-(1-ku)*.5*R3.kick.userData.em-drift;
  R3.renderer.render(R3.sc,c);
  if(R)return;
  let best=0;
  cds.forEach((el,i)=>{const pc=+el.dataset.p,d=p-pc,o=1-clamp((Math.abs(d)-.035)/.05);
    el.style.opacity=o;const x=W<760?0:+el.dataset.x*W;el.style.transform=`translate(-50%,-50%) translate3d(${x-tx*14}px,${-d*520+H*.03}px,0)`;
    if(o>.5)best=i+1});
  if(best!==lastBest){if(best>=3&&best>lastBest)strike(1.3);lastBest=best}
  sub.style.opacity=1-clamp(p/.025);fade.style.opacity=p>.92?(p-.92)/.08:0;
  prog.style.width=(p*100)+'%';actl.textContent=names[best];cue.style.opacity=p>.02?0:1;
};

/* ---------- DOM part of the intro (Web Animations, same master clock) ---------- */
const anims=[];
const A=(el,pts)=>{const kf=[{...pts[0][1],offset:0}];
  pts.forEach(([t,p,e])=>kf.push({...p,offset:clamp((t+P0)/TOT),easing:e||'linear'}));
  kf.push({...pts[pts.length-1][1],offset:1});
  const a=el.animate(kf,{duration:TOT*1000,fill:'both'});a.pause();a.currentTime=0;anims.push(a)};
const buildDOM=()=>{
  const io='cubic-bezier(.45,0,.55,1)',rv='cubic-bezier(.2,.65,.3,1)';
  A(nav,[[2.45,{opacity:0,transform:'translateY(-6px)'},'ease-out'],[2.75,{opacity:1,transform:'translateY(0)'}]]);
  A(rain,[[2.4,{opacity:0}],[3.3,{opacity:.85}]]);
  A(shade,[[2.9,{opacity:0},'ease-in-out'],[3.7,{opacity:1}]]);
  A($('#sub2'),[[4.6,{opacity:0,transform:'translateY(14px)'},rv],[5.5,{opacity:1,transform:'translateY(0)'}]]);
};
const strike=amp=>{if(document.hidden||!R3||R)return;const t0=performance.now(),A2=amp||(.55+.9*storm);
  const f=now=>{const u=(now-t0)/700;flashV=A2*(u<.12?u/.12:u<.3?1-(u-.12)/.18*.9:u<.42?.1+(u-.3)/.12*.5:u<1?.6*(1-(u-.42)/.58):0);if(u<1)requestAnimationFrame(f);else flashV=0};requestAnimationFrame(f)};
const lightning=()=>{strike();setTimeout(lightning,storm>.05?1300+Math.random()*2600:8000+Math.random()*9000)};
const finish=()=>{V.classList.remove('intro');document.body.classList.remove('intro');live=true;setTimeout(lightning,4000)};
const fallback=()=>{V.classList.add('nogl');V.classList.remove('intro');document.body.classList.remove('intro');$('#fallback').hidden=false;live=false};

const ready=Promise.all([document.fonts.load('900 100px "Big Shoulders Display"').catch(()=>{}),document.fonts.load('300 100px "Public Sans"').catch(()=>{}),document.fonts.ready]);
if(R){V.classList.add('static');V.classList.remove('intro');document.body.classList.remove('intro')}
else addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
/* ---------- prelude: dark welcome -> portrait -> walk into the light ---------- */
const pre=$('#prelude'),walk=$('#walk');let preTimers=[],preAnims=[],preEnd;
const preDone=new Promise(r=>preEnd=r);
const an=(el,kf,d,ease)=>{const a=el.animate(kf,{duration:d*1000,fill:'forwards',easing:ease||'cubic-bezier(.2,.65,.3,1)'});preAnims.push(a);return a};
const at=(t,f)=>preTimers.push(setTimeout(f,t*1000));
const msgIn=el=>an(el,[{opacity:0,filter:'blur(10px)',transform:'translate(-50%,-44%)'},{opacity:1,filter:'blur(0px)',transform:'translate(-50%,-50%)'}],1.1);
const msgOut=el=>an(el,[{opacity:1,filter:'blur(0px)'},{opacity:0,filter:'blur(8px)'}],.7,'ease-in');
const closePrelude=fast=>{preTimers.forEach(clearTimeout);document.body.classList.remove('locked');
  pre.animate([{opacity:1},{opacity:0}],{duration:fast?450:1100,fill:'forwards',easing:'ease-out'}).finished.then(()=>{pre.remove();try{walk.pause()}catch(e){}});preEnd()};
/* barely-there storm behind the intro */
const prc=$('#prain'),pctx=prc.getContext('2d');let pdrops=[],pon=true;
const prSize=()=>{const d=Math.min(2,devicePixelRatio||1);prc.width=innerWidth*d;prc.height=innerHeight*d;pctx.setTransform(d,0,0,d,0,0);
  pdrops=Array.from({length:Math.round(innerWidth*innerHeight/9000)},()=>({x:Math.random()*innerWidth*1.3,y:Math.random()*innerHeight,l:12+Math.random()*16,v:9+Math.random()*7,a:.025+Math.random()*.05}))};
prSize();addEventListener('resize',prSize);
const prDraw=()=>{if(!pon)return;const W2=innerWidth,H2=innerHeight;pctx.clearRect(0,0,W2,H2);pctx.lineWidth=1;
  for(const q of pdrops){q.y+=q.v;q.x-=q.v*.2;if(q.y>H2){q.y=-q.l;q.x=Math.random()*W2*1.3}pctx.strokeStyle=`rgba(200,210,235,${q.a})`;pctx.beginPath();pctx.moveTo(q.x,q.y);pctx.lineTo(q.x-q.l*.2,q.y+q.l);pctx.stroke()}
  requestAnimationFrame(prDraw)};
const pthunder=()=>{if(!pon)return;$('#pbolt').animate([{opacity:0},{opacity:.09,offset:.12},{opacity:.01,offset:.3},{opacity:.06,offset:.42},{opacity:0}],{duration:800});preTimers.push(setTimeout(pthunder,3500+Math.random()*4500))};
const walkImg=$('#walkImg');let door=walk;const mobileDoor=innerWidth<820||matchMedia('(pointer:coarse)').matches;
if(mobileDoor){walk.removeAttribute('autoplay');walk.preload='none';try{walk.pause()}catch(e){}walk.style.display='none';const pre2=new Image();pre2.src='portal.webp'}
const useImgDoor=()=>{if(door===walkImg)return;door=walkImg;walk.style.display='none';walkImg.src='portal.webp';an(walkImg,[{opacity:0},{opacity:1}],.6,'ease-out')};
const doorBox=()=>{const W2=innerWidth,H2=innerHeight,sc=Math.max(W2/1280,H2/960),dw=1280*sc,dh=960*sc,ox=(W2-dw)*.5,oy=(H2-dh)*.55;return{ox,oy,dw,dh}};
const runPrelude=()=>{scrollTo(0,0);requestAnimationFrame(prDraw);preTimers.push(setTimeout(pthunder,1800));
  at(.6,()=>msgIn($('#m1')));at(2.6,()=>msgOut($('#m1')));
  at(3.0,()=>msgIn($('#m2')));at(5.4,()=>msgOut($('#m2')));
  at(5.8,()=>{/* the great door opens from the floor up, smoke already rolling out */
    const b=doorBox(),c=$('#dcover');
    Object.assign(c.style,{left:(b.ox+.418*b.dw)+'px',width:(.164*b.dw)+'px',top:(b.oy+.33*b.dh)+'px',height:(.455*b.dh)+'px',opacity:1});
    if(mobileDoor)useImgDoor();else{try{walk.currentTime=0}catch(e){}const pl=walk.play();if(pl&&pl.catch)pl.catch(()=>useImgDoor());
      setTimeout(()=>{if(door===walk&&(walk.paused||walk.readyState<3))useImgDoor()},500)}
    an(door,[{opacity:0},{opacity:1}],1.1,'ease-out');
    an(c,[{height:(.455*b.dh)+'px'},{height:(.455*b.dh)+'px',offset:.25},{height:'0px'}],2.8,'cubic-bezier(.55,0,.35,1)')});
  at(8.8,()=>{/* super zoom straight through the door of light */
    const b=doorBox();door.style.transformOrigin=`${b.ox+.5*b.dw}px ${b.oy+.56*b.dh}px`;
    an(door,[{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(14)',filter:'brightness(1.6)'}],1.7,'cubic-bezier(.7,0,.85,.5)');
    an($('#plflash'),[{opacity:0},{opacity:0,offset:.45},{opacity:1}],1.7,'ease-in')});
  at(10.5,()=>{pon=false;closePrelude(false)});
};
$('#skip').addEventListener('click',()=>{pon=false;preAnims.forEach(a=>a.cancel());closePrelude(true)});
/* mobile menu */
const onNav=()=>nav.classList.toggle('solid',V.getBoundingClientRect().bottom<130);addEventListener('scroll',onNav,{passive:true});onNav();
const burger=$('#burger'),menu=$('#menu');
const setMenu=o=>{document.body.classList.toggle('menu-open',o);burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Cerrar menú':'Abrir menú');menu.setAttribute('aria-hidden',!o)};
burger.addEventListener('click',()=>setMenu(!document.body.classList.contains('menu-open')));
menu.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
addEventListener('resize',()=>{if(innerWidth>820)setMenu(false)});

let seen=false;try{seen=localStorage.getItem('tp.intro')==='1';localStorage.setItem('tp.intro','1')}catch(e){}
if(R||seen||/^#p-/.test(location.hash)){pon=false;pre.remove();document.body.classList.remove('locked');preEnd()}else runPrelude();
preDone.then(()=>setTimeout(()=>{if(!R3){document.body.classList.remove('intro');nav.style.opacity=1}},1500));
ready.then(async()=>{
  W=scene.clientWidth;H=scene.clientHeight;
  try{if(!THREEok)throw 0;R3=await build3D()}catch(e){fallback();return}
  if(R){frame();addEventListener('resize',()=>requestAnimationFrame(frame));return}
  buildDOM();
  let vis=true;new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(V);
  const loop=()=>{if(vis){frame();rainDraw()}requestAnimationFrame(loop)};loop();
  await preDone;
  const t0=performance.now()-900;
  const clock=now=>{clockT=Math.max(0,Math.min(TOT,(now-t0)/1000));anims.forEach(a=>a.currentTime=clockT*1000);if(clockT<TOT)requestAnimationFrame(clock);else finish()};
  requestAnimationFrame(clock);
});
}
