// Original device illustrations for CellExpress. Generic geometry, no maker logos.
import * as T from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.0;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const C=h=>new T.Color(h), mix=(a,b,t)=>'#'+C(a).lerp(C(b),t).getHexString();
const lum=h=>{const c=C(h).convertLinearToSRGB();return .3*c.r+.59*c.g+.11*c.b};
// studio: softboxes on a dim room
function studio(){const s=new T.Scene();
 s.add(new T.Mesh(new T.SphereGeometry(60,32,16),new T.MeshBasicMaterial({color:new T.Color(.42,.43,.44),side:T.BackSide})));
 const p=(x,y,z,w,h,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i,i,i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 p(-34,10,16,12,54,5);p(34,6,10,9,54,4);p(0,42,6,50,16,3.2);p(-8,4,46,10,40,1.5);p(30,-6,-26,14,40,2);p(0,-40,0,60,60,.75);
 p(20,14,40,3,50,.03);p(-20,0,-40,18,60,.12);
 const g=new T.PMREMGenerator(R);return g.fromScene(s,.012,.1,200).texture}
const ENV=studio();
function shape(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;const q=Array.isArray(r)?r:[r,r,r,r];// tl tr br bl
 const [a,b,c,d]=q,k=.36;s.moveTo(x+d,y);s.lineTo(x+w-c,y);s.bezierCurveTo(x+w-c*k,y,x+w,y+c*k,x+w,y+c);s.lineTo(x+w,y+h-b);s.bezierCurveTo(x+w,y+h-b*k,x+w-b*k,y+h,x+w-b,y+h);s.lineTo(x+a,y+h);s.bezierCurveTo(x+a*k,y+h,x,y+h-a*k,x,y+h-a);s.lineTo(x,y+d);s.bezierCurveTo(x,y+d*k,x+d*k,y,x+d,y);return s}
function ext(s,d,b,m,seg=10){let g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:seg,curveSegments:40});
 g.translate(0,0,-(d-2*b)/2);g=toCreasedNormals(g,.7);const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
const slab=(w,h,d,r,b,m,seg)=>ext(shape(w,h,r),d,b,m,seg);
const phys=o=>new T.MeshPhysicalMaterial(o);
const metal=(h,r=.3)=>phys({color:C(h),metalness:.85,roughness:r});
const glass=(h,r=.32)=>phys({color:C(h),metalness:.12,roughness:r,clearcoat:.55,clearcoatRoughness:.22});
const black=()=>phys({color:'#050607',roughness:.12,metalness:0,clearcoat:1,clearcoatRoughness:.03});
function face(w,h,r,tex,uv=[0,0,1,1]){const g=new T.ShapeGeometry(shape(w,h,r),40),p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++)u.setXY(i,uv[0]+(p.getX(i)/w+.5)*uv[2],uv[1]+(p.getY(i)/h+.5)*uv[3]);
 return new T.Mesh(g,phys({color:'#000',emissive:'#fff',emissiveMap:tex,emissiveIntensity:.92,roughness:.3,specularIntensity:.12}))}
