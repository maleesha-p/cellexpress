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
 const hs={};C(hex).getHSL(hs);const H=Math.round(hs.h*360),S=Math.min(62,Math.round(hs.s*100*1.1+(hs.s>.06?14:0)));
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
function camera3(g,cam,W,H,D,hex,fr){ // built on +z then mirrored to the back
 const b=new T.Group(),z=D/2;const put=(o,x,y,zz)=>{o.position.set(x,y,zz);b.add(o)};
 if(cam=='pro'){const pw=W-.42,ph=W*.555,py=H/2-.21-ph/2;put(slab(pw,ph,.34,1.25,.15,metal(hex,.36)),0,py,z+.08);const L=.83,lx=-pw/2+1.28,s=1.02,zt=z+.25;
  put(lens(L,fr),lx,py+s,zt);put(lens(L,fr),lx,py-s,zt);put(lens(L,fr),lx+1.86,py,zt);put(flash(.27),pw/2-.85,py+.98,zt);const m=new T.Mesh(new T.CylinderGeometry(.28,.28,.03,40),black());m.rotation.x=Math.PI/2;put(m,pw/2-.85,py-.98,zt)}
 if(cam=='bar'){const pw=W-.5,ph=2.15,py=H/2-.27-ph/2;put(slab(pw,ph,.34,1.05,.16,glass(hex,.22)),0,py,z+.1);put(lens(.86,fr),-pw/2+1.2,py,z+.27);put(flash(.26),pw/2-1,py,z+.28)}
 if(cam=='dual'){const pw=2.1,ph=4.15,px=-W/2+.42+pw/2,py=H/2-.42-ph/2;put(slab(pw,ph,.16,1.04,.07,glass(hex,.14)),px,py,z+.05);put(lens(.8,fr),px,py+1.0,z+.12);put(lens(.8,fr),px,py-1.0,z+.12);put(flash(.24),px+1.6,py+.0,z+.02)}
 if(cam=='single'){put(lens(.86,fr),-W/2+1.55,H/2-1.55,z+.03);put(flash(.24),-W/2+3,H/2-1.55,z+.02)}
 b.rotation.y=Math.PI;g.add(b)}
function phone(o,hex){const g=new T.Group(),{w:W,h:H,d:D,cam}=o,r=1.42,dark=lum(hex)<.3;
 const fr=cam=='pro'?hex:mix(hex,dark?'#4a4c50':'#ffffff',.16);
 g.add(slab(W,H,D,r,cam=='bar'?.2:.13,metal(fr,cam=='bar'?.13:.3)));
 const back=slab(W-.24,H-.24,.06,r-.12,.03,cam=='pro'?metal(hex,.42):glass(hex));back.position.z=-D/2;g.add(back);
 if(cam=='pro'){const p=slab(W-.95,H*.53,.03,.95,.012,glass(mix(hex,dark?'#ffffff':'#8a9098',.04),.6));p.position.set(0,-H*.165,-D/2-.03);g.add(p)}
 const fg=slab(W-.16,H-.16,.06,r-.08,.03,black());fg.position.z=D/2;g.add(fg);
 const tx=wall(hex,900,Math.round(900*H/W),{time:210,ty:480});const sc=face(W-.42,H-.42,r-.2,tx);sc.position.z=D/2+.034;g.add(sc);
 if(cam!='single'){const i=new T.Mesh(new T.ShapeGeometry(shape(2,.58,.29),30),new T.MeshBasicMaterial({color:'#000'}));i.position.set(0,H/2-.78,D/2+.04);g.add(i)}
 else{const i=new T.Mesh(new T.ShapeGeometry(shape(2.4,.62,[.02,.02,.3,.3]),30),new T.MeshBasicMaterial({color:'#000'}));i.position.set(0,H/2-.5,D/2+.04);g.add(i)}
 const btn=(x,y,h)=>{const b=slab(.3,h,.1,.05,.03,metal(fr,.28));b.geometry.rotateY(Math.PI/2);b.position.set(x,y,0);b.scale.z=1;g.add(b)};
 btn(W/2,H*.17,1.9);btn(-W/2,H*.2,1.1);btn(-W/2,H*.11,1.1);btn(-W/2,H*.285,.6);
 for(const [yy] of [[H*.36],[-H*.36]])for(const sx of [-1,1]){const l=new T.Mesh(new T.BoxGeometry(.012,.1,D-.24),new T.MeshStandardMaterial({color:mix(fr,'#777777',.35),roughness:.6}));l.position.set(sx*(W/2-.001),yy,0);g.add(l)}
 camera3(g,cam,W,H,D,hex,fr);return g}
