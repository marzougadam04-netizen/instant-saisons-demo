(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const borne=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),fond=(a,b,v)=>{v=borne((v-a)/(b-a));return v*v*(3-2*v);};
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,petit=Math.min(innerWidth,innerHeight)<700||matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<900;
let L='fr';const T=(f,e)=>L==='fr'?f:e;

/* ---------- moteur : on entre dans les photos grâce à leur profondeur ---------- */
const VS='attribute vec2 a;varying vec2 f;void main(){f=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 f;
uniform sampler2D A,B,dA,dB;uniform vec2 res,look;uniform vec4 gA,gB;/* ratio, foyer x, foyer y, relief */
uniform vec4 eA0,eA1,eB0,eB1;/* bassin : 4 coins */
uniform vec4 lA,lB;/* soleil x,y, force, nuit */
uniform float zA,zB,m,t;
float h(vec2 v){v=fract(v*vec2(.1031,.1137));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.y);}
float n(vec2 v){vec2 i=floor(v),u=fract(v);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float cote(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return smoothstep(0.,.006,(d.x*(p.y-a.y)-d.y*(p.x-a.x))/length(d));}
vec2 cadre(vec4 g){float r=res.x/res.y;vec2 s=(r>g.x?vec2(1.,g.x/r):vec2(r/g.x,1.))*.93;vec2 c=clamp(g.yz,s*.5+.015,1.-s*.5-.015);return c+(f-.5)*s;}
vec3 vue(sampler2D I,sampler2D D,vec4 g,vec4 e0,vec4 e1,vec4 l,float z,out float d){
  vec2 u=cadre(g),q=u,v=mix(g.yz,vec2(.5),.25);d=0.;
  for(int i=0;i<6;i++){d=texture2D(D,clamp(q,.003,.997)).r;q=v+(u+look*(d-.3)*g.w-v)*(1.-z*(.07+.56*d*g.w));}
  d=texture2D(D,clamp(q,.003,.997)).r;
  float w=0.;
  if(e0.z>e0.x){w=cote(q,e0.xy,e0.zw)*cote(q,e0.zw,e1.xy)*cote(q,e1.xy,e1.zw)*cote(q,e1.zw,e0.xy);}
  float p=.25+max(0.,q.y-.45)*3.,r1=n(vec2(q.x*62./p,q.y*150./p+t*.9)),r2=n(vec2(q.x*38./p-t*.5,q.y*96./p-t*.45));
  vec3 c=texture2D(I,clamp(q+w*vec2(r1-.5,r2-.5)*.0052*p,.001,.999)).rgb;
  float lum=dot(c,vec3(.3,.6,.1));
  c+=w*pow(r1*r2,3.)*vec3(1.,.95,.82)*(.35+1.1*l.z)*(1.-l.w);
  /* halo du soleil */
  vec2 so=(q-l.xy)*vec2(g.x,1.);float ds=length(so),an=atan(so.y,so.x);
  c+=l.z*vec3(1.,.72,.36)*(exp(-ds*5.5)*.5+exp(-ds*2.1)*.17*(.72+.5*n(vec2(an*5.+t*.12,t*.16))))*(.94+.06*sin(t*.8));
  /* lanternes et étoiles */
  c*=1.+l.w*smoothstep(.55,.9,lum)*.2*(n(vec2(t*2.2,floor(q.x*22.)*3.7))-.5);
  if(l.w>.5&&d<.05&&q.y<.4){vec2 k=q*vec2(190.,130.);float a=h(floor(k));if(a>.978)c+=vec3(.86,.9,1.)*smoothstep(.32,0.,length(fract(k)-.5))*(.22+.3*sin(t*1.2+a*800.));}
  return c;}
void main(){
  float da,db;vec3 c=vue(A,dA,gA,eA0,eA1,lA,zA,da);vec4 l=mix(lA,lB,m);
  if(m>.001){
    vec3 b=vue(B,dB,gB,eB0,eB1,lB,zB,db);
    float r=length((f-.5)*vec2(res.x/res.y,1.))/length(vec2(res.x/res.y,1.)*.5);
    float s=da*.62+r*.3+n(f*vec2(7.*res.x/res.y,7.)+t*.05)*.14;
    float k=smoothstep(s-.09,s+.09,m*1.3-.09);
    c=mix(c,b,k);c+=vec3(1.,.8,.5)*k*(1.-k)*.55*(1.-l.w*.6);
  }
  /* poussières de lumière, lucioles la nuit */
  float rr=res.x/res.y;
  for(int i=0;i<11;i++){float a=float(i),z=.25+.75*fract(a*.37);
    vec2 p=vec2(fract(a*.618+.011*t*(.3+z)),fract(a*.283+.31-t*.004*z))+vec2(sin(t*.3+a*2.),cos(t*.41+a*3.1))*.03;
    vec2 e=(f+look*z*1.4-p)*vec2(rr,1.);float q=dot(e,e)/(.000009+.00005*z*z);
    float on=max(0.,sin(t*(.4+fract(a*.71)*.5)+a*4.));
    c+=mix(vec3(1.,.93,.76)*.34,vec3(1.,.82,.36)*.95,l.w)*(exp(-q)+.14*exp(-q*.08))*on*(.35+.65*max(l.w,l.z));}
  vec2 e=f-.5;c*=1.-dot(e,e)*.28;c+=(h(f*res+fract(t)*77.)-.5)/170.;
  gl_FragColor=vec4(c,1.);}`;

const charge=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);const b=await r.blob();
  if(self.createImageBitmap)try{return await createImageBitmap(b);}catch(e){}
  const i=new Image;i.src=URL.createObjectURL(b);await i.decode();return i;};
/* chaque lieu : nom, foyer paysage, foyer portrait, relief, bassin, soleil */
const nul=[0,0,0,0];
function Moteur(cv,lieux){
  const g=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!g)throw Error('webgl');
  const P=g.createProgram();for(const [k,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const o=g.createShader(k);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));g.attachShader(P,o);}
  g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))throw Error('link');g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'a');g.vertexAttribPointer(g.getAttribLocation(P,'a'),2,g.FLOAT,false,0,0);
  const U={},u=k=>k in U?U[k]:U[k]=g.getUniformLocation(P,k),f=(k,...v)=>g['uniform'+v.length+'f'](u(k),...v);
  ['A','B','dA','dB'].forEach((k,i)=>g.uniform1i(u(k),i));
  const tex=i=>{const x=g.createTexture();g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,x);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,i);
    for(const [a,b] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);return x;};
  const E={lieux,mort:false,q:0,lent:0,
    prend(i){const o=lieux[i];if(!o||o.p)return o&&o.p;return o.p=Promise.all([charge(o.n+(petit?'-m':'')+'.webp'),charge(o.n+'-p.webp')]).then(([a,b])=>{if(E.mort)return;o.r=a.width/a.height;o.x=tex(a);o.d=tex(b);a.close&&a.close();b.close&&b.close();}).catch(e=>{o.p=null;throw e;});},
    lache(i){const o=lieux[i];if(o&&o.x){g.deleteTexture(o.x);g.deleteTexture(o.d);o.x=o.d=o.p=null;}},
    taille(){const w=cv.clientWidth,k=cv.clientHeight;if(!w||!k)return;if(!E.q)E.q=Math.min(devicePixelRatio||1,2,Math.sqrt((petit?2.3e6:4.6e6)/(w*k)));const W=Math.round(w*E.q),H=Math.round(k*E.q);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}g.viewport(0,0,W,H);f('res',W,H);},
    rythme(dt){if(dt>.027&&dt<.2){if(++E.lent>14&&E.q>.7){E.q=Math.max(.7,E.q*.82);E.lent=0;E.taille();}}else E.lent=Math.max(0,E.lent-.25);},
    pose(i,j,za,zb,m,x,y,t){const a=lieux[i],b=lieux[j]&&lieux[j].x?lieux[j]:null;if(!a||!a.x||E.mort)return false;const por=cv.clientWidth/cv.clientHeight<.95;if(!b)m=0;
      const lie=(n,o)=>{g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,o);};const c=b||a;lie(0,a.x);lie(1,c.x);lie(2,a.d);lie(3,c.d);
      [['A',a],['B',c]].forEach(([k,o])=>{const v=por?o.fp:o.f;f('g'+k,o.r,v[0],v[1],o.k||1);const e=o.eau;f('e'+k+'0',...(e?e.slice(0,4):nul));f('e'+k+'1',...(e?e.slice(4):nul));f('l'+k,...(o.so||nul));});
      f('zA',za);f('zB',zb);f('m',m);f('look',x,y);f('t',t);g.drawArrays(g.TRIANGLES,0,3);return true;}};
  cv.addEventListener('webglcontextlost',()=>{E.mort=true;cv.style.display='none';});
  return E;}
function regard(el){const r={x:0,y:0,a:0,b:0,auto:1,pas(dt,t){const k=1-Math.exp(-dt*4);const ax=r.a+Math.sin(t*.33)*.32,ay=r.b+Math.cos(t*.27)*.26;r.x+=(ax-r.x)*k;r.y+=(ay-r.y)*k;}};
  el.addEventListener('pointermove',e=>{const b=el.getBoundingClientRect();if(e.pointerType==='mouse'||r.tient){r.a=((e.clientX-b.left)/b.width-.5)*2;r.b=((e.clientY-b.top)/b.height-.5)*1.4;}},{passive:true});
  el.addEventListener('pointerdown',()=>r.tient=true,{passive:true});addEventListener('pointerup',()=>r.tient=false,{passive:true});addEventListener('pointercancel',()=>r.tient=false,{passive:true});return r;}
function boucle(el,fn){let id=0,d=0;const go=t=>{id=requestAnimationFrame(go);const dt=d?(t-d)/1000:.016;d=t;fn(dt,t/1000);};
  new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!id){d=0;id=requestAnimationFrame(go);}else if(!v&&id){cancelAnimationFrame(id);id=0;}},{rootMargin:'80px'}).observe(el);}

/* ---------- la journée ---------- */
const JOUR=[
 {n:'accueil',f:[.6,.36],fp:[.66,.5],h:420,eau:[.128,.526,.3366,.507,.715,.566,.429,.646],so:[-.15,.35,.35,0]},
 {n:'aube',f:[.42,.62],fp:[.36,.62],h:465,k:.75,so:[.315,.765,.75,0]},
 {n:'jardin',f:[.5,.52],fp:[.43,.5],h:600,so:[.5,-.3,.3,0]},
 {n:'table',f:[.55,.6],fp:[.72,.55],h:780,k:.8,so:[.1,-.2,.25,0]},
 {n:'midi',k:.6,f:[.5,.55],fp:[.66,.55],h:930,eau:[.1276,.6027,.344,.5995,.6845,.692,.289,.745],so:[.55,-.35,.35,0]},
 {n:'chevaux',f:[.5,.4],fp:[.52,.4],h:1050,k:.75,so:[1.2,.45,.35,0]},
 {n:'couchant',f:[.52,.38],fp:[.5,.42],h:1170,eau:[-.02,.548,.59,.488,.924,.521,-.02,.688],so:[.61,.292,.85,0]},
 {n:'nuit',f:[.5,.5],fp:[.52,.5],h:1320,so:[.62,.33,.12,1]}];
const debout=()=>innerWidth/innerHeight<.8,PAYS={...JOUR[0]},PORT={n:'accueil-haut',f:[.5,.5],fp:[.56,.55],h:420,eau:[-.3998,.6533,-.0551,.6394,.5703,.6825,.0976,.7411],so:[-.2,.35,.3,0]};
if(debout())Object.assign(JOUR[0],PORT);
const jour=$('#jour'),scene=$('#scene'),tete=$('#tete'),dits=[...$('#dits').children],NB=JOUR.length-1;
JOUR.forEach((o,i)=>{if(!i)return;const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`${Math.floor(o.h/60)} h`);b.onclick=()=>aller(i);$('#pistes').append(b);});
const pas=()=>(jour.offsetHeight-innerHeight)/(NB+.45);
const aller=i=>scrollTo({top:jour.offsetTop+(i+.22)*pas(),behavior:calme?'auto':'smooth'});
$('#vivre').onclick=()=>aller(1);
const ouvre=()=>document.body.classList.add('pret');setTimeout(ouvre,6000);
let ton='';const teinte=v=>{if(v!==ton){ton=v;tete.className=v;}};
function mots(s){
  const i=Math.min(NB,Math.floor(s+.24)),l=s-i;/* i : texte courant */
  const a=1-fond(.12,.42,s),ac=$('#accueil');ac.style.opacity=a;ac.style.transform=`translateY(${(1-a)*-46}px)`;ac.style.visibility=a<.02?'hidden':'';
  const b=fond(.68,.95,s);$('#bas').style.opacity=b;$('#bas').style.visibility=b<.02?'hidden':'';$('#pistes').style.opacity=b;$('#pistes').style.visibility=b<.02?'hidden':'';
  scene.style.setProperty('--ombre',b);
  const k=borne(s,0,NB),e=Math.floor(k),v=fond(.5,1,k-e),mn=Math.round((JOUR[e].h+(JOUR[Math.min(NB,e+1)].h-JOUR[e].h)*v)/5)*5,tx=`${Math.floor(mn/60)}<small>h</small>${String(mn%60).padStart(2,'0')}`;
  const H=$('#heure');if(H.dataset.v!==tx){H.dataset.v=tx;H.innerHTML=tx;}
  dits.forEach((d,j)=>{const x=s-(j+1),o=Math.min(fond(-.22,-.02,x),j===NB-1?1:1-fond(.5,.68,x));d.style.opacity=o;d.style.transform=`translateY(${x<0?(1-o)*26:(1-o)*-26}px)`;d.style.visibility=o<.02?'hidden':'';});
  const an=Math.PI*(1-borne((mn-420)/(1260-420))),c=$('#arc circle');c.setAttribute('cx',100+96*Math.cos(an));c.setAttribute('cy',86-82*Math.sin(an));c.style.fill=mn>1200?'#e8ecff':'';
  [...$('#pistes').children].forEach((d,j)=>d.setAttribute('aria-current',i===j+1));
  return i;}
(async()=>{
  let E;try{E=Moteur($('#film'),JOUR);await E.prend(0);}catch(e){console.warn(e);E=null;$('#film').remove();scene.style.backgroundImage=`url(${JOUR[0].n}.webp)`;}
  ouvre();const œil=regard(scene);let s=0,ouv=calme?1:0,T=20,vu=-1;
  const cible=()=>borne((scrollY-jour.offsetTop)/pas(),0,NB+.45);s=cible();
  if(E){E.taille();let r;addEventListener('resize',()=>{clearTimeout(r);r=setTimeout(()=>{E.q=0;E.taille();const v=debout()?PORT:PAYS;if(v.n!==JOUR[0].n){E.lache(0);Object.assign(JOUR[0],v);E.prend(0);}},120);});setTimeout(()=>E.prend(1),400);}
  boucle(jour,(dt)=>{dt=Math.min(dt,.1);const c=cible();s+=(c-s)*(calme?1:1-Math.exp(-dt*6.5));if(Math.abs(c-s)<.0005)s=c;T+=dt;ouv=Math.min(1,ouv+dt/3.2);
    const i=mots(s);
    if(!E||E.mort){if(i!==vu){vu=i;scene.style.backgroundImage=`url(${JOUR[i].n}${petit?'-m':''}.webp)`;}return;}
    E.rythme(dt);if(!calme)œil.pas(dt,T);
    const a=Math.min(NB,Math.floor(s)),l=s-a,m=a<NB?borne((l-.52)/.48):0,me=m*m*(3-2*m);
    if(a!==vu){vu=a;E.prend(a);E.prend(a+1);setTimeout(()=>{if(vu===a)E.prend(a+2);},500);const g=petit?1:3;JOUR.forEach((o,j)=>{if(j&&(j<a-g||j>a+g+1))E.lache(j);});}
    const o=1-Math.pow(1-ouv,3),depart=(1-o)*.2;
    const za=(a?0:-0)+.04+depart+Math.max(0,l)*.34+me*.5,zb=.3*(1-me)*-.35+.04;
    let k=a;while(k>0&&!JOUR[k].x)k--;
    E.pose(k,k===a?a+1:-1,za,zb,me,-œil.x*.03,-œil.y*.016,T);});
})();

/* ---------- les pièces ---------- */
const PIECES=[
 {n:'grande',f:[.5,.5],fp:[.52,.5],a:['La grande chambre','Fauteuils en cuir et vue sur les champs'],b:['The large bedroom','Leather armchairs and a view over the fields']},
 {n:'fleurie',f:[.5,.55],fp:[.48,.5],a:['La chambre fleurie','Un grand lit et deux lampes tressées'],b:['The floral bedroom','A large bed and two woven lamps']},
 {n:'jumeaux',f:[.5,.55],fp:[.62,.5],a:['Les lits jumeaux','Pour les enfants, ou pour deux amis'],b:['The twin room','For children, or two friends']},
 {n:'bleue',f:[.5,.55],fp:[.62,.5],a:['La chambre bleue','La couleur de la maison, jusque sur le lit'],b:['The blue bedroom','The colour of the house, right onto the bed']},
 {n:'lavande',f:[.4,.55],fp:[.36,.5],a:['La chambre du matin','Celle qui prend la première lumière'],b:['The morning bedroom','Soft light and thick curtains']},
 {n:'salon',f:[.5,.5],fp:[.5,.5],a:['Le grand salon','Plafond sculpté et banquette pour tout le monde'],b:['The main living room','Carved ceiling and seats for everyone']},
 {n:'petitsalon',f:[.5,.5],fp:[.5,.5],a:['Le petit salon','Pour un thé, au calme'],b:['The small lounge','For a quiet cup of tea']}];
PIECES[4].a[1]='Lumière douce et rideaux épais';
let ici=0,vers=0,mp=0,VE=null;const file=()=>{const p=PIECES[vers],x=L==='fr'?p.a:p.b;$('#pnom').textContent=x[0];$('#ptxt').textContent=x[1];$$('#onglets button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===vers);b.setAttribute('aria-label',(L==='fr'?PIECES[i].a:PIECES[i].b)[0]);});};
let montre=async i=>{vers=ici=i;file();$('#piece').style.backgroundImage=`url(${PIECES[i].n}-m.webp)`;};
PIECES.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.onclick=e=>{e.stopPropagation();montre(i);};$('#onglets').append(b);});file();
new IntersectionObserver(async(e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();$$('#onglets button').forEach((b,i)=>b.style.backgroundImage=`url(${PIECES[i].n}-m.webp)`);
  const el=$('#piece');try{VE=Moteur($('#vue'),PIECES);await VE.prend(0);}catch(x){console.warn(x);$('#vue').remove();montre(0);return;}
  VE.taille();addEventListener('resize',()=>setTimeout(()=>{VE.q=0;VE.taille();},150));const r=regard(el);let T=0,z=.12,att=null;
  montre=async i=>{if(i===vers)return;vers=i;file();att=i;await VE.prend(i).catch(()=>{});if(att!==i)return;if(mp>0){ici=PIECES[prochain].x?prochain:ici;}prochain=i;mp=.0001;};
  let prochain=0;PIECES.reduce((q,_,i)=>q.then(()=>VE.prend(i)).then(()=>new Promise(k=>setTimeout(k,120))).catch(()=>{}),Promise.resolve());
  boucle(el,dt=>{dt=Math.min(dt,.1);T+=dt;VE.rythme(dt);if(!calme)r.pas(dt,T);if(mp>0){mp=calme?1:Math.min(1,mp+dt/1.25);if(mp>=1){ici=prochain;mp=0;}}
    const e=mp*mp*(3-2*mp);VE.pose(ici,prochain,.1+e*.75,.1-.12*(1-e),e,-r.x*.075,-r.y*.034,T);});
},{rootMargin:'700px'}).observe($('#piece'));

/* ---------- le manège ---------- */
const ENVIES=[['chevaux-m','Voir les chevaux','Meet the horses','40% 40%'],['bain','Plonger','Dive in','50%'],['arc','Tirer à l\'arc','Try archery','50%'],['oranger','Sentir l\'oranger','Smell the orange tree','30%'],['yoga','S\'étirer sur l\'herbe','Stretch on the grass','60%'],['vigne','Marcher dans la vigne','Walk through the vines','50%'],['vaches','Saluer les vaches','Say hello to the cows','70% 0'],['barbecue','Allumer le barbecue','Light the barbecue','30%'],['kiosque','Déjeuner au kiosque','Lunch in the gazebo','50%']];
const roue=$('#roue'),man=$('#manege');
ENVIES.forEach(([i,a],k)=>{const g=document.createElement('figure');g.innerHTML=`<img src="${i}.webp" alt="" loading="lazy" draggable="false" style="object-position:${ENVIES[k][3]}"><figcaption>${a}</figcaption>`;roue.append(g);});
let ang=0,vit=-6,tir=null,ray=0;const ronde=()=>{const w=roue.firstChild.offsetWidth;ray=w/2/Math.tan(Math.PI/ENVIES.length)*1.22;[...roue.children].forEach((g,k)=>g.style.transform=`rotateY(${k*360/ENVIES.length}deg) translateZ(${ray}px)`);};ronde();addEventListener('resize',ronde);
man.addEventListener('pointerdown',e=>{tir={x:e.clientX,t:e.timeStamp};});
addEventListener('pointermove',e=>{if(!tir)return;const d=e.clientX-tir.x,dt=Math.max(8,e.timeStamp-tir.t)/1000,k=57.3/Math.max(1,ray);ang+=d*k;vit=borne(d*k/dt,-260,260);tir={x:e.clientX,t:e.timeStamp};},{passive:true});
['pointerup','pointercancel'].forEach(n=>addEventListener(n,()=>tir=null));
boucle(man,dt=>{dt=Math.min(dt,.1);if(!tir){const base=calme?0:(vit<0?-6:6);vit+=(base-vit)*(1-Math.exp(-dt*1.7));ang+=vit*dt;}roue.style.transform=`translateZ(${-ray*.8}px) rotateY(${ang}deg)`;
  [...roue.children].forEach((g,k)=>{const c=Math.cos((ang+k*360/ENVIES.length)*Math.PI/180);g.style.opacity=fond(-.05,.75,c);});});

/* ---------- réservation ---------- */
const auj=new Date();auj.setHours(0,0,0,0);let dec=0,deb=null,fin=null;const nb={ad:2,en:0},OPT=[['Petit-déjeuner','Breakfast'],['Repas de la ferme','Farm meals'],['Chevaux','Horses'],['Tir à l\'arc','Archery'],['Quad','Quad bike'],['Barbecue','Barbecue'],['Groupe ou fête','Group or party']],pris=new Set();
const loc=()=>L==='fr'?'fr-FR':'en-GB',dat=(d,o)=>d.toLocaleDateString(loc(),o||{weekday:'short',day:'numeric',month:'long'}),nuits=()=>Math.round((fin-deb)/864e5);
function mois(el,k){const p=new Date(auj.getFullYear(),auj.getMonth()+dec+k,1),n=new Date(p.getFullYear(),p.getMonth()+1,0).getDate(),v=(p.getDay()+6)%7;el.innerHTML='';
  const h=document.createElement('h4');h.textContent=dat(p,{month:'long',year:'numeric'});const g=document.createElement('div');g.className='grille';
  for(let i=0;i<7;i++){const s=document.createElement('span');s.textContent=new Date(2024,0,1+i).toLocaleDateString(loc(),{weekday:'short'}).slice(0,3);g.append(s);}
  for(let i=0;i<v;i++)g.append(document.createElement('i'));
  for(let i=1;i<=n;i++){const d=new Date(p.getFullYear(),p.getMonth(),i),b=document.createElement('button');b.type='button';b.textContent=i;b.setAttribute('aria-label',dat(d,{day:'numeric',month:'long',year:'numeric'}));if(d<auj)b.disabled=true;
    const a=deb&&+d===+deb,z=fin&&+d===+fin;b.className=[a||z?'bord':'',a?'debut':'',z?'fin':'',(a||z)&&fin?'suite':'',deb&&fin&&d>deb&&d<fin?'dans':''].join(' ').trim();if(a||z)b.setAttribute('aria-pressed','true');
    b.onclick=()=>{if(!deb||fin||d<=deb){deb=d;fin=null;}else fin=d;$('#erreur').hidden=true;rendu();};g.append(b);}
  el.append(h,g);}
const gens=()=>`${nb.ad} ${T(nb.ad>1?'adultes':'adulte',nb.ad>1?'adults':'adult')}`+(nb.en?`, ${nb.en} ${T(nb.en>1?'enfants':'enfant',nb.en>1?'children':'child')}`:'');
const sej=()=>!deb?T('Choisissez votre arrivée','Choose your arrival'):!fin?T(`Arrivée ${dat(deb)}, choisissez le départ`,`Arriving ${dat(deb)}, choose your departure`):T(`${dat(deb)} au ${dat(fin)}, ${nuits()} nuit${nuits()>1?'s':''}`,`${dat(deb)} to ${dat(fin)}, ${nuits()} night${nuits()>1?'s':''}`);
const env=()=>[...pris].map(i=>OPT[i][L==='fr'?0:1]).join(', ');
function rendu(){mois($('#m0'),0);mois($('#m1'),1);$('#prec').disabled=dec===0;$('#rd').textContent=sej();$('#rv').textContent=gens();$('#re0').hidden=!pris.size;$('#re').textContent=env();$('#ad').textContent=nb.ad;$('#en').textContent=nb.en;
  $('#puces').replaceChildren(...OPT.map((o,i)=>{const b=document.createElement('button');b.type='button';b.textContent=o[L==='fr'?0:1];b.setAttribute('aria-pressed',pris.has(i));b.onclick=()=>{pris.has(i)?pris.delete(i):pris.add(i);rendu();$('#puces').children[i].focus();};return b;}));}
$('#prec').onclick=()=>{dec=Math.max(0,dec-1);rendu();};$('#suiv').onclick=()=>{dec=Math.min(18,dec+1);rendu();};
$$('.compte button').forEach(b=>b.onclick=()=>{const c=b.dataset.c;nb[c]=borne(nb[c]+ +b.dataset.d,c==='ad'?1:0,40);rendu();});
$('#groupe').onclick=()=>{pris.add(6);nb.ad=Math.max(nb.ad,10);rendu();};
const lettre=()=>T(`Bonjour Rafiq, je voudrais réserver à la ferme Instant Saisons.\n\nDates : ${sej()}\nVoyageurs : ${gens()}`,`Hello Rafiq, I would like to book a stay at Instant Saisons.\n\nDates: ${sej()}\nGuests: ${gens()}`)+(pris.size?`\n${T('Envies : ','Extras: ')}${env()}`:'')+`\n\n${T('Est-ce disponible, et à quel prix ? Merci','Is it available, and at what price? Thank you')}${$('#prenom').value.trim()?', '+$('#prenom').value.trim():''}`;
$('#resa').onsubmit=e=>{e.preventDefault();if(!deb||!fin){const x=$('#erreur');x.hidden=false;x.textContent=T('Choisissez vos dates d\'arrivée et de départ dans le calendrier.','Choose your arrival and departure dates in the calendar.');return;}open('https://wa.me/212661294546?text='+encodeURIComponent(lettre()),'_blank','noopener');};

/* ---------- l'heure et le temps qu'il fait à la ferme ---------- */
let meteo=null;const direct=()=>{const o={hour:'numeric',minute:'2-digit',timeZone:'Africa/Casablanca',hour12:false},h=new Date().toLocaleTimeString('fr-FR',o).replace(':',L==='fr'?' h ':':');
  $('#direct').textContent=T(`Il est ${h} à la ferme`,`It is ${h} at the farm`)+(meteo?(new Date().toLocaleTimeString('fr-FR',o).padStart(5,'0')<meteo.c?T(` et il fait ${meteo.t}°. Le soleil se couche à ${meteo.c.replace(':',' h ')}.`,` and ${meteo.t}°C. The sun sets at ${meteo.c}.`):T(` et il fait ${meteo.t}°. Le soleil s'est couché à ${meteo.c.replace(':',' h ')}.`,` and ${meteo.t}°C. The sun set at ${meteo.c}.`)):T('. Skhirat, entre Rabat et Casablanca.','. Skhirat, between Rabat and Casablanca.'));};
fetch('https://api.open-meteo.com/v1/forecast?latitude=33.79&longitude=-7.02&current=temperature_2m&daily=sunset&timezone=Africa%2FCasablanca&forecast_days=1').then(r=>r.json()).then(j=>{meteo={t:Math.round(j.current.temperature_2m),c:j.daily.sunset[0].slice(11)};direct();}).catch(()=>{});
setInterval(direct,20000);

/* ---------- langue, en-tête, carte, frise ---------- */
$$('[data-en]').forEach(e=>e.dataset.fr=e.textContent);
function langue(l){L=l;document.documentElement.lang=l;$$('[data-en]').forEach(e=>e.textContent=e.dataset[l]);$('#langue').textContent=l==='fr'?'EN':'FR';$('#langue').setAttribute('aria-label',l==='fr'?'English version':'Version française');[...roue.children].forEach((g,k)=>g.lastChild.textContent=ENVIES[k][l==='fr'?1:2]);file();rendu();direct();try{localStorage.setItem('l',l);}catch(e){}}
$('#langue').onclick=()=>langue(L==='fr'?'en':'fr');
let gl=null;try{gl=localStorage.getItem('l');}catch(e){}langue(gl||((navigator.language||'fr').slice(0,2)==='fr'||!/^en/.test(navigator.language||'')?'fr':'en'));
let av=0;const defile=()=>{const y=scrollY,b=jour.offsetTop+jour.offsetHeight-innerHeight,s=y/pas();teinte(y<b+innerHeight*.9?(s>.55?'nuit':''):'plein'+(y>av+2&&y>b+innerHeight*1.4?' cache':y<av-2?'':ton.includes('cache')?' cache':''));av=y;const r=$('#reserver').getBoundingClientRect();$('#barre').classList.toggle('on',y>b+innerHeight*.35&&(r.top>innerHeight*.8||r.bottom<0));};addEventListener('scroll',defile,{passive:true});addEventListener('resize',defile);defile();
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();$('#carte').innerHTML='<iframe title="Carte" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=33.7918145,-7.0198945&z=12&output=embed"></iframe>';}},{rootMargin:'500px'}).observe($('#carte'));
/* le motif des grilles bleues de la maison */
const vol=(x,sx,sy)=>`<path transform="translate(${x} 23) scale(${sx} ${sy})" d="M2 0C2 13 10 20 19 19C27 18 28 8 21 7C15 6 13 13 18 14"/>`;
$('#frise').innerHTML=`<defs><pattern id="g" width="72" height="46" patternUnits="userSpaceOnUse"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">${[vol(36,1,1),vol(36,-1,1),vol(36,1,-1),vol(36,-1,-1)].join('')}<path d="M0 1.2H72M0 44.8H72M36 1V45M0 1V45M72 1V45"/></g><rect x="32" y="17" width="8" height="12" fill="currentColor"/></pattern></defs><rect width="100%" height="46" fill="url(#g)"/>`;
})();