// original wallpaper: folded light bands in the finish hue
function wall(hex,w,h,opt={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 const hs={};C(hex).getHSL(hs);const H=Math.round(hs.h*360),ch=C(hex).convertLinearToSRGB(),cr=Math.max(ch.r,ch.g,ch.b)-Math.min(ch.r,ch.g,ch.b),S=cr<.05?7:Math.round(Math.min(62,hs.s*100*1.1+(hs.s>.06?14:0))*Math.min(1,cr/.16));
 const col=(l,dh=0,a=1)=>`hsla(${H+dh},${S}%,${l}%,${a})`;
 let g=x.createLinearGradient(0,0,w*.4,h);g.addColorStop(0,col(13));g.addColorStop(1,col(30,14));x.fillStyle=g;x.fillRect(0,0,w,h);
 const n=9,m=Math.max(w,h);for(let i=0;i<n;i++){const t=i/(n-1);x.save();x.translate(w*(1.12-.1*t),h*(1.02-.02*t));x.rotate(-.5+t*.42);
  const r=m*(1.02-.098*i);g=x.createLinearGradient(-r,-r*.2,r*.1,r*.3);g.addColorStop(0,col(20+t*46,-10+t*30));g.addColorStop(.45,col(44+t*34,-6+t*30));g.addColorStop(1,col(10+t*22,t*24));
  x.shadowColor=col(5,0,.55);x.shadowBlur=m*.045;x.shadowOffsetX=-m*.012;x.fillStyle=g;x.beginPath();x.ellipse(0,0,r*.82,r*.6,0,0,7);x.fill();x.restore()}
 if(opt.time){x.fillStyle='rgba(255,255,255,.95)';x.textAlign='center';x.font=`500 ${opt.time}px IS`;x.fillText('10:24',w*(opt.tx||.5),opt.ty);x.font=`500 ${opt.time*.24}px IS`;x.fillText('Friday 1 January',w*(opt.tx||.5),opt.ty-opt.time*.98)}
 if(opt.draw)opt.draw(x,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
function lens(r,ring){const g=new T.Group();const cyl=(ra,rb,h,m,z)=>{const o=new T.Mesh(new T.CylinderGeometry(ra,rb,h,72),m);o.rotation.x=Math.PI/2;o.position.z=z;o.castShadow=true;g.add(o)};
 const tor=(ra,t,m,z)=>{const o=new T.Mesh(new T.TorusGeometry(ra,t,20,90),m);o.position.z=z;g.add(o)};
 cyl(r,r*1.02,.2,metal(ring,.2),.1);tor(r*.95,r*.05,metal(ring,.15),.2);cyl(r*.88,r*.88,.02,phys({color:'#050607',roughness:.15,specularIntensity:.35}),.2);
 tor(r*.66,r*.05,phys({color:'#15181c',metalness:.9,roughness:.25}),.212);cyl(r*.5,r*.5,.012,phys({color:'#0a1024',metalness:0,roughness:.05,specularIntensity:.5}),.216);
 cyl(r*.2,r*.2,.014,phys({color:'#010104',roughness:.1,specularIntensity:.2}),.22);
 const s=new T.Mesh(new T.CircleGeometry(r*.075,24),new T.MeshBasicMaterial({color:'#aebfe0'}));s.position.set(-r*.26,r*.28,.232);g.add(s);return g}
function flash(r){const o=new T.Mesh(new T.CylinderGeometry(r,r,.03,40),phys({color:'#f6ecd0',roughness:.35,clearcoat:1}));o.rotation.x=Math.PI/2;return o}
function camera3(g,o,W,H,D,hex,fr){ // built on +z then mirrored to the back; layouts follow each model
 const {cam}=o,b=new T.Group(),z=D/2;const put=(o,x,y,zz)=>{o.position.set(x,y,zz);b.add(o)};const dot=(x,y,zz,r)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,.03,40),black());m.rotation.x=Math.PI/2;put(m,x,y,zz)};
 if(cam=='pro'){const pw=W-.42,ph=W*.555,py=H/2-.21-ph/2;put(slab(pw,ph,.34,1.25,.15,metal(hex,.36)),0,py,z+.08);const L=.83,lx=-pw/2+1.28,s=1.02,zt=z+.25;
  put(lens(L,fr),lx,py+s,zt);put(lens(L,fr),lx,py-s,zt);put(lens(L,fr),lx+1.86,py,zt);put(flash(.27),pw/2-.85,py+.98,zt);dot(pw/2-.85,py-.98,zt,.28)}
 if(cam=='bar'){const pw=W-.5,ph=2.15,py=H/2-.27-ph/2;put(slab(pw,ph,.34,1.05,.16,glass(hex,.22)),0,py,z+.1);put(lens(.86,fr),-pw/2+1.2,py,z+.27);put(flash(.26),pw/2-1,py,z+.28)}
 if(cam=='dual'){const pw=2.1,ph=4.15,px=-W/2+.42+pw/2,py=H/2-.42-ph/2;put(slab(pw,ph,.16,1.04,.07,glass(hex,.14)),px,py,z+.05);put(lens(.8,fr),px,py+1.0,z+.12);put(lens(.8,fr),px,py-1.0,z+.12);put(flash(.24),px+1.6,py+.0,z+.02)}
 if(cam=='tri'||cam=='diag'||cam=='two'){const pw=W*(cam=='tri'?(o.front=='island'?.49:o.front=='notch-s'?.47:.42):cam=='diag'?.42:.4),px=-W/2+.36+pw/2,py=H/2-.36-pw/2,L=pw*(cam=='tri'?.225:.222),q=pw*.235,zt=z+.14;
  put(slab(pw,pw,.2,pw*.29,.08,glass(hex,cam=='tri'?.14:.6)),px,py,z+.05);
  if(cam=='diag'){put(lens(L,fr),px-q,py+q,zt);put(lens(L,fr),px+q,py-q,zt);put(flash(pw*.085),px+q,py+q,zt+.02);dot(px-q,py-q,zt+.01,.05)}
  else{put(lens(L,fr),px-q,py+q,zt);put(lens(L,fr),px-q,py-q,zt);
   if(cam=='two'){put(flash(pw*.085),px+q,py+q*.55,zt+.02);dot(px+q,py-q*.6,zt+.01,.05)}else{put(lens(L,fr),px+q,py,zt);put(flash(pw*.075),px+q*1.02,py+q*1.42,zt+.02);if(o.front!='notch'||o.edge=='flat')dot(px+q*1.02,py-q*1.42,zt+.02,pw*.075);else dot(px+q*1.02,py-q*1.42,zt+.01,.05)}}}
 if(cam=='pill'){const pw=1.35,ph=3.25,px=-W/2+.55+pw/2,py=H/2-.55-ph/2;put(slab(pw,ph,.18,.66,.07,glass(hex,.14)),px,py,z+.04);put(lens(.55,fr),px,py+.98,z+.09);put(lens(.55,fr),px,py-.98,z+.09);put(flash(.2),px,py,z+.15)}
 if(cam=='wide'){const pw=3.05,ph=1.32,px=-W/2+.6+pw/2,py=H/2-.62-ph/2;put(slab(pw,ph,.18,.64,.08,metal(hex,.3)),px,py,z+.04);put(lens(.5,fr),px-.85,py,z+.09);put(lens(.5,fr),px+.85,py,z+.09);put(flash(.23),px+pw/2+.5,py,z+.02)}
 if(cam=='one'){const px=-W/2+1.2,py=H/2-1.2;put(slab(1.3,1.3,.16,.64,.07,metal(fr,.25)),px,py,z+.03);put(lens(.5,fr),px,py,z+.06);dot(px+.92,py,z+.01,.05);put(flash(.22),px+1.4,py,z+.02)}
 b.rotation.y=Math.PI;g.add(b)}
function phone(o,hex){const g=new T.Group(),{w:W,h:H,d:D,cam}=o,home=o.front=='home',round=o.edge=='round',r=home?1.12:1.42,dark=lum(hex)<.3;
 const fr=cam=='pro'||home?hex:mix(hex,dark?'#4a4c50':'#ffffff',.16),e=round?.34:cam=='bar'?.2:.13,pol=o.frame=='steel'?.15:.3,cut=round?.42:.24;
 g.add(slab(W,H,D,r,e,metal(fr,pol),16));
 const bm=o.back=='metal'?metal(hex,home?.34:.42):glass(hex,o.back=='matte'?.58:.16);const back=slab(W-cut,H-cut,.06,r-cut/2,.03,bm);back.position.z=-D/2;g.add(back);
 if(cam=='pro'){const p=slab(W-.95,H*.53,.03,.95,.012,glass(mix(hex,dark?'#ffffff':'#8a9098',.04),.6));p.position.set(0,-H*.165,-D/2-.03);g.add(p)}
 const fc=round?.42:.16,fm=o.whiteFace?phys({color:'#f1f1ef',roughness:.14,clearcoat:1,clearcoatRoughness:.03}):black();const fg=slab(W-fc,H-fc,.06,r-fc/2,.03,fm);fg.position.z=D/2;g.add(fg);
 const flat=(sh,x,y,c,z=.04)=>{const i=new T.Mesh(new T.ShapeGeometry(sh,40),new T.MeshBasicMaterial({color:c}));i.position.set(x,y,D/2+z);g.add(i)};
 if(home){const w=W*.872,h=w*16/9,tx=wall(hex,900,1600,{time:190,ty:400}),sc=face(w,h,.03,tx);sc.position.z=D/2+.034;g.add(sc);const m=(H-h)/2,by=-H/2+m*.5+.04;
  const rg=new T.Mesh(new T.TorusGeometry(.54,.035,16,80),metal(o.whiteFace?hex:'#55575b',.25));rg.position.set(0,by,D/2+.035);g.add(rg);flat(shape(1.05,.13,.065),0,H/2-m*.48,'#0a0a0b');flat(shape(.17,.17,.085),-.95,H/2-m*.48,'#15171c')}
 else{const bz=fc+(round?(cam=='two'?.44:.34):cam=='two'||cam=='diag'?.32:.26),tx=wall(hex,900,Math.round(900*H/W),{time:210,ty:480}),sc=face(W-bz,H-bz,r-bz/2,tx);sc.position.z=D/2+.034;g.add(sc);
  if(o.front=='island')flat(shape(2,.58,.29),0,H/2-.78,'#000');else{const nw=W*(o.front=='notch-s'?.375:.485),nh=.56;flat(shape(nw,nh,[.02,.02,.26,.26]),0,H/2-bz/2-nh/2+.02,'#000')}}
 const btn=(x,y,h)=>{const b=slab(.3,h,.1,.05,.03,metal(fr,.28));b.geometry.rotateY(Math.PI/2);b.position.set(x,y,0);g.add(b)};
 btn(W/2,H*.17,1.6);btn(-W/2,H*.2,1.0);btn(-W/2,H*.115,1.0);btn(-W/2,H*.285,.55);
 if(!round)for(const yy of [H*.36,-H*.36])for(const sx of [-1,1]){const l=new T.Mesh(new T.BoxGeometry(.012,.1,D-.24),new T.MeshStandardMaterial({color:mix(fr,'#777777',.35),roughness:.6}));l.position.set(sx*(W/2-.001),yy,0);g.add(l)}
 camera3(g,o,W,H,D,hex,fr);return g}