function tablet(o,hex){const g=new T.Group(),{w:W,h:H,d:D}=o;g.add(slab(W,H,D,1.8,.11,metal(hex,.36)));const f=slab(W-.12,H-.12,.05,1.74,.02,black());f.position.z=D/2;g.add(f);
 const s=face(W-1.5,H-1.5,1.05,wall(hex,1500,Math.round(1500*(H-1.5)/(W-1.5)),{time:230,ty:470}));s.position.z=D/2+.03;g.add(s);
 const b=new T.Group();const l=lens(.75,hex);l.position.set(-W/2+1.7,H/2-1.7,D/2);b.add(l);b.rotation.y=Math.PI;g.add(b);return g}
function duo(hex,open=.36){const g=new T.Group(),W=8.23,H=11.78,D=.52,fr=mix(hex,'#aeb2b8',.35);const tx=wall(hex,1800,1290,{time:190,ty:420,tx:.25});
 for(const s of [-1,1]){const h=new T.Group(),r=s<0?[1.35,.08,.08,1.35]:[.08,1.35,1.35,.08],i=q=>q.map(v=>Math.max(.03,v-.14));
  const a=slab(W,H,D,r,.1,metal(fr,.16));a.position.x=s*W/2;h.add(a);const f=slab(W-.1,H-.14,.05,i(r),.02,black());f.position.set(s*(W/2-.02),0,D/2);h.add(f);
  const c=face(W-.22,H-.5,i(i(r)),tx,[s<0?0:.5,0,.5,1]);c.position.set(s*(W-.22)/2,0,D/2+.031);h.add(c);
  const bk=slab(W-.2,H-.2,.05,i(r),.02,glass(hex));bk.position.set(s*W/2,0,-D/2);h.add(bk);h.rotation.y=-s*open;g.add(h)}return g}
function duoClosed(hex){const g=new T.Group(),W=8.41,H=11.78,fr=mix(hex,'#aeb2b8',.35);for(const z of [-.285,.285]){const a=slab(W,H,.52,[.45,1.35,1.35,.45],.1,metal(fr,.16));a.position.z=z;g.add(a)}
 const bk=slab(W-.2,H-.2,.05,[.4,1.25,1.25,.4],.02,glass(hex));bk.position.z=.56;g.add(bk);
 const p=slab(4.4,2.05,.3,1,.14,glass(hex,.2));p.position.set(-W/2+2.6,H/2-1.42,.66);g.add(p);for(const x of [1.45,3.4]){const l=lens(.78,fr);l.position.set(-W/2+x+.12,H/2-1.42,.8);g.add(l)}return g}
R.localClippingEnabled=true;
const D2=Math.PI/180;const place=(o,x,y,z,rx,ry,rz=0)=>{o.rotation.set(rx*D2,ry*D2,rz*D2);o.position.set(x,y,z);return o};

const grey=()=>phys({color:'#1a1b1d',roughness:.6,metalness:.3});
const soft=(h,r=.42)=>phys({color:C(h),roughness:r,clearcoat:.35,clearcoatRoughness:.35});
const at=(o,x,y,z,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
const tube=(pts,r,m,n=260)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));const o=new T.Mesh(new T.TubeGeometry(c,n,r,20),m);o.castShadow=o.receiveShadow=true;o.curve=c;return o};
const along=(o,p,t)=>{o.position.copy(p);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t.clone().normalize());return o};
function plugC(m){const g=new T.Group();const b=slab(1.02,2.0,.58,.27,.12,m);b.position.y=-1;g.add(b);const t=slab(.83,.72,.25,.1,.05,metal('#c9cbcc',.22));t.position.y=.32;g.add(t);return g}
function adapter(hex,a){const g=new T.Group(),m=soft(hex);const [W,H,D,r,b]={round:[4.3,4.3,3.6,1.5,.7],tall:[3.6,5.2,3.4,.7,.35],usba:[4.4,4.6,1.9,.8,.35]}[a.style]||[4.2,4.9,3.0,.95,.45];
 g.add(slab(W,H,D,r,b,m,20));const f=slab(W-b*2.1,H-b*2.1,.05,Math.max(.25,r-b),.02,soft(mix(hex,'#808080',.06),.6));f.position.z=D/2;g.add(f);
 if(a.style=='usba'){const o=slab(1.42,.62,.04,.06,.01,metal('#b9bbbc',.3));o.position.z=D/2+.03;const i=slab(1.24,.44,.05,.03,.01,grey());i.position.z=D/2+.04;const w=slab(1.08,.16,.05,.02,.01,phys({color:'#f2f2f0',roughness:.5}));w.position.set(0,.07,D/2+.06);g.add(o,i,w)}
 else{const o=slab(1.02,.42,.04,.2,.01,metal('#a9abac',.3));o.position.z=D/2+.03;const i=slab(.88,.29,.05,.14,.01,grey());i.position.z=D/2+.04;const w=slab(.6,.07,.05,.03,.01,phys({color:'#5a5c5f',roughness:.5}));w.position.z=D/2+.06;g.add(o,i,w)}
 const pin=(x,y,w,h,l)=>{const k=slab(w,h,l,.05,.03,metal('#d3c9ae',.24));k.position.set(x,y,-D/2-l/2+.1);g.add(k);const c=slab(w+.04,h+.04,l*.45,.05,.02,phys({color:'#17181a',roughness:.6}));if(y<0){c.position.set(x,y,-D/2-l*.2);g.add(c)}};
 pin(0,H*.24,.4,.8,2.2);pin(-1.1,-H*.2,.64,.4,1.75);pin(1.1,-H*.2,.64,.4,1.75);return g}