R.localClippingEnabled=true;
const D2=Math.PI/180;const place=(o,x,y,z,rx,ry,rz=0)=>{o.rotation.set(rx*D2,ry*D2,rz*D2);o.position.set(x,y,z);return o};

const grey=()=>phys({color:'#1a1b1d',roughness:.6,metalness:.3});
const soft=(h,r=.42)=>phys({color:C(h),roughness:r,clearcoat:.35,clearcoatRoughness:.35});
const at=(o,x,y,z,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
const tube=(pts,r,m,n=260)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));const o=new T.Mesh(new T.TubeGeometry(c,n,r,20),m);o.castShadow=o.receiveShadow=true;o.curve=c;return o};
const along=(o,p,t)=>{o.position.copy(p);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t.clone().normalize());return o};
function adapter(hex,a){const g=new T.Group(),m=soft(hex);const [W,H,D,r,b]={round:[4.3,4.3,3.6,1.5,.7],tall:[3.6,5.2,3.4,.7,.35],usba:[4.4,4.6,1.9,.8,.35]}[a.style]||[4.2,4.9,3.0,.95,.45];
 g.add(slab(W,H,D,r,b,m,20));const f=slab(W-b*2.1,H-b*2.1,.05,Math.max(.25,r-b),.02,soft(mix(hex,'#808080',.06),.6));f.position.z=D/2;g.add(f);
 if(a.style=='usba'){const o=slab(1.42,.62,.04,.06,.01,metal('#b9bbbc',.3));o.position.z=D/2+.03;const i=slab(1.24,.44,.05,.03,.01,grey());i.position.z=D/2+.04;const w=slab(1.08,.16,.05,.02,.01,phys({color:'#f2f2f0',roughness:.5}));w.position.set(0,.07,D/2+.06);g.add(o,i,w)}
 else{const o=slab(1.02,.42,.04,.2,.01,metal('#a9abac',.3));o.position.z=D/2+.03;const i=slab(.88,.29,.05,.14,.01,grey());i.position.z=D/2+.04;const w=slab(.6,.07,.05,.03,.01,phys({color:'#5a5c5f',roughness:.5}));w.position.z=D/2+.06;g.add(o,i,w)}
  if(!a.uk)return g; // plug pins only when the plug type is known
 const pin=(x,y,w,h,l)=>{const k=slab(w,h,l,.05,.03,metal('#d3c9ae',.24));k.position.set(x,y,-D/2-l/2+.1);g.add(k);const c=slab(w+.04,h+.04,l*.45,.05,.02,phys({color:'#17181a',roughness:.6}));if(y<0){c.position.set(x,y,-D/2-l*.2);g.add(c)}};
 pin(0,H*.24,.4,.8,2.2);pin(-1.1,-H*.2,.64,.4,1.75);pin(1.1,-H*.2,.64,.4,1.75);return g}
function powerbank(hex,a={}){const g=new T.Group(),W=6.9,H=14.2,D=a.big?2.9:1.7;g.add(slab(W,H,D,1.15,.42,metal(hex,.42),18));const f=slab(W-1,H-1,.04,.8,.015,phys({color:mix(hex,'#ffffff',.05),roughness:.65,metalness:.4}));f.position.z=D/2;g.add(f);
 for(let i=0;i<4;i++){const l=new T.Mesh(new T.CircleGeometry(.09,30),new T.MeshBasicMaterial({color:i<3?'#ffffff':'#6a6c70'}));l.position.set(-2.1+i*.42,-5.7,D/2+.03);g.add(l)}
 for(const x of [-1.5,1.2]){const o=slab(x<0?1.42:1.02,.42,.1,.12,.02,grey());o.position.set(x,H/2,0);o.rotation.x=-Math.PI/2;g.add(o)}const k=slab(.12,1.1,.5,.05,.03,metal(mix(hex,'#ffffff',.2),.3));k.position.set(W/2+.02,4,0);g.add(k);return g}
function buds(hex,a){const g=new T.Group(),m=phys({color:C(hex),roughness:.22,clearcoat:1,clearcoatRoughness:.08}),dk=grey(),tipm=phys({color:mix(hex,'#6d6f73',.35),roughness:.7});
 const [W,H,D,r,b]=a.style=='tall'?[4.7,5.6,2.5,1.5,1.1]:[6.2,4.5,2.6,2.2,1.2];const c=slab(W,H,D,r,b,m,28);c.position.set(0,H/2,-1.4);g.add(c);const sy=H*.64;
 const cut=slab(W,H,D,r,b,new T.MeshStandardMaterial({color:mix(hex,'#707274',.5),clippingPlanes:[new T.Plane(new T.Vector3(0,1,0),-sy),new T.Plane(new T.Vector3(0,-1,0),sy+.04)]}),28);cut.scale.setScalar(1.002);cut.position.copy(c.position);g.add(cut);
 const led=new T.Mesh(new T.CircleGeometry(.06,24),new T.MeshBasicMaterial({color:'#ffffff'}));led.position.set(0,H*.46,-1.4+D/2+.012);g.add(led);
 const bud=s=>{const q=new T.Group();const st=slab(.74,2.7,.5,.36,.2,m,14);st.position.y=1.2;q.add(st);const h=new T.Mesh(new T.SphereGeometry(.82,64,48),m);h.scale.set(1,.95,.8);h.position.set(s*.42,2.5,-.1);q.add(h);
  const n=new T.Mesh(new T.CylinderGeometry(.42,.55,.5,48),m);n.rotation.z=-s*1.25;n.position.set(s*1.12,2.68,-.05);q.add(n);const t=new T.Mesh(new T.SphereGeometry(.62,48,32),tipm);t.scale.set(.72,.98,.98);t.rotation.z=s*.3;t.position.set(s*1.5,2.8,-.05);q.add(t);
  const v=slab(.16,.6,.06,.08,.02,dk);v.position.set(0,2.05,.26);q.add(v);q.traverse(o=>{o.castShadow=o.receiveShadow=true});return q};
 g.add(at(bud(1),-W/2-1.5,.1,1.0,0,.35,.08),at(bud(-1),W/2+1.5,.1,1.0,0,-.35,-.08));return g}
function wired(hex,a){const g=new T.Group(),m=phys({color:C(hex),roughness:.2,clearcoat:1,clearcoatRoughness:.06}),w=soft(hex,.5),dk=grey();
 const bud=s=>{const b=new T.Group();const st=new T.Mesh(new T.CapsuleGeometry(.24,2.3,14,40),m);st.position.y=-1.3;b.add(st);const h=new T.Mesh(new T.SphereGeometry(.8,64,48),m);h.scale.set(1.0,.86,.8);h.position.set(s*.32,.35,.1);b.add(h);const t=new T.Mesh(new T.SphereGeometry(.52,48,32),m);t.position.set(s*.85,.45,.34);b.add(t);const r=new T.Mesh(new T.SphereGeometry(.38,40,30),dk);r.scale.set(.6,1,.9);r.position.set(s*1.16,.5,.46);b.add(r);b.traverse(o=>{o.castShadow=o.receiveShadow=true});return b};
 g.add(at(bud(1),-2.5,4.6,.4,0,.25,.12),at(bud(-1),2.5,4.6,.4,0,-.25,-.12));
 const j=[0,-2.2,0];g.add(tube([[-2.2,2.0,.4],[-2.5,.4,.3],[-1.2,-1.1,.1],j],.085,w,120),tube([[2.2,2.0,.4],[2.5,.4,.3],[1.2,-1.1,.1],j],.085,w,120));const sp=new T.Mesh(new T.CapsuleGeometry(.17,.7,10,30),m);sp.position.set(0,-2.5,0);g.add(sp);
 const rm=slab(.42,1.5,.26,.2,.1,m);rm.position.set(2.42,.7,.36);g.add(rm);
 const t=tube([[0,-2.8,0],[-.2,-4.6,.2],[-2.6,-6,.4],[-4.6,-4.4,.5],[-3.4,-2.6,.3],[-1,-3.8,.6],[1.4,-5.6,.7],[4.0,-5.4,.5]],.12,w,300);g.add(t);
 const q=new T.Group(),bd=new T.Mesh(new T.CapsuleGeometry(.27,1.1,12,40),m);bd.position.y=.7;q.add(bd);if(a.plug=='flat'){const p=slab(.66,.68,.16,.12,.05,metal('#c9cbcc',.2));p.position.y=1.8;q.add(p)}else{const p=new T.Mesh(new T.CylinderGeometry(.13,.13,1.3,40),metal('#cfd1d2',.18));p.position.y=2.05;q.add(p);for(const y of [1.95,2.25]){const k=new T.Mesh(new T.CylinderGeometry(.133,.133,.05,40),dk);k.position.y=y;q.add(k)}const tp=new T.Mesh(new T.ConeGeometry(.13,.2,40),metal('#cfd1d2',.18));tp.position.y=2.8;q.add(tp)}
 g.add(along(q,t.curve.getPoint(1),t.curve.getTangent(1)));return g}
function headset(hex,a={}){const g=new T.Group(),m=soft(hex,.55),mt=metal(a.accent||'#b9bbbd',.28),pad=phys({color:'#17181a',roughness:.85,sheen:.4});
 const band=(r,t,x)=>{const p=[];for(let i=0;i<=40;i++){const a=Math.PI*(i/40);p.push([Math.cos(a)*r,Math.sin(a)*r*1.08+2.2,0])}const o=tube(p,t,x,200);o.scale.z=2.4;return o};g.add(band(6.4,.3,m),band(5.95,.26,pad));
 for(const s of [-1,1]){const y=slab(.35,3.6,.7,.15,.08,mt);y.position.set(s*6.42,1.1,0);g.add(y);const cp=new T.Group();const c=new T.Mesh(new T.CylinderGeometry(2.35,2.6,1.1,90),m);cp.add(c);const rg=new T.Mesh(new T.TorusGeometry(2.0,.05,16,90),mt);rg.rotation.x=Math.PI/2;rg.position.y=.56;cp.add(rg);const p=new T.Mesh(new T.TorusGeometry(1.75,.68,30,90),pad);p.rotation.x=Math.PI/2;p.position.y=-.8;cp.add(p);const d=new T.Mesh(new T.CylinderGeometry(1.5,1.5,.1,60),grey());d.position.y=-.8;cp.add(d);cp.rotation.z=-s*Math.PI/2;cp.scale.set(1.12,1,1);cp.position.set(s*6.5,-1.2,0);g.add(cp)}
 const b=tube([[-6.9,-2.4,1.2],[-6.8,-3.8,3.2],[-5.4,-4.6,5.2],[-3.6,-4.7,6.2]],.13,m,120);g.add(b);const mc=new T.Mesh(new T.CapsuleGeometry(.34,.8,12,40),pad);g.add(along(mc,b.curve.getPoint(1),b.curve.getTangent(1)));
 g.add(tube([[-6.6,-3.7,0],[-6.5,-6,.2],[-3.4,-7.6,.6],[0,-7,.8],[3.5,-7.9,.6]],.12,m,200));g.traverse(o=>{o.castShadow=o.receiveShadow=true});return g}
function weave(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=(i+j)%4<2,X=i*32,Y=j*32;const g=v?x.createLinearGradient(X,Y,X+32,Y):x.createLinearGradient(X,Y,X,Y+32);const a=v?'#5c5e62':'#303135';g.addColorStop(0,'#0f1011');g.addColorStop(.5,a);g.addColorStop(1,'#0f1011');x.fillStyle=g;x.fillRect(X,Y,32,32)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.1,1.1);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
const cyl=(a,b,h,m,seg=80)=>{const o=new T.Mesh(new T.CylinderGeometry(a,b,h,seg),m);o.castShadow=o.receiveShadow=true;return o};
const white=()=>phys({color:'#f2f2f0',roughness:.5});
function tail(kind,m){const g=new T.Group(),steel=metal('#c9cbcc',.22),B={usb:[1.55,2.3,.78],c:[1.02,2,.58],lightning:[.8,1.7,.5],micro:[1.0,1.8,.62]}[kind];const b=slab(B[0],B[1],B[2],B[2]*.42,.12,m);b.position.y=-B[1]/2;g.add(b);
 if(kind=='usb'){const t=slab(1.2,1.25,.45,.05,.03,steel);t.position.y=.6;g.add(t);const i=slab(1.04,.06,.32,.02,.01,grey());i.position.y=1.23;g.add(i);for(const s of [-1,1]){const h=slab(.2,.2,.47,.02,.01,grey());h.position.set(s*.28,.8,0);g.add(h)}}
 if(kind=='c'){const t=slab(.83,.72,.25,.1,.05,steel);t.position.y=.32;g.add(t)}
 if(kind=='lightning'){const t=slab(.66,.72,.15,.12,.05,steel);t.position.y=.32;g.add(t);for(let i=0;i<6;i++){const p=slab(.055,.3,.16,.02,.005,metal('#d8b566',.25));p.position.set(-.21+i*.084,.4,0);g.add(p)}}
 if(kind=='micro'){const s=new T.Shape([[-.34,-.1],[.34,-.1],[.34,.02],[.24,.1],[-.24,.1],[-.34,.02]].map(a=>new T.Vector2(...a)));const t=ext(s,.62,.01,steel);t.rotation.x=-Math.PI/2;t.position.y=.3;g.add(t)}
 return g}