function cable(hex){const g=new T.Group(),m=soft(hex,.5),pts=[];pts.push([-7,-3.6,.8],[-5.4,-4.9,.5]);for(let i=0;i<=54;i++){const a=-Math.PI*.62+i/18*Math.PI*2;const r=4.4+Math.sin(i*1.7)*.1+(i/54)*.35;pts.push([Math.cos(a)*r,Math.sin(a)*r,(i/54-.5)*1.3+Math.sin(i*.9)*.1])}
 pts.push([2.6,-5.4,.9],[5.6,-5.2,1.0],[7.2,-3.6,1.0]);const t=tube(pts,.17,m,900);g.add(t);const c=t.curve;for(const [u,s] of [[0,-1],[1,1]])g.add(along(new T.Group().add(at(plugC(m),0,1.9,0)),c.getPoint(u),c.getTangent(u).multiplyScalar(s)));
 const st=slab(.75,1.5,1.9,.2,.1,soft('#2b2c2f',.8));st.position.set(4.62,0,0);g.add(st);return g}
function powerbank(hex){const g=new T.Group(),W=6.9,H=14.2,D=1.7;g.add(slab(W,H,D,1.15,.42,metal(hex,.42),18));const f=slab(W-1,H-1,.04,.8,.015,phys({color:mix(hex,'#ffffff',.05),roughness:.65,metalness:.4}));f.position.z=D/2;g.add(f);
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
function headset(hex){const g=new T.Group(),m=soft(hex,.55),mt=metal('#b9bbbd',.28),pad=phys({color:'#17181a',roughness:.85,sheen:.4});
 const band=(r,t,x)=>{const p=[];for(let i=0;i<=40;i++){const a=Math.PI*(i/40);p.push([Math.cos(a)*r,Math.sin(a)*r*1.08+2.2,0])}const o=tube(p,t,x,200);o.scale.z=2.4;return o};g.add(band(6.4,.3,m),band(5.95,.26,pad));
 for(const s of [-1,1]){const y=slab(.35,3.6,.7,.15,.08,mt);y.position.set(s*6.42,1.1,0);g.add(y);const cp=new T.Group();const c=new T.Mesh(new T.CylinderGeometry(2.35,2.6,1.1,90),m);cp.add(c);const rg=new T.Mesh(new T.TorusGeometry(2.0,.05,16,90),mt);rg.rotation.x=Math.PI/2;rg.position.y=.56;cp.add(rg);const p=new T.Mesh(new T.TorusGeometry(1.75,.68,30,90),pad);p.rotation.x=Math.PI/2;p.position.y=-.8;cp.add(p);const d=new T.Mesh(new T.CylinderGeometry(1.5,1.5,.1,60),grey());d.position.y=-.8;cp.add(d);cp.rotation.z=-s*Math.PI/2;cp.scale.set(1.12,1,1);cp.position.set(s*6.5,-1.2,0);g.add(cp)}
 const b=tube([[-6.9,-2.4,1.2],[-6.8,-3.8,3.2],[-5.4,-4.6,5.2],[-3.6,-4.7,6.2]],.13,m,120);g.add(b);const mc=new T.Mesh(new T.CapsuleGeometry(.34,.8,12,40),pad);g.add(along(mc,b.curve.getPoint(1),b.curve.getTangent(1)));
 g.add(tube([[-6.6,-3.7,0],[-6.5,-6,.2],[-3.4,-7.6,.6],[0,-7,.8],[3.5,-7.9,.6]],.12,m,200));g.traverse(o=>{o.castShadow=o.receiveShadow=true});return g}
function soundbar(hex){const g=new T.Group(),W=40,H=6.4,D=6.6;g.add(slab(W,H,D,1.9,.9,soft(hex,.6),18));const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);x.fillStyle='#151515';for(const [a,b] of [[16,16],[48,48],[48,-16],[-16,48]])0;for(const p of [[16,16],[48,48]]){x.beginPath();x.arc(...p,9,0,7);x.fill()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;const fg=new T.ShapeGeometry(shape(W-2.4,H-2,1.4),40),p=fg.attributes.position,u=fg.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*1.9,p.getY(i)*1.9);const f=new T.Mesh(fg,phys({color:'#4a4c50',map:t,roughness:.7,metalness:.3}));f.position.z=D/2+.02;g.add(f);
 const k=new T.Mesh(new T.CylinderGeometry(1.35,1.45,.7,90),metal('#9b9da0',.28));k.position.set(W/2-4.2,H/2+.3,0);k.castShadow=true;g.add(k);for(let i=0;i<3;i++){const b=slab(1.7,.7,.12,.32,.05,soft('#3b3c40',.5));b.rotation.x=-Math.PI/2;b.position.set(W/2-8.4-i*2.3,H/2+.02,0);g.add(b)}for(const s of [-1,1]){const q=slab(5,.4,4,.15,.1,grey());q.position.set(s*13,-H/2-.1,0);g.add(q)}return g}