function braidTex(hex){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=mix(hex,'#000000',.4);x.fillRect(0,0,64,64);x.lineWidth=13;for(const [d,k] of [[1,.22],[-1,.06]]){x.strokeStyle=mix(hex,'#ffffff',k);for(let i=-2;i<4;i++){x.beginPath();x.moveTo(i*32,d>0?0:64);x.lineTo(i*32+64,d>0?64:0);x.stroke()}}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
function cable(hex,a={}){const g=new T.Group(),m=soft(hex,.5),R0=a.braid?.2:.17;let w=m;if(a.braid){const t=braidTex(hex);t.repeat.set(330,4);w=phys({map:t,color:'#ffffff',roughness:.85})}
 const pts=[[-7,-3.6,.8],[-5.4,-4.9,.5]];for(let i=0;i<=54;i++){const q=-Math.PI*.62+i/18*Math.PI*2,r=4.4+Math.sin(i*1.7)*.1+(i/54)*.35;pts.push([Math.cos(q)*r,Math.sin(q)*r,(i/54-.5)*1.3+Math.sin(i*.9)*.1])}
 pts.push([2.6,-5.4,.9],[5.6,-5.2,1.0],[7.2,-3.6,1.0]);const t=tube(pts,R0,w,900);g.add(t);const c=t.curve,pm=a.braid?metal(hex,.4):m;
 const end=(k,u,s)=>{const d=c.getTangent(u).multiplyScalar(s),p=c.getPoint(u);if(k!='trio')return g.add(along(new T.Group().add(at(tail(k,pm),0,1.9,0)),p,d));
  const j=slab(1.1,1.4,.6,.3,.12,pm);g.add(along(new T.Group().add(at(j,0,.4,0)),p,d));[['lightning',-.55],['c',0],['micro',.5]].forEach(([k,an],i)=>{const e=d.clone().applyAxisAngle(new T.Vector3(0,0,1),an),q=p.clone().addScaledVector(d,.9),z=q.clone().addScaledVector(e,2.0);g.add(tube([q.toArray(),q.clone().addScaledVector(d,.5).addScaledVector(e,.4).toArray(),z.toArray()],R0*.8,a.braid?soft(hex,.8):m,40));g.add(along(new T.Group().add(at(tail(k,pm),0,1.7,0)),z,e))})};
 end(a.a||'usb',0,-1);end(a.b||'c',1,1);const st=slab(.75,1.5,1.9,.2,.1,soft('#2b2c2f',.8));st.position.set(4.62,0,0);g.add(st);return g}
function skin(tex,hex){ // original surface textures, no maker artwork
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;
 if(tex=='leather'){x.fillStyle=hex;x.fillRect(0,0,512,512);for(let i=0;i<5200;i++){const X=rnd()*512,Y=rnd()*512,r=2+rnd()*5;x.strokeStyle=rnd()>.5?mix(hex,'#000000',.22):mix(hex,'#ffffff',.1);x.globalAlpha=.4;x.lineWidth=1;x.beginPath();x.ellipse(X,Y,r,r*.7,rnd()*3,0,7);x.stroke()}}
 if(tex=='cloth'){for(let i=0;i<64;i++)for(let j=0;j<64;j++){x.fillStyle=mix(hex,(i+j)%2?'#ffffff':'#000000',.08+rnd()*.14);x.fillRect(i*8,j*8,8,8)}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(tex=='cloth'?.22:.14,tex=='cloth'?.22:.14);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
const circ=(x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,Math.PI*2);return p};
function kase(hex,a,scale){const g=new T.Group(),W=7.5,H=15.3,D=1.05,clear=a.kind=='clear',see=(op,r=.12)=>phys({color:C(hex),roughness:r,transparent:true,opacity:op,clearcoat:1,clearcoatRoughness:.06,depthWrite:false});
 const m=clear?see(a.bumper?.86:.6):phys({color:C(hex),roughness:a.tex=='leather'?.62:.72,sheen:.4,sheenRoughness:.6,sheenColor:C(mix(hex,'#ffffff',.4))});let mb=clear?see(.3,.08):m;
 if(a.tex=='carbon')mb=phys({map:weave(),color:'#ffffff',roughness:.38,metalness:.35,clearcoat:.8,clearcoatRoughness:.2});
 if(a.tex=='leather'||a.tex=='cloth')mb=phys({map:skin(a.tex,hex),color:'#ffffff',roughness:a.tex=='cloth'?.95:.55});
 if(a.tex=='print'){const t=wall(hex,900,1836);t.repeat.set(1/W,1/H);t.offset.set(.5,.5);mb=phys({map:t,color:'#ffffff',roughness:.35,clearcoat:.6})}
 const s=shape(W-.3,H-.3,1.42),lipM=m;const hole=(w,h,r,x,y)=>{s.holes.push(new T.Path(shape(w,h,r).getPoints(40).map(p=>new T.Vector2(p.x+x,p.y+y))));const l=shape(w+.34,h+.34,r+.15);l.holes.push(new T.Path(shape(w,h,r).getPoints(40)));const lp=ext(l,.24,.08,lipM);lp.position.set(x,y,.6);g.add(lp)};
 if(a.cut=='galaxy')for(const [x,y,r] of [[-2.45,6.0,.78],[-2.45,4.0,.78],[-2.45,2.0,.78],[-.75,5.0,.5]])hole(r*2,r*2,r*.98,x,y);
 else if(a.cut=='bar')hole(6.4,2.2,1.05,0,4.9);else hole(3.55,3.55,1.05,-W/2+.45+1.775,H/2-.45-1.775);
 const b=ext(s,.3,.06,mb);b.position.z=.42;g.add(b);
 const ring=shape(W,H,1.55);ring.holes.push(new T.Path(shape(W-.42,H-.42,1.36).getPoints(40)));g.add(ext(ring,D,.18,m));
 if(!clear){const inner=slab(W-.4,H-.4,.05,1.36,.02,phys({color:'#0b0c0e',roughness:.9,envMapIntensity:.35}));g.add(inner)}
 if(a.bumper)for(const x of [-1,1])for(const y of [-1,1]){const k=slab(1.5,1.5,D+.16,.72,.3,clear?see(.7):m);k.position.set(x*(W/2-.68),y*(H/2-.68),0);g.add(k)}
 if(a.ring||a.tex=='carbon'){const rm=phys({color:a.tex=='carbon'?'#6d7074':lum(hex)>.75?'#c3c7c9':mix(hex,'#ffffff',.35),roughness:.5}),r=new T.Shape();r.absarc(0,0,2.55,0,Math.PI*2);r.holes.push(circ(0,0,2.15));const q=ext(r,.05,.01,rm);q.position.set(0,-1.2,.62);g.add(q);const k=slab(.4,1.5,.05,.15,.01,rm);k.position.set(0,-5.0,.62);g.add(k)}
 const k=slab(.5,1.9,.14,.2,.05,m);k.rotation.y=Math.PI/2;k.position.set(W/2,2.5,0);g.add(k);if(scale)g.scale.setScalar(scale);return g}
function strap(hex){const g=new T.Group(),m=soft(hex,.7),arc=(a0,a1,r,t,d)=>{const s=new T.Shape();s.absarc(0,0,r+t,a0,a1,false);s.absarc(0,0,r,a1,a0,true);const o=ext(s,d,.09,m);o.scale.x=.88;return o};
 g.add(arc(2.15,Math.PI*1.62,3.3,.34,2.4),arc(Math.PI*1.4,Math.PI*2+.99,3.68,.34,2.3));for(const s of [-1,1]){const l=slab(.7,.34,2.5,.12,.08,metal('#8f9296',.25));l.position.set(s*1.8,s<0?3.05:3.35,0);l.rotation.z=-s*.55;g.add(l)}
 for(let i=0;i<4;i++){const a=Math.PI*1.72+i*.24,k=slab(.12,.5,1.7,.05,.03,soft(mix(hex,'#ffffff',.12),.7));k.position.set(Math.cos(a)*4.04*.88,Math.sin(a)*4.04,0);k.rotation.z=a;g.add(k)}return g}
function lenses(hex,a={}){if(!a.film&&lum(hex)<.2)hex=mix(hex,'#8a8d92',.45);const g=new T.Group(),n=a.n||3,r=1.75;if(a.film){const s=shape(7.4,7.4,2.2),P=[[-1.7,1.7],[-1.7,-1.7],[1.75,0]];for(const [x,y] of P)s.holes.push(circ(x,y,1.42));g.add(ext(s,.12,.04,phys({color:C(hex),transparent:true,opacity:.38,roughness:.05,clearcoat:1})));
  for(const [x,y] of P){const t=new T.Shape();t.absarc(x,y,1.5,0,Math.PI*2);t.holes.push(circ(x,y,1.3));const o=ext(t,.2,.05,metal('#3a3d42',.3));o.position.z=.06;g.add(o);const k=cyl(1.32,1.32,.05,phys({color:'#dfe8ec',transparent:true,opacity:.35,roughness:.03,clearcoat:1}));k.rotation.x=Math.PI/2;k.position.set(x,y,.08);g.add(k)}return g}
 const L=n==2?[[-1.6,.8,0],[1.6,-.8,.8]]:[[-2.7,1.3,0],[0,-.7,1.0],[2.7,1.3,0]];for(const [x,y,z] of L){const o=new T.Group(),s=new T.Shape();s.absarc(0,0,r,0,Math.PI*2);s.holes.push(circ(0,0,r*.8));o.add(ext(s,.34,.09,metal(hex,.2)));const k=cyl(r*.82,r*.82,.1,phys({color:'#0a0c12',roughness:.04,specularIntensity:.8}));k.rotation.x=Math.PI/2;o.add(k);const q=new T.Mesh(new T.TorusGeometry(r*.58,.018,10,90),metal(hex,.3));q.position.z=.055;o.add(q);g.add(at(o,x,y,z,-.12,-.3,0))}return g}
// Screen glass: a thin clear sheet with a bright edge. frame draws the black or white border that some of them have.
function sheet(hex,a={},frame){const g=new T.Group(),f=a.form,[W,H,r]=f=='pad'?[13.2,18.6,.9]:f=='watch'?[8,9.4,2.6]:[7.2,15,a.cam=='dot'?.75:1.15],op=a.dark?.8:a.clear?.26:.38;
 const m=phys({color:C(hex),transparent:true,opacity:op,roughness:.04,clearcoat:1,clearcoatRoughness:.02,depthWrite:false,side:T.DoubleSide});const s=shape(W,H,r),b=ext(s,.16,.05,m);g.add(b);
 const rim=(w,mt,z=0,d=.2)=>{const q=shape(W+.02,H+.02,r);q.holes.push(new T.Path(shape(W-w,H-w,Math.max(.1,r-w/2)).getPoints(40)));const o=ext(q,d,.04,mt);o.position.z=z;g.add(o)};
 if(frame){rim(.62,phys({color:frame,roughness:.16,clearcoat:1,clearcoatRoughness:.04}));const l=slab(1.5,.2,.23,.1,.03,phys({color:frame=='#0c0d0f'?'#3a3d42':'#b9bcbe',roughness:.5}));l.position.set(0,H/2-.72,0);if(f)return g;g.add(slab(W-.6,.86,.18,.1,.03,phys({color:frame,roughness:.16,clearcoat:1})).translateY(H/2-.72),l)}
 else rim(.16,phys({color:mix(hex,a.dark?'#000000':'#ffffff',.35),transparent:true,opacity:.85,roughness:.08,clearcoat:1}));
 // One soft light band, so the sheet reads as glass on a pale background
 const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d'),q=x.createLinearGradient(0,40,256,216);for(const [t,o] of [[0,0],[.3,0],[.34,.5],[.47,.32],[.5,0],[.55,0],[.57,.3],[.61,.22],[.63,0],[1,0]])q.addColorStop(t,`rgba(255,255,255,${a.dark?o*.45:o})`);x.fillStyle=q;x.fillRect(0,0,256,256);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;
 const pg=new T.ShapeGeometry(shape(W-.7,H-.7,Math.max(.1,r-.35)),40),P=pg.attributes.position,U=pg.attributes.uv;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i)/W+.5,P.getY(i)/H+.5);const sh=new T.Mesh(pg,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide}));sh.position.z=.13;g.add(sh);
 if(a.cam=='dot'){const o=new T.Mesh(new T.TorusGeometry(.26,.04,12,60),phys({color:mix(hex,'#000000',.4),roughness:.3}));o.position.set(0,H/2-.75,.09);g.add(o)}return g}
function setOf(hex,a){const g=new T.Group();g.add(place(kase(hex,{kind:'clear',bumper:true,ring:true}),-2.6,0,0,0,18));const l=lenses('#2b2d31');l.scale.setScalar(.62);g.add(place(l,4.6,-4.4,2.4,-14,-16));return g}
function puck(hex){const g=new T.Group(),b=cyl(2.9,2.9,.5,metal(hex,.35),120);g.add(b);const t=cyl(2.72,2.72,.05,phys({color:'#f4f4f2',roughness:.6}),120);t.position.y=.27;g.add(t);const r=new T.Mesh(new T.TorusGeometry(2.05,.02,12,100),metal(hex,.4));r.rotation.x=Math.PI/2;r.position.y=.3;g.add(r);const m=soft('#f0f0ee',.5),c=tube([[2.7,0,0],[4.4,-.1,.4],[5.4,-.1,2.6],[3.4,-.1,4.8],[-.4,-.1,4.6],[-3.4,-.1,5.4]],.14,m,200);g.add(c);g.add(along(new T.Group().add(at(tail('c',m),0,1.9,0)),c.curve.getPoint(1),c.curve.getTangent(1)));return g}
function socket(hex){const g=new T.Group(),W=7.6,H=17,D=3.2;g.add(slab(W,H,D,1.1,.4,soft(hex,.45),18));const pl=slab(W-1,H-1,.06,.8,.02,soft(mix(hex,'#8c9298',.14),.5));pl.position.z=D/2;g.add(pl);const dk=grey();
 for(const y of [4.7,-.2]){const c=slab(4.2,4.2,.08,.6,.03,soft(hex,.4));c.position.set(0,y,D/2+.05);g.add(c);for(const [x,q,w,h] of [[0,.95,.42,.95],[-1.05,-.75,.95,.42],[1.05,-.75,.95,.42]]){const s=slab(w,h,.05,.1,.01,dk);s.position.set(x,y+q,D/2+.1);g.add(s)}}
 for(let i=0;i<3;i++){const o=slab(i?1.42:1.02,i?.6:.4,.05,i?.05:.18,.01,dk);o.position.set(-1.9+i*1.9,-4.6,D/2+.05);g.add(o)}g.add(tube([[0,-H/2,0],[.2,-10.4,0],[1.8,-11.6,.5],[4.6,-11,1]],.32,soft(hex,.5),100));return g}