function weave(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=(i+j)%4<2,X=i*32,Y=j*32;const g=v?x.createLinearGradient(X,Y,X+32,Y):x.createLinearGradient(X,Y,X,Y+32);const a=v?'#5c5e62':'#303135';g.addColorStop(0,'#0f1011');g.addColorStop(.5,a);g.addColorStop(1,'#0f1011');x.fillStyle=g;x.fillRect(X,Y,32,32)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.1,1.1);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
function kase(hex,a){const g=new T.Group(),W=7.5,H=15.3,D=1.05,m=phys({color:C(hex),roughness:.72,sheen:.4,sheenRoughness:.6,sheenColor:C(mix(hex,'#ffffff',.4))});const mb=a.carbon?phys({map:weave(),color:'#ffffff',roughness:.38,metalness:.35,clearcoat:.8,clearcoatRoughness:.2}):m;
 const s=shape(W-.3,H-.3,1.42),pw=6.55,ph=4.0,cy=H/2-.45-ph/2;s.holes.push(new T.Path(shape(pw,ph,1.3).getPoints(40).map(p=>new T.Vector2(p.x,p.y+cy))));const b=ext(s,.3,.06,mb);b.position.z=.42;g.add(b);
 const ring=shape(W,H,1.55);ring.holes.push(new T.Path(shape(W-.42,H-.42,1.36).getPoints(40)));g.add(ext(ring,D,.18,m));
 const inner=slab(W-.4,H-.4,.05,1.36,.02,phys({color:mix(hex,'#000000',.45),roughness:.95}));inner.position.z=.0;g.add(inner);
 const lip=shape(pw+.36,ph+.36,1.46);lip.holes.push(new T.Path(shape(pw,ph,1.3).getPoints(40)));const lp=ext(lip,.24,.08,m);lp.position.set(0,cy,.6);g.add(lp);
 const k=slab(.5,1.9,.14,.2,.05,m);k.rotation.y=Math.PI/2;k.position.set(W/2,2.5,0);g.add(k);return g}
function folio(hex,back){const g=new T.Group(),W=18.6,H=25.6,m=phys({color:C(hex),roughness:.78,sheen:.35,sheenRoughness:.6});if(back){const s=shape(W,H,1.7);s.holes.push(new T.Path(shape(2.7,2.7,1.0).getPoints(30).map(p=>new T.Vector2(p.x-W/2+2.3,p.y+H/2-2.3))));const b=ext(s,1.1,.22,m);g.add(b);const l=lens(.85,'#8d9094');l.position.set(-W/2+2.3,H/2-2.3,.12);g.add(l);const bs=slab(W-.6,H-.6,.05,1.5,.02,metal('#a9abae',.4));bs.position.z=.05;g.add(bs)}
 else{const n=3,w=W/n;for(let i=0;i<n;i++){const r=i==0?[1.5,.12,.12,1.5]:i==n-1?[.12,1.5,1.5,.12]:.12;const p=slab(w-.1,H,.42,r,.13,m);p.position.set(-W/2+w*(i+.5),0,.62);g.add(p)}g.add(slab(W-.1,H-.1,.5,1.5,.1,phys({color:mix(hex,'#000000',.35),roughness:.9})));const t=slab(W-.5,H-.5,.5,1.5,.1,metal('#a9abae',.4));t.position.z=.2;g.add(t);const u=slab(W,H,.45,1.7,.2,m);u.position.z=-.4;g.add(u)}return g}