function dongle(hex){const g=new T.Group(),m=metal(hex,.36),b=slab(1.9,3.3,.95,.3,.14,m);g.add(b);const p=slab(1.42,.6,.05,.05,.01,grey());p.rotation.x=Math.PI/2;p.position.y=-1.65;g.add(p);const t=slab(.83,.72,.25,.1,.05,metal('#c9cbcc',.22));t.position.y=1.95;g.add(t);const r=slab(1.4,.05,1.0,.02,.01,metal(mix(hex,'#ffffff',.3),.2));r.position.y=1.1;g.add(r);return g}
function speaker(hex){const g=new T.Group(),W=9.4,H=7.4,D=4.2,t=skin('cloth',hex);t.repeat.set(.4,.4);g.add(slab(W,H,D,1.9,1.1,phys({map:t,color:'#ffffff',roughness:.95}),22));const f=slab(5.6,.05,1.6,.02,.01,soft(mix(hex,'#ffffff',.08),.7));f.position.y=H/2;g.add(f);
 for(const x of [-1.6,0,1.6]){const b=cyl(.32,.32,.12,soft(mix(hex,'#ffffff',.2),.7));b.position.set(x,H/2+.02,0);g.add(b)}const l=new T.Mesh(new T.CircleGeometry(.09,24),new T.MeshBasicMaterial({color:'#ffffff'}));l.position.set(0,-H/2+1.3,D/2+.02);g.add(l);g.add(tube([[W/2-.5,H/2-1.1,0],[W/2+1.1,H/2-.7,.2],[W/2+1.5,.4,.4],[W/2+.7,-1,.3],[W/2-.2,-.6,0]],.2,soft(mix(hex,'#000000',.3),.8),120));return g}
function neckband(hex){const g=new T.Group(),m=soft(hex,.5),dk=grey(),p=[];for(let i=0;i<=30;i++){const a=Math.PI*(i/30);p.push([Math.cos(a)*5,Math.sin(a)*5.4+1,0])}g.add(tube(p,.26,m,200));
 for(const s of [-1,1]){const b=new T.Mesh(new T.CapsuleGeometry(.52,3.6,14,40),m);b.position.set(s*4.7,-1.3,0);b.rotation.z=s*.12;b.scale.z=.8;g.add(b);const q=[[s*4.45,-3.6,.1],[s*4.0,-5.2,.5],[s*2.4,-5.0,.9],[s*1.7,-3.2,1.1]];g.add(tube(q,.08,soft(hex,.6),80));const h=new T.Group(),c=cyl(.62,.62,.8,m);h.add(c);const t=new T.Mesh(new T.SphereGeometry(.52,40,30),phys({color:'#3b3d41',roughness:.75}));t.position.y=.7;t.scale.y=.8;h.add(t);h.rotation.set(.5,0,-s*.5);h.position.set(s*1.6,-2.7,1.1);g.add(h)}
 for(const y of [-.4,-1.1]){const k=slab(.3,.45,.08,.1,.03,dk);k.position.set(4.62,y,.44);g.add(k)}g.traverse(o=>{o.castShadow=o.receiveShadow=true});return g}
function sd(hex,a){const g=new T.Group(),mi=a.micro,W=mi?3.3:4.8,H=mi?4.5:6.4,D=mi?.24:.42,k=mi?.75:1,pt=mi?[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2+k,H/2],[-W/2+k,H/2-1.4],[-W/2+.25,H/2-1.9],[-W/2+.25,H/2-2.4],[-W/2,H/2-2.7]]:[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2-k],[W/2-k,H/2],[-W/2,H/2]];const s=new T.Shape(pt.map(a=>new T.Vector2(...a)));g.add(ext(s,D,.05,soft('#1c1d20',.5)));
 const l=slab(W-(mi?.5:.7),mi?1.9:4.1,.03,.14,.008,soft(hex,.45));l.position.set(mi?0:0,mi?-H/2+1.2:-H/2+2.5,D/2+.01);g.add(l);const q=slab(W-(mi?.5:.7),.42,.03,.1,.008,soft(mix(hex,'#ffffff',.55),.45));q.position.set(0,mi?-H/2+.55:-H/2+.9,D/2+.03);g.add(q);
 for(let i=0;i<(mi?8:9);i++){const w=(W-1.2)/9,c=slab(w*.72,mi?.8:1.0,.03,.04,.008,metal('#d8b566',.28));c.position.set((mi?.35:0)-W/2+.75+i*w*(mi?.95:1.02),H/2-(mi?.6:.75),-D/2-.01);g.add(c)}return g}