function lenses(hex){const g=new T.Group();[['#8f9296',-2.7,1.3,0],['#26272a',0,-.7,1.0],['#c9ccd0',2.7,1.3,0]].forEach(([h,x,y,z],i)=>{const o=new T.Group();const r=1.75;const s=new T.Shape();s.absarc(0,0,r,0,Math.PI*2);const hl=new T.Path();hl.absarc(0,0,r*.8,0,Math.PI*2);s.holes.push(hl);o.add(ext(s,.34,.09,metal(h,.2)));const k=new T.Mesh(new T.CylinderGeometry(r*.82,r*.82,.1,90),phys({color:'#0a0c12',roughness:.04,specularIntensity:.8}));k.rotation.x=Math.PI/2;o.add(k);const n=new T.Mesh(new T.TorusGeometry(r*.58,.018,10,90),metal(h,.3));n.position.z=.055;o.add(n);o.traverse(q=>{q.castShadow=q.receiveShadow=true});g.add(at(o,x,y,z,-.12,-.3,0))});return g}
function build(k,o,hex,view){const s=new T.Group(),P=view=='pair';let fit=1,cam=[0,0,1];
 if(k=='phone'){if(P)s.add(place(phone(o,hex),-3,0,-2.4,0,204),place(phone(o,hex),3,0,2.2,0,-20));else if(view=='hero')s.add(place(phone(o,hex),-3.7,-1.6,-3.2,-4,-24,9),place(phone(o,hex),3.0,0,2.2,-5,180+26,-9));else{s.add(place(phone(o,hex),0,0,0,-14,214,-24));fit=.62}}
 if(k=='duo'){if(P)s.add(place(duoClosed(hex),-7.2,2.6,-7,0,22),place(duo(hex),2.2,-1.6,2,0,-14));else s.add(place(duoClosed(hex),0,0,0,-14,26,-12))}
 if(k=='adapter'){s.add(...(P?[place(adapter(hex,o),-2.6,1.2,-3.4,12,152),place(adapter(hex,o),2.0,-1.0,2.2,12,-28)]:[place(adapter(hex,o),0,0,0,22,146,-6)]))}
 if(k=='cable')s.add(place(cable(hex),0,0,0,P?-14:-52,P?16:-20,P?0:20));
 if(k=='powerbank')s.add(...(P?[place(powerbank(hex),-2.6,0,-2.4,0,28),place(powerbank(hex),2.8,0,2,0,-24)]:[place(powerbank(hex),0,0,0,42,-20,-24)]));
 if(k=='buds'){s.add(place(buds(hex,o),0,0,0,0,P?0:36));cam=[0,.18,1]}
 if(k=='wired')s.add(P?wired(hex,o):place(wired(hex,o),0,0,0,-38,-22,-20));
 if(k=='headset')s.add(place(headset(hex),0,0,0,8,P?34:-150));
 if(k=='soundbar')s.add(place(soundbar(hex),0,0,0,18,P?-32:42));
 if(k=='case')s.add(...(P?[place(kase(hex,o),-2.4,0,-2.4,0,28),place(kase(hex,o),2.6,0,2,0,-22)]:[place(kase(hex,o),0,0,0,-46,0,-30)]));
 if(k=='folio')s.add(...(P?[place(folio(hex,1),-5.5,0,-5,0,26),place(folio(hex),5.5,0,4,0,-22)]:[place(folio(hex),0,0,0,-50,0,-34)]));
 if(k=='lenses')s.add(place(lenses(hex),0,0,0,P?0:-52,P?0:14,P?0:-18));
 return {s,fit,cam}}
window.render=async(k,o,hex,view,W,H,type='image/webp')=>{await document.fonts.load('500 20px IS');const sc=new T.Scene();sc.environment=ENV;sc.environmentIntensity=view=='detail'&&(k=='phone'||k=='duo')?(lum(hex)<.3?.42:.68):.95;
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