function stick(hex){const g=new T.Group(),m=metal(hex,.34);const b=slab(1.9,4.6,.85,.4,.16,m);g.add(b);const t=slab(1.2,1.3,.45,.05,.03,metal('#c9cbcc',.2));t.position.y=2.9;g.add(t);for(const s of [-1,1]){const h=slab(.2,.2,.47,.02,.01,grey());h.position.set(s*.28,3.1,0);g.add(h)}const h=slab(.8,.32,.88,.15,.02,grey());h.position.y=-1.8;g.add(h);const l=slab(1.2,1.9,.03,.15,.01,soft(mix(hex,'#ffffff',.18),.5));l.position.set(0,.3,.43);g.add(l);return g}
function car(hex,a){const g=new T.Group(),r=a.big?1.45:1.25,m=metal(hex,.32);const hd=cyl(r,r*.86,2.0,m,120);hd.position.y=1.6;g.add(hd);const rg=new T.Mesh(new T.TorusGeometry(r*.97,.06,16,100),metal(mix(hex,'#ffffff',.5),.2));rg.rotation.x=Math.PI/2;rg.position.y=2.6;g.add(rg);const f=cyl(r*.93,r*.93,.04,grey(),100);f.position.y=2.62;g.add(f);
 const bd=cyl(.98,.88,3.4,soft('#232427',.5));bd.position.y=-1;g.add(bd);const tp=cyl(.3,.42,.6,metal('#c9cbcc',.2));tp.position.y=-3;g.add(tp);for(const s of [-1,1]){const c=slab(.3,1.3,.3,.12,.05,metal('#c9cbcc',.2));c.position.set(s*.95,-1.2,0);g.add(c)}
 const port=(w,h,z,q)=>{const o=slab(w,h,.05,q,.01,phys({color:'#050505',roughness:.4}));o.rotation.x=-Math.PI/2;o.position.set(0,2.66,z);g.add(o);const i=slab(w*.72,h*.24,.05,.02,.01,white());i.rotation.x=-Math.PI/2;i.position.set(0,2.67,z);g.add(i)};
 if(a.dual){port(1.3,.56,-.45,.05);port(1.3,.56,.45,.05)}else{port(1.3,.56,-.45,.05);port(.9,.36,.45,.16)}return g}
function build(k,o,hex,view){const s=new T.Group(),P=view=='pair';let fit=1,cam=[0,0,1];
 if(k=='phone'){if(P)s.add(place(phone(o,hex),-3,0,-2.4,0,204),place(phone(o,hex),3,0,2.2,0,-20));else if(view=='hero')s.add(place(phone(o,hex),-3.7,-1.6,-3.2,-4,-24,9),place(phone(o,hex),3.0,0,2.2,-5,180+26,-9));else{s.add(place(phone(o,hex),0,0,0,-14,214,-24));fit=.62}}
 if(k=='adapter'){s.add(...(P?[place(adapter(hex,o),-2.6,1.2,-3.4,12,34),place(adapter(hex,o),2.0,-1.0,2.2,12,-28)]:[place(adapter(hex,o),0,0,0,22,-34,-6)]))}
 if(k=='cable')s.add(place(cable(hex,o),0,0,0,P?-14:-52,P?16:-20,P?0:20));
 if(k=='powerbank')s.add(...(P?[place(powerbank(hex,o),-2.6,0,-2.4,0,28),place(powerbank(hex,o),2.8,0,2,0,-24)]:[place(powerbank(hex,o),0,0,0,42,-20,-24)]));
 if(k=='buds'){s.add(place(buds(hex,o),0,0,0,0,P?0:36));cam=[0,.18,1]}
 if(k=='wired')s.add(P?wired(hex,o):place(wired(hex,o),0,0,0,-38,-22,-20));
 if(k=='headset')s.add(place(headset(hex,o),0,0,0,8,P?34:-150));
 if(k=='case'||k=='clear')s.add(...(P?[place(kase(hex,o),-2.4,0,-2.4,0,28),place(kase(hex,o),2.6,0,2,0,-22)]:[place(kase(hex,o),0,0,0,-46,0,-30)]));
 if(k=='lenses')s.add(place(lenses(hex,o),0,0,0,o.film?-24:0,o.film?-26:0,0));
 const ONE={set:[setOf,0,0,0],strap:[strap,16,-38,0],puck:[puck,46,-18,0],socket:[socket,4,-30,0],dongle:[dongle,-24,-34,28],speaker:[speaker,14,-26,0],neckband:[neckband,-8,-16,0],car:[car,38,0,-28]}[k];if(ONE)s.add(place(ONE[0](hex,o),0,0,0,...ONE.slice(1)));
 if(k=='glass'){const duo=o.duo?['#f4f4f2','#0c0d0f']:[];s.add(place(sheet(hex,o,duo[0]),-2.5,.3,-2.6,0,26,0),place(sheet(hex,o,duo[1]),2.5,-.3,2.2,0,-22,0))}
 if(k=='sd')s.add(place(sd(hex,o),-1.6,.6,-1.6,0,208,6),place(sd(hex,o),1.6,-.4,1.4,0,-20,-6));if(k=='stick')s.add(place(stick(hex),-1.5,.4,-1,-8,28,10),place(stick(hex),1.5,-.4,1,-8,-26,-10));
 return {s,fit,cam}}
window.render=async(k,o,hex,view,W,H,type='image/webp')=>{await document.fonts.load('500 20px IS');const sc=new T.Scene();sc.environment=ENV;sc.environmentIntensity=view=='detail'&&k=='phone'?(lum(hex)<.3?.42:.68):.95;
 const {s,fit,cam}=build(k,o,hex,view);sc.add(s);s.updateMatrixWorld(true);const box=new T.Box3().setFromObject(s,true),c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3()),R0=sz.length()/2;
 const key=new T.DirectionalLight('#ffffff',1.15);key.position.copy(c).add(new T.Vector3(-1.0,1.3,1.8).multiplyScalar(R0*1.6));key.target.position.copy(c);key.castShadow=true;key.shadow.mapSize.set(4096,4096);key.shadow.radius=9;key.shadow.normalBias=.04;Object.assign(key.shadow.camera,{left:-R0,right:R0,top:R0,bottom:-R0,near:.1,far:R0*5});sc.add(key,key.target);
 const p=new T.PerspectiveCamera(17,W/H,R0*4,R0*12),dir=new T.Vector3(...cam).normalize();p.position.copy(c).addScaledVector(dir,R0*7);p.lookAt(c);p.updateMatrixWorld();p.updateProjectionMatrix();
 // fit by projected vertices
 let x0=9,x1=-9,y0=9,y1=-9;const v=new T.Vector3();const measure=()=>{x0=y0=9;x1=y1=-9;s.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.attributes.position;for(let i=0;i<a.count;i+=3){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(p);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)}})};measure();
 const span=Math.max(x1-x0,y1-y0)*fit;let vw=W*span/2/.94,cx=((x0+x1)/2+1)/2*W,cy=(1-(y0+y1)/2)/2*H;
 if(view=='detail'&&k=='phone'){cx=((x0*.58+x1*.42)+1)/2*W;cy=(1-(y0*.29+y1*.71))/2*H}
 const vh=vw*H/W;R.setPixelRatio(1);R.setSize(W*2,H*2,false);p.setViewOffset(W,H,cx-vw/2,cy-vh/2,vw,vh);R.render(sc,p);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(R.domElement,0,0,W,H);
 s.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.emissiveMap?.dispose();m.material.dispose()}});key.shadow.map?.dispose();return cv.toDataURL(type,.86)};
window.gpu=()=>{const g=R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)};window.ready=true;
