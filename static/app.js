import {Ease} from './ease.js';
import {Awake} from './awake.js';
import {Openers} from './openers.js';
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {loadRosa} from './head.js';
import {loadFaces} from './faces.js';
// on the public page the door (door.js) has set where the server is and this visitor's pass
const OUT=window.ROSA,api=n=>OUT?OUT.api+n:'api/'+n,pass=OUT?{Authorization:'Bearer '+OUT.token}:{},count=n=>{const e=$('#left-over');if(e&&n!==''&&n!=null)e.textContent=n+(+n===1?' question left':' questions left')};
const $=q=>document.querySelector(q),st=$('#state'),cv=$('#c'),P=new URLSearchParams(location.search);
const capture=['shot','strip','sheet','play'].some(k=>P.has(k));
// On software GL, presenting a still-busy canvas can block the whole page.
function slowGL(){
  const probe=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'});
  const info=probe?.getExtension('WEBGL_debug_renderer_info');
  const slow=info&&/swiftshader|llvmpipe|software/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL));
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  return slow;
}
const software=!capture&&slowGL(),surface=software?document.createElement('canvas'):cv;
const screen2d=software?cv.getContext('2d',{alpha:false}):null;
const R=new THREE.WebGLRenderer({canvas:surface,antialias:!software,powerPreference:'high-performance',preserveDrawingBuffer:software||P.has('shot')});
R.toneMapping=THREE.NoToneMapping;R.shadowMap.enabled=!software;R.shadowMap.type=THREE.PCFShadowMap;
const gl=R.getContext();
let renderScale=software?.65:1,fence=null,slowFrames=0;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(20,1,60,6000);cam.up.set(0,0,1);
let bodyView;
let initializedDone;const initialized=new Promise(resolve=>initializedDone=resolve);
let rosa,face,ctl,film,lamps=new THREE.Group(),zoom=1,sub=[0,0];sc.add(lamps);
// ---- the film's camera and lamps; on a tall screen (k) she comes closer, so that she fills it from top to bottom
function setCam(){const c=rosa.J.cam,z=film.z*zoom,w=cv.clientWidth,h=cv.clientHeight,k=Math.max(1,Math.min(1.55,h/w*.72)),s=Math.min(w,h*1.02)*k,up=film.up-.136*(k-1),dpr=Math.min(devicePixelRatio,P.has('shot')?1:2,capture?2:Math.sqrt(1100000/Math.max(1,w*h)))*renderScale;R.setPixelRatio(dpr);R.setSize(w,h,false);
  const f=Math.exp(c.p[5]+c.p[6])/1024*z;cam.fov=2*Math.atan(.5*h/s/f)*180/Math.PI;cam.aspect=w/h;cam.updateProjectionMatrix();film.shift=[((512-c.p[3])/1024*z+0)*s/w*2,((c.p[4]-512)/1024*z+up)*s/h*2];rosa.HU.px.value=1660*2*Math.tan(cam.fov*Math.PI/360)/(h*dpr);cam.projectionMatrix.elements[8]=film.shift[0]+sub[0];cam.projectionMatrix.elements[9]=film.shift[1]+sub[1];cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
const VIEWS={Film:{z:.76,up:.035,a:0,t:[0,-60,560]},Face:{z:1.12,up:-.04,a:0,t:[0,-60,560]},Lips:{z:2.9,up:-.42,a:0,t:[0,-60,520]},Eyes:{z:2.5,up:.03,a:0,t:[0,-60,560]},'45°':{z:.74,up:.035,a:42},Side:{z:.72,up:.035,a:88}};
function view(n){bodyView?.show(false);const v=VIEWS[n];film={...film,z:v.z,up:v.up};zoom=1;const e=new THREE.Vector3(...rosa.J.cam.e),d=v.a*Math.PI/180;e.applyAxisAngle(new THREE.Vector3(0,0,1),d);cam.position.copy(e);const R0=rosa.J.cam.R;const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(...R0[0]),new THREE.Vector3(...R0[1]).negate(),new THREE.Vector3(...R0[2]).negate());ctl.target.copy(e).add(new THREE.Vector3(0,0,-1).applyMatrix4(m).applyAxisAngle(new THREE.Vector3(0,0,1),d).multiplyScalar(1660));ctl.update();setCam();mark('#views',n);window.siosFrameBridge?.context({kind:'app.view',page:'Rosa',item:n+' view'})}
const mark=(q,n)=>document.querySelectorAll(q+' button').forEach(b=>b.classList.toggle('on',b.textContent===n));
function light(){const L=rosa.J.light,key=[];L.l.forEach(([az,el,E,wide],i)=>{const a=az*Math.PI/180,e=el*Math.PI/180,l=new THREE.DirectionalLight(new THREE.Color(1,.99,.975),E*Math.PI);l.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(900);lamps.add(l,l.target);if(i===0||i===1){l.castShadow=true;l.shadow.mapSize.set(768,768);const s=l.shadow.camera;s.left=s.bottom=-260;s.right=s.top=260;s.near=300;s.far=1500;l.shadow.bias=-.0012;l.shadow.normalBias=1.8;l.shadow.radius=i?13:11;l.shadow.intensity=i?.45:.62}key.push(l)});
  sc.add(new THREE.AmbientLight(new THREE.Color(1,.985,.97),L.amb*Math.PI*2.2));sc.background=new THREE.Color(...rosa.J.back);
  // what gold and wet skin mirror: soft lamps in a dark room
  const pm=new THREE.PMREMGenerator(R),e=new THREE.Scene();e.background=new THREE.Color(.02,.021,.024);for(const [az,el,E,w] of L.l){const a=az*Math.PI/180,q=el*Math.PI/180,o=new THREE.Mesh(new THREE.SphereGeometry(Math.max(1.4,w/20),24,16),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.96,.9).multiplyScalar(E*5)}));o.position.set(Math.sin(a)*Math.cos(q),Math.sin(q),Math.cos(a)*Math.cos(q)).multiplyScalar(6);e.add(o)}
  rosa.gold.envMap=pm.fromScene(e,.02).texture;rosa.gold.envMapIntensity=1.1}
// ---- movement: a track is n frames of shapes, feelings and turns
const f4=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Float32Array(u.buffer)};
const track=j=>{const T={...j,q:f4(j.q),w:f4(j.w),b:f4(j.body),seal:j.seal?f4(j.seal):null};if(j.endq){T.endq=new Float32Array(200);T.endq.set(f4(j.endq));T.endq.set(T.w.subarray((T.n-1)*T.feelings,T.n*T.feelings),T.shapes)}return T};
// all that can be done before her turn to speak comes
const ready=async j=>{const T=track(j),quiet=/tongue/i.test(j.text||'');return {T,b:quiet?null:await ac.decodeAudioData(f4u(j.audio).buffer),j,quiet}}
let still={},mode='idle',say=null,turns=0,meets=false;   // meets: this is the first thing said in this chat; while she thinks about it she looks at him (owner, 1 Jan 2027: "first message she looks top right")
// he is typing: words of his stand in the box. Then she looks at him, listening; the look up and to the right is for thinking only
const typing=()=>{const q=$('#q');return !!q.value&&q.matches(':focus')};
function read(T,t,o,b){const n=T.n,x=t*T.fps;let i=Math.floor(x),f=x-i,k;if(T.loop){i%=n;k=(i+1)%n;const m=T.n-20;}else{i=Math.min(n-1,i);k=Math.min(n-1,i+1)}
  const S=T.shapes,E=T.feelings,B=12;for(let c=0;c<S;c++)o[c]=T.q[i*S+c]*(1-f)+T.q[k*S+c]*f;for(let c=0;c<E;c++)o[S+c]=T.w[i*E+c]*(1-f)+T.w[k*E+c]*f;o.fill(0,S+E);for(let c=0;c<B;c++)b[c]=T.b[i*B+c]*(1-f)+T.b[k*B+c]*f;if(typeof rosa==='object'&&rosa)rosa.meet=T.seal?T.seal[i]*(1-f)+T.seal[k]*f:0}
const A1=new Float32Array(200),B1=new Float32Array(12),N1=180;let hold=null;const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
// One thing always passes into the next. What she was just doing, and how fast it was moving, is carried over and dies away under the new thing: nothing stops, jumps or starts again.
// Lips and jaw let go quickly, her feeling and her head take their time.
const BROW=new Set([101,102,103,104,105,162,163,165,166]);   // 1 Jan 2027: a line lifts her brows over half a second; those of the sentence before must not be gone by then (in grief they fell halfway and rose again)
const flow={x:new Float32Array(N1+12),v:new Float32Array(N1+12),at:new Float32Array(N1+12),to:new Float32Array(N1+12),since:9,new:false,talk:false};
const smile=typeof Ease==='undefined'?null:new Ease();
function carry(a,b,dt){const F=flow,n=N1+12;if(F.new){for(let i=0;i<n;i++){F.x[i]=F.at[i]-(i<N1?a[i]:b[i-N1]);F.to[i]=Math.max(-12,Math.min(12,F.v[i]))}smile?.split(F.x,F.to);F.new=false;F.since=0}
  F.since+=dt;smile?.left(a,F.since);for(let i=0;i<n;i++){const g=i<N1?a:b,j=i<N1?i:i-N1;if(F.since<3){const w=i<72?(F.talk?15:10):i<N1?(F.talk&&BROW.has(i)?5:8):5,t=F.since;g[j]+=(F.x[i]+(F.to[i]+w*F.x[i])*t)*Math.exp(-w*t)}if(dt>0)F.v[i]=(g[j]-F.at[i])/Math.max(dt,.004);F.at[i]=g[j]}}
// the sound card's clock moves in small steps; her face moves evenly and only leans towards it
function even(s,dt){const t=s.clock();if(s.even===undefined||Math.abs(t-s.even-dt)>.09)s.even=t;else{s.even+=dt;s.even+=(t-s.even)*.12}return s.even}
// the middle of her resting moves: what is left of them is breathing, blinks and small turns, laid over whatever she feels
const middle=s=>s.m??=(()=>{const a=new Float32Array(N1),b=new Float32Array(12);for(let i=0;i<s.n;i++){for(let c=0;c<s.shapes;c++)a[c]+=s.q[i*s.shapes+c]/s.n;for(let c=0;c<s.feelings;c++)a[s.shapes+c]+=s.w[i*s.feelings+c]/s.n;for(let c=0;c<12;c++)b[c]+=s.b[i*12+c]/s.n}return{a,b}})();
// her next sentence sounds already while its exact face is still being made: until then her mouth follows the sound, on the face she ended the last one with
const ahead=()=>!!say&&typeof live!=='undefined'&&!!live?.at&&!live.over&&live!==say.src;
function pose(T){const dt=T-pose.l||0;pose.l=T;if(mode==='think'&&!say&&typeof live!=='undefined'&&live?.at&&!live.over)go('voice');let talk=mode==='talk'&&say,w=-1;
  if(talk){const t=w=P.has('at')?+P.get('at'):even(say,dt);const end=Math.max(say.T.dur,(say.T.n-1)/say.T.fps);read(say.T,Math.max(0,Math.min(t,end)),A1,B1);if(typeof meets!=='undefined'&&meets)meets=!!smile?.open(A1,t,say.T.words?.[0]?.[1]);words(say.clock());if((t>end+.02||ahead())&&!P.has('at')){hold={a:say.T.endq?say.T.endq:A1.slice(),b:B1.slice(),more:say.more,at:T};go('hold');talk=null}}
  if(!talk){const on=mode==='hold'||mode==='talk'||mode==='voice'?'idle':mode,you=typing(),kind=you||on==='think'&&meets?'listen':on,s=still[kind];if(you!==!!pose.you){pose.you=you;flow.new=true;flow.talk=false}read(s,(T+(kind==='think'?3:0))%(s.n/s.fps),A1,B1);
    // after a sentence the feeling stays on her face, alive; it lets go slowly once nothing more comes
    if(mode==='hold'){const on=!!hold.more?.();if(on)hold.at=T;$('#cap').classList.toggle('gone',!on);const k=1-ease((T-hold.at-.5)/2.6),m=middle(s);for(let i=0;i<N1;i++)A1[i]+=k*(hold.a[i]-m.a[i]);for(let i=0;i<12;i++)B1[i]+=k*(hold.b[i]-m.b[i]);if(k<=0){mode='idle';hold=null;say=null;$('#cap').textContent=''}smile?.rest(A1,mode,dt,1-k);smile?.hear(A1,ahead()?live.loud?.():null,dt)}else{smile?.rest(A1,you?'listen':mode,dt);if(mode==='voice')smile?.hear(A1,live?.at&&!live.over?live.loud?.():null,dt)}}
  carry(A1,B1,dt);act(face.put(A1,Math.min(.1,Math.max(0,dt)),talk&&w>-.12&&w<say.T.dur-.05,P.has('shot')))}
// the face, and the small head moves that go with it: two parts head, one part neck
const B2=new Float32Array(12);function act(o){B2.set(B1);for(let i=0;i<3;i++){B2[i]+=face.head[i]*.68;B2[3+i]+=face.head[i]*.32}rosa.put(o,B2);rosa.tear(face.cry);if(TR)trace(o)}
// ?trace=1: how far 160 points of her face (not the lids: a blink is always fast) move in every frame, in mm, and how hard that changes, with what she was doing: the check that nothing jumps when one thing passes into the next
const TR=P.has('trace'),TL=[];function trace(o){const t=pose.l,S=rosa.J.scale.p,d=rosa.U.shP.value.image.data,L=rosa.S;if(!trace.i){const p=rosa.core.pos,[a,n]=rosa.J.parts.skin,ix=rosa.core.index,q=[];for(let k=a;k<a+n;k+=3){const v=ix[k];const z=p[v*3+2];if(p[v*3+1]<-55&&z>480&&z<590&&(z<542||z>576||Math.abs(p[v*3])<11))q.push(v)}trace.i=Array.from({length:160},(_,k)=>q[Math.floor(k*q.length/160)])}
  const x=new Float32Array(480);for(let c=0;c<rosa.K+rosa.E;c++){const a=o[c]*S[c]/32767;if(Math.abs(o[c])<1e-4)continue;for(let k=0;k<160;k++){const b=(c*L)+trace.i[k]*4;for(let e=0;e<3;e++)x[k*3+e]+=a*d[b+e]}}
  const p=trace.p,h=B2.slice(0,6);if(p){const dt=Math.max(.004,t-p.t),v=x.map((y,k)=>(y-p.x[k])/dt/30),w=h.map((y,k)=>(y-p.h[k])/dt/30);let m=0,q=0,hv=0,hq=0;for(let k=0;k<160;k++){m=Math.max(m,Math.hypot(v[k*3],v[k*3+1],v[k*3+2]));if(p.v)q=Math.max(q,Math.hypot(v[k*3]-p.v[k*3],v[k*3+1]-p.v[k*3+1],v[k*3+2]-p.v[k*3+2]))}for(let k=0;k<6;k++){hv=Math.max(hv,Math.abs(w[k]));if(p.w)hq=Math.max(hq,Math.abs(w[k]-p.w[k]))}TL.push([t,mode+(say?' '+(say.T.text||'').slice(0,14):''),m,q,hv,hq]);trace.p={t,x,h,v,w}}else trace.p={t,x,h}}
const traced=()=>{const R=[],big=(w,i)=>w.reduce((a,b)=>Math.max(a,b[i]),0),row=(n,w)=>`${n}: face ${big(w,2).toFixed(2)} mm a frame, change ${big(w,3).toFixed(2)}; head ${big(w,4).toFixed(2)} deg, change ${big(w,5).toFixed(2)}`;let n=0;for(let i=1;i<TL.length;i++)if(TL[i][1]!==TL[i-1][1]){n++;R.push(row(`${TL[i][0].toFixed(2)} s ${TL[i-1][1]} > ${TL[i][1]}`,TL.filter(x=>x[0]>TL[i][0]-.05&&x[0]<TL[i][0]+.12)))}const talk=TL.filter(x=>x[1].startsWith('talk'));R.push(row('ALL HER TALKING',talk),'HARDEST');return R.concat(TL.slice().sort((a,b)=>b[3]-a[3]).slice(0,6).map(x=>`${x[0].toFixed(2)} s ${x[1]} change ${x[3].toFixed(2)}`)).join('\n')};
if(TR)setInterval(()=>{let e=$('#traced');if(!e){e=document.createElement('pre');e.id='traced';e.style.cssText='position:fixed;left:0;top:0;z-index:9;background:#000c;color:#fff;font:11px monospace;margin:0;padding:6px;max-width:900px;white-space:pre-wrap';document.body.append(e)}e.textContent=traced()},700);
function go(m){flow.new=true;flow.talk=m==='talk';mode=m}
// each word lights up as she says it: over her, and in what was said. One effect for a charged word, nothing on the rest.
const SPARK={wet:'drip',moan:'breath',moans:'breath',moaning:'breath',kiss:'blush',kisses:'blush',kissing:'blush',fuck:'heat',fucking:'heat',fucked:'heat',cum:'throb',cumming:'throb',cry:'tear',cries:'tear',crying:'tear',tears:'tear'};
function spark(w){return SPARK[((w||'').toLowerCase().match(/[a-z']+/)||[''])[0]]||''}
function captionWord(cap,word){
  const span=document.createElement('span');
  span.textContent=word+' ';
  const effect=spark(word);
  if(effect)span.classList.add(effect);
  span.classList.add('on');
  cap.append(span);
  cap.classList.remove('gone');
}
function words(t){if(!say?.T?.words)return;const W=say.T.words;if(!W.length){if(t>=-1e-3)say.pull?.(0);return}let n=0;while(n<W.length&&t>=+W[n][1])n++;if(n===say.shown)return;say.shown=n;say.pull?.(n);const cap=$('#cap');while(cap.children.length<n)captionWord(cap,W[cap.children.length][0]||'');if(n>6)cap.scrollTop=cap.scrollHeight;const log=say.log||[];for(let i=0;i<log.length;i++)log[i].classList.toggle('on',i<n)}
let ac;const wake=()=>{ac??=new AudioContext();if(ac.state!=='running')ac.resume()};addEventListener('pointerdown',wake);addEventListener('keydown',wake);
// the phone stays awake from the question to a little after her last word (awake.js); back from a dark screen, her sound goes on
const awake=new Awake({busy:()=>mode==='talk'||mode==='voice'||mode==='hold'||flights.length>0||mode==='think'&&!$('#cap').classList.contains('gone')});
setInterval(()=>awake.tick(),500);document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(ac)wake();awake.tick()});
for(const[q,e]of[['#ask','submit'],['#mic','click']])$(q)?.addEventListener(e,()=>awake.on());
// an answer goes to her voice in parts, all at once: she starts on the first while the rest is still being made
const TNG='[sticks tongue out]';
// her first short sentence, alone, so that her voice has little to make before she can begin; a long one is cut at a comma. The server cuts the same way (quick.py, opening) and is already having it spoken when the page asks
const spokenWords=x=>x.replace(/\[[^\]]*\]?/g,' ').match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu)||[];
function opening(text){let at=0;for(const m of text.matchAll(/[.!?…]+["'”]?(?=\s|$)/g)){at=m.index+m[0].length;if(spokenWords(text.slice(0,at)).length>=2)break}
  const first=at?text.slice(0,at):text;for(const m of first.matchAll(/[,;:—–]\s+/g))if(spokenWords(first.slice(0,m.index)).length>=3&&spokenWords(first.slice(m.index+m[0].length)).length>=4)return m.index+m[0].length;
  return at&&spokenWords(first).length?at:0}
function parts(text){const cut=text.split(/(\[[^\]]*tongue[^\]]*\])/i);if(cut.length>1)return cut.flatMap(x=>/^\[[^\]]*tongue/i.test(x)?[x]:/\w/.test(x.replace(/\[[^\]]*\]?/g,''))?parts(x):[]);const at=opening(text),rest=text.slice(at),open=at&&spokenWords(rest).length?text.slice(0,at).trim():'';if(open)text=rest;const bits=text.match(/(?:\[[^\]]*\]\s*)*[^.!?\[]*(?:[.!?…]+["']?|$)|\[[^\]]*\]/g)?.map(x=>x.trim()).filter(Boolean)||[text],out=[];const n=x=>(x.replace(/\[[^\]]*\]/g,'').match(/\w+/g)||[]).length;
  for(const b of bits){const l=out.length-1;if(l>=0&&(n(b)<4||n(out[l])<4||n(out[l])+n(b)<(l||!open?14:0)))out[l]+=' '+b;else out.push(b)}if(open)out.unshift(open);
  let feel='[warm]';return out.map(x=>{if(x[0]!=='[')x=feel+' '+x;const f=x.match(/\[[^\]]*\]/g).filter(t=>!/laugh|chuckl|giggl|cackl|sigh|gasp|breath|sob|scream/.test(t));if(f.length)feel=f[f.length-1];return x})}
// every sound has its own volume, so one that must stop fades instead of being chopped
function sound(buf){const src=ac.createBufferSource(),g=ac.createGain();src.buffer=buf;src.connect(g);g.connect(ac.destination);src.hush=()=>{try{const t=ac.currentTime;g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.025);src.stop(t+.03)}catch{}};return src}
// Asha, until her face is fine-tuned: her own voice, words on the portrait, Rosa's mesh stays hidden
async function voiceReady(j){wake();if(!j||j.head!==false||!j.audio)throw Error(CAST.asha.miss);const u=f4u(j.audio),b=await ac.decodeAudioData(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength));return{voice:true,b,text:j.text||'',dur:b.duration}}
async function playVoice(r){const mine=turn;say?.src?.hush();wake();const src=sound(r.b),at=ac.currentTime+.05;src.start(at);const cap=$('#cap');cap.classList.remove('gone');cap.replaceChildren();const tokens=r.text.match(/\[[^\]]*\]|[^\s\[]+/g)||[],p=line('her',''),spoken=tokens.filter(t=>t[0]!=='['&&/\w/.test(t));let ti=0;const due=()=>spoken.filter((_,i)=>ac.currentTime-at>=i/Math.max(spoken.length,1)*r.dur-1e-3).length;const put=upto=>{while(ti<tokens.length){const t=tokens[ti],word=t[0]!=='['&&/\w/.test(t),have=tokens.slice(0,ti).filter(x=>x[0]!=='['&&/\w/.test(x)).length;if((word||t[0]==='[')&&have>=upto)break;ti++;const tag=t[0]==='[',e=document.createElement(tag?'i':'span');e.textContent=(tag?t.slice(1,-1):t)+' ';if(!tag){const k=spark(t);if(k)e.classList.add(k);e.classList.add('on');const s=document.createElement('span');s.textContent=t+' ';const c=spark(t);if(c)s.classList.add(c);s.classList.add('on');cap.append(s)}p.append(e)}};const step=()=>{if(turn!==mine)return;put(due());if(ac.currentTime-at<r.dur+.08)requestAnimationFrame(step)};step();say={src,clock:()=>ac.currentTime-at};return new Promise(ok=>{let done=false;const finish=()=>{if(done)return;done=true;cap.classList.add('gone');ok()};const fade=src.hush.bind(src);src.hush=()=>{try{fade()}catch(e){} finish()};src.onended=()=>{if(turn!==mine){finish();return}put(spoken.length);finish()}})}
async function speak(r,more){const mine=turn;wake();const lead=face.wait(r.acts,r.words),tail=face.wait(r.acts,r.words,true),T=r.T,lat=(ac.outputLatency||ac.baseLatency||0);let src,at,follow=false;
  if(r.live&&!r.replay){if(say?.src&&say.src!==r.live)say.src.hush();src=r.live;follow=true;for(let i=0;i<80&&!src.at&&!src.over;i++)await new Promise(ok=>setTimeout(ok,20));if(turn!==mine)return;if(src.failed||!src.at)throw Error("Audio could not play. Try again.");at=src.at||0}
  else{if(say?.src)say.src.hush();const buf=r.replay&&r.raw?await ac.decodeAudioData(cat(r.raw).buffer):r.quiet?ac.createBuffer(1,Math.max(1,Math.ceil(T.dur*ac.sampleRate)),ac.sampleRate):r.b;if(turn!==mine)return;src=sound(buf);at=ac.currentTime+(r.queued?.025:mode==='hold'?.16:.2)+lead;src.start(at)}
  const cap=$('#cap');
  if(follow)src.aligned=true;
  if(follow&&src.preview&&T.words?.length&&cap.children.length===1){
    cap.children[0].textContent=T.words[0][0]+' ';
  }else{cap.replaceChildren();cap.classList.add('gone')}
  say={T,src,more,log:r.log,pull:r.pull,clock:()=>follow?(src.at?ac.currentTime-src.at-lat:-1):ac.currentTime-at-lat};go('talk');face.stop();face.play(r.acts,r.words,T,(follow?src.at||ac.currentTime:at)-ac.currentTime);// Caption timing uses audio output, independently of smoothed face motion.
  const current=say;
  if(T.words?.length)r.started?.(T.words[0][1]-current.clock());
  function caption(){
    if(turn!==mine||say!==current)return;
    const t=current.clock();words(t);
    const next=T.words?.[current.shown||0];
    if(next)setTimeout(caption,Math.max(5,Math.min(250,(next[1]-t)*1000)));
  }
  caption();
  return new Promise(ok=>{let done=false;const finish=()=>{if(done)return;done=true;ok()};const fade=src.hush.bind(src);src.hush=()=>{try{fade()}catch(e){} finish()};const ended=()=>{if(turn!==mine){finish();return}setTimeout(()=>{if(turn===mine&&say===current)words(current.clock());finish()},1000*(lat+tail))};if(src.ended)src.ended(ended);else src.onended=ended})}
const f4u=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
// mp3 frames: whole frames only, so the first words can play before the file ends
function mp3End(u){const br={1:[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320],2:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160]},sr={1:[44100,48000,32000],2:[22050,24000,16000],25:[11025,12000,8000]};let i=0;if(u.length>10&&u[0]===73&&u[1]===68&&u[2]===51){let n=0;for(let k=0;k<4;k++)n=n*128+(u[6+k]&127);i=10+n}let end=0;while(i+4<=u.length){if(u[i]!==255||(u[i+1]&224)!==224){i++;continue}const ver=(u[i+1]>>3)&3,layer=(u[i+1]>>1)&3,bi=(u[i+2]>>4)&15,si=(u[i+2]>>2)&3,pad=(u[i+2]>>1)&1;if(ver===1||layer!==1||!bi||bi===15||si===3){i++;continue}const v=ver===3?1:ver===2?2:25,kb=br[v===1?1:2][bi],rate=sr[v][si];if(!kb||!rate){i++;continue}const size=Math.floor((v===1?144:72)*kb*1000/rate)+pad;if(size<5||i+size>u.length)break;i+=size;end=i}return end}
function cat(xs){let n=0;for(const u of xs)n+=u.length;const o=new Uint8Array(n);let i=0;for(const u of xs){o.set(u,i);i+=u.length}return o}
// play the mp3 as whole frames arrive. The mouth joins later, on the same clock.
function liveVoice(ctx,onVoice){
  // The full alignment arrives later. Require five consecutive 5 ms
  // windows of audible energy before advancing the opening caption.
  let scan=0,voiced=0;
  function detect(audio){
    const pcm=audio.getChannelData(0),step=Math.round(audio.sampleRate*.005);
    while(scan+step<=pcm.length){
      let energy=0;
      for(let i=0;i<step;i++)energy+=pcm[scan+i]**2;
      scan+=step;
      voiced=energy/step>.012**2?voiced+1:0;
      if(voiced<5)continue;
      const cue=scan/audio.sampleRate,show=onVoice;
      onVoice=null;
      function check(){
        if(dead||over||api.aligned)return;
        const left=t0+cue+(ctx.outputLatency||ctx.baseLatency||0)-ctx.currentTime;
        if(left>0){setTimeout(check,Math.min(20,Math.max(4,left*1000)));return}
        show();
      }
      check();
      break;
    }
  }
  const g=ctx.createGain();g.connect(ctx.destination);const an=ctx.createAnalyser?.(),wave=an&&new Float32Array(an.fftSize=1024);if(an)g.connect(an);const sources=new Set(),raw=[];let buf=new Uint8Array(0),played=0,t0=0,dead=false,closed=false,busy=false,over=false,need=480,doneFn=null;
  const api={raw,push(u){if(dead||!u?.length)return;raw.push(u);const n=new Uint8Array(buf.length+u.length);n.set(buf);n.set(u,buf.length);buf=n;pump()},close(){closed=true;pump()},
    hush(){dead=true;over=true;try{const t=ctx.currentTime;g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.025);for(const s of sources)s.stop(t+.03)}catch(e){}},
    loud(){if(!an)return null;an.getFloatTimeDomainData(wave);let r=0,z=0;for(let i=0;i<wave.length;i++){r+=wave[i]*wave[i];if(i&&(wave[i]>0)!==(wave[i-1]>0))z++}return[Math.sqrt(r/wave.length),z/wave.length*ctx.sampleRate/2]},get at(){return t0},get over(){return over},ended(fn){doneFn=fn;if(over)fn()}};
  function finish(){if(over)return;over=true;doneFn?.()}
  let decoded=0,pending=0;
  async function pump(){
    if(busy||dead||over)return;
    const cut=mp3End(buf)||(closed?buf.length:0);
    if(cut<=decoded){
      if(closed&&!pending)finish();
      return;
    }
    if(!closed&&cut-decoded<need&&(!played||pending))return;
    busy=true;
    let audio;
    try{audio=await ctx.decodeAudioData(buf.slice(0,cut).buffer)}
    catch{
      busy=false;
      if(buf.length>cut&&mp3End(buf)>cut)return pump();
      if(closed){api.failed=true;finish()}
      else need=cut-decoded+480;
      return;
    }
    busy=false;
    if(dead)return;
    decoded=cut;
    need=1536;
    {
      const length=audio.getChannelData(0).length;
      if(length>played){
        const src=ctx.createBufferSource();
        src.buffer=audio;src.connect(g);
        if(!t0){t0=ctx.currentTime+.018;if(typeof st!=='undefined')st.textContent=''}
        const offset=played/audio.sampleRate,want=t0+offset;
        const at=Math.max(want,ctx.currentTime+.004);
        t0+=at-want;
        src.start(at,offset);sources.add(src);pending++;played=length;
        if(onVoice)detect(audio);
        src.onended=()=>{sources.delete(src);pending--;if(closed&&!pending&&!busy&&decoded>=mp3End(buf))finish()};
      }
    }
    if(closed||buf.length>cut)pump();
  }
  return api}
// A player whose first word is shown as soon as it sounds.
function voicePlayer(text,mine){
  // Only the leading sentence can own the speakers while bytes arrive.
  // Only known tone directions may precede a preview. Laughs, breaths
  // and unfamiliar performance tags must wait for actual word timings.
  const first=text.match(/^(?:\[(?:warm|furious|happy|sad|angry|calm|teasing|smug|neutral)\]\s*)*([\p{L}][^\s\[]*)/iu)?.[1];
  const player=liveVoice(ac,first?()=>{
    if(turn!==mine||live!==player)return;
    player.preview=true;const cap=$('#cap');
    cap.replaceChildren?.();
    captionWord(cap,first);
  }:null);
  return live=player}
// A later sentence begins when the one before it ends. Its voice is there and its exact face is not: she speaks, her mouth on the sound, and the face takes over when it comes.
// Not when something comes before the words (a kiss); a laugh gives its face a little longer.
async function following(job,sound,acts,count,text,mine,now=false){
  const pause=ms=>new Promise(ok=>setTimeout(ok,ms)),there=job.then(()=>true,()=>true);
  const raw=await Promise.race([there,sound]);
  if(raw===true||turn!==mine||face.wait(acts,count)>0)return job;
  if(await Promise.race([there,pause(/laugh|chuckl|giggl|cackl/i.test(text)&&!now?700:80)])||turn!==mine)return job;
  wake();$('#cap').replaceChildren?.();const player=voicePlayer(text,mine);for(const u of raw)player.push(u);player.close();
  try{const r=await job;return r&&Object.assign(r,{live:player,raw:player.raw,queued:false})}catch(e){player.hush();throw e}}
async function readVoice(r,mine,queued=false,text='',heard){
  wake();
  const player=queued?null:voicePlayer(text,mine),raw=[];const rd=r.body.getReader(),dc=new TextDecoder();let carry='',face=null,err='';
  const take=line=>{if(!line)return;let j;try{j=JSON.parse(line)}catch(e){return}if(j.b&&turn===mine){const u=f4u(j.b);if(player)player.push(u);else raw.push(u)}if(j.audioDone){player?.close();if(queued&&raw.length)heard?.(raw)}if(j.face)face=j.face;if(j.error)err=j.error};
  try{for(;;){if(turn!==mine){player?.hush();throw Object.assign(Error('cut'),{cut:1})}const {done,value}=await rd.read();if(done)break;carry+=dc.decode(value,{stream:true});let i;while((i=carry.indexOf('\n'))>=0){take(carry.slice(0,i));carry=carry.slice(i+1)}}}
  catch(e){if(!e.cut)player?.hush();throw e.cut?e:Error(err||e.message||'Rosa lost her voice for a moment. Ask again.')}
  if(carry)take(carry);player?.close();if(turn!==mine){player?.hush();throw Object.assign(Error('cut'),{cut:1})}if(err||!face){player?.hush();throw Error(err||'Rosa lost her voice for a moment. Ask again.')}if(face.audio)delete face.audio;if(queued)return {queued:true,T:track(face),j:face,b:await ac.decodeAudioData(cat(raw).buffer)};
  return{live:player,raw:player.raw,T:track(face),j:face,quiet:false}}
async function readSay(text,queued,heard,later=queued){const mine=turn,ctl=new AbortController();flights.push(ctl);const late=setTimeout(()=>{ctl.late=1;ctl.abort()},SLOW+10000);try{const r=await fetch(api('say'),{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',...pass},body:JSON.stringify({text,who,later:later||undefined,talk:typeof talk==='undefined'?undefined:talk})});if(!r.ok){const j=await r.json().catch(()=>({}));throw Error(j.detail||'Something went wrong. Ask again.')}const ct=r.headers?.get?.('content-type')||'';return ct.includes('ndjson')?await readVoice(r,mine,queued,text,heard):await r.json()}catch(e){throw ctl.late&&turn===mine?Error('Her voice did not come. Ask again.'):e}finally{clearTimeout(late);const i=flights.indexOf(ctl);if(i>=0)flights.splice(i,1)}}
// ---- asking
const SLOW=15000;   // ms without an answer: asked once more, then she says that the line is slow. "Rosa is thinking" never stays standing
const hist=[],FEEL=new Set();let busy=false,turn=0,live=null;const flights=[];const post=async(u,b)=>{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json',...pass},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.detail||'Something went wrong. Ask again.');return j};
function cut(){turn++;st.textContent='';for(const c of flights)try{c.abort()}catch(e){}flights.length=0;try{if(live!==say?.src)live?.hush()}catch(e){}live=null;try{say?.src?.hush()}catch(e){}say=null;try{face?.stop()}catch(e){}hold=null;const cap=$('#cap');cap.replaceChildren();cap.classList.add('gone');if(rosa)go('idle')}
function line(who,text){const p=document.createElement('p');p.className=who+(typeof adult!=='undefined'&&adult?' grown':'');for(const x of text.split(/(\[[^\]]+\])/)){if(!x)continue;if(x[0]==='['&&who==='her'){const i=document.createElement('i');i.textContent=x.slice(1,-1)+' ';p.append(i)}else p.append(x)}$('#log').append(p);p.scrollIntoView({block:'end'});return p}
// her answer in what was said, a sentence at a time as she starts on it. next(n): the part with n words of hers, tags and all; its words, to light up. rest(): what she could not say
function smallScreenHidden(){return typeof small!=='undefined'&&small.matches&&!document.body.classList.contains('open')}
function telling(raw){let p=null,at=0;const put=(t,on)=>{p??=line('her','');const tag=t[0]==='[',e=document.createElement(tag?'i':'span');e.textContent=(tag?t.slice(1,-1):t)+' ';if(on)e.className='on';p.append(e);return e};
  const next=(n,on)=>{const T=raw().match(/\[[^\]]*\]|[^\s\[]+/g)||[],out=[];let k=0;for(;at<T.length;at++){const t=T[at],tag=t[0]==='[',word=!tag&&/\w/.test(t);if(k>=n&&(word||tag)&&(n||word))break;const e=put(t,on);if(word){k++;out.push(e)}if(!n&&/tongue/i.test(t)){at++;break}}if(!smallScreenHidden())p?.scrollIntoView({block:'end'});return out};
  return{next,rest:()=>next(1e9,true),get p(){return p}}}
// ---- the answer is begun in the pause after his last word, before it is certain that he has finished (own app only). He goes on: it is thrown away
const openers=typeof Openers==='undefined'?undefined:new Openers();
let early=null;const sameWords=t=>(t.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).join(' ');
const dropEarly=()=>{early?.ctl.abort();early=null};
function askEarly(q){const op=who==='rosa'?openers?.pick(q):null;if(OUT||who!=='rosa'||!sameWords(q)||eyes?.s||eyes?.still||early?.q===sameWords(q))return;dropEarly();const ctl=new AbortController();early={q:sameWords(q),ctl,op,at:performance.now(),r:fetch(api('ask'),{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',...pass},body:JSON.stringify({question:q,who,talk,history:hist.slice(-12),early:true,opener:op?.id})}).catch(()=>null)}}
async function takeEarly(q,picture,controller){const e=early;early=null;if(!e)return null;if(picture||e.q!==sameWords(q)||performance.now()-e.at>8000){e.ctl.abort();return null}
  const gone=()=>e.ctl.abort();controller.signal.addEventListener('abort',gone);const r=await e.r;if(!r||r.status!==200){controller.signal.removeEventListener('abort',gone);return null}
  fetch(api('ask'),{method:'POST',headers:{'Content-Type':'application/json',...pass},body:JSON.stringify({question:q,who,talk,confirm:true})}).catch(()=>{});return r}
async function ask(q,exact,spoken){if(!q.trim())return;const op=exact||who!=='rosa'||typeof openers==='undefined'?null:early&&early.q===sameWords(q)?early.op:openers.pick(q);if(typeof bodyView!=='undefined')bodyView?.show(false);cut();const gen=turn;if(typeof turns!=='undefined')meets=!turns++;wake();if(typeof initialized!=='undefined'&&!face){if(!await initialized||gen!==turn)return}const z=performance.now(),D={},sec=()=>(performance.now()-z)/1000;let tell=null;const {picture,look}=!exact&&eyes?.glance(q)||{};try{const mine=line('me',q);if(picture){const i=new Image();i.src=picture;i.alt='What she saw';mine.append(i)}if(!op){if(rosa)go('think');st.textContent=CAST[who].think}
    const jobs=[],sounds=[];let text=exact?q:'',ended=exact,wakeUp=()=>{},fail=null;tell=telling(()=>op?op.text+' '+text:text);
    const tie=r=>{r.log=[];r.heard=0;r.pull=n=>{if(!r.words){if(r.tag)return;r.tag=1;tell.next(0);return}const m=n>1e8?r.words:n;if(!(m>r.heard))return;const add=tell.next(m-r.heard);if(!add.length)return;for(const e of add){const s=spark(e.textContent);if(s)e.classList.add(s)}r.log.push(...add);r.heard+=add.length}};
    // a short reaction of hers, ready with its face, is heard while the answer is written; the answer goes on from it (openers.js). A typed question gets a quarter of a second, as from a person
    const led=op&&(async()=>{openers.said(op);if(!spoken)await new Promise(ok=>setTimeout(ok,250));if(turn!==gen)return;const k=face.take(face.hide(op.text,FEEL)),r={...openers.at[op.id],acts:k.acts,words:k.words,queued:true};if(typeof smile!=='undefined')smile?.line(k.text,typeof meets!=='undefined'&&meets);tie(r);r.started=delay=>D['First word (audio clock)']=Math.max(0,sec()+delay);const t0=performance.now();r.t0=t0;await speak(r,()=>true);return turn===gen?r:null})();led?.catch?.(()=>{});
    // her reaction is over and the answer is not there yet: after a third of a second she looks away to think, alive, and if it takes longer she says one small word. A line that hangs: two seconds of thinking, then she says that she needs a moment; five small words in all at most
    const lull=async()=>{const late=()=>turn===gen&&!fail&&!(ended&&!jobs.length)&&!sounds[0]?.got;let z=performance.now(),said=0;while(late()){const t=performance.now()-z;if(t>350&&mode==='hold'){say=null;hold=null;const cap=$('#cap');cap.replaceChildren();cap.classList.add('gone');go('think')}
      const x=said<5&&t>(said?2000:500)&&openers.bridge(said?'wait':'bridge');if(x){said++;openers.said(x);const k=face.take(face.hide(x.text,FEEL));await speak({...openers.at[x.id],acts:k.acts,words:k.words,queued:true,log:[],pull(){}},()=>true);z=performance.now()}else await new Promise(ok=>setTimeout(ok,40))}};
    const hand=()=>{if(gen!==turn)return;const shown=face?face.hide(text,FEEL):text;const all=parts(shown);while(jobs.length<all.length-(ended?0:1)){const k=face?face.take(all[jobs.length]):{text:all[jobs.length],acts:[],words:(all[jobs.length].match(/\w+/g)||[]).length};if(!op&&!jobs.length&&typeof smile!=='undefined')smile?.line(k.text,typeof meets!=='undefined'&&meets);let heard;const o={got:0,...k};const there=()=>{o.got||=performance.now()};o.heard=new Promise(ok=>heard=x=>{there();ok(x)});sounds.push(o);const x=readSay(k.text,jobs.length>0||!!op,heard,jobs.length>0).then(j=>!j?null:who==='asha'?voiceReady(j):(j.live||j.queued)?Object.assign(j,{acts:k.acts,words:k.words}):ready(j).then(o=>({...o,acts:k.acts,words:k.words})));x.then(there,()=>o.got||=1);jobs.push(x);if(jobs.length===1)D['Writing her first sentence']=sec()}wakeUp()};
    if(exact){if(OUT)count((await post(api('exact'),{text:q,talk})).left);hand()}else(async()=>{let controller;const begin=()=>{controller=new AbortController();flights.push(controller);return setTimeout(()=>controller.abort('late'),SLOW)};const send=async()=>{for(let again=0;;again=1){const clock=begin();try{const begun=again?null:await takeEarly(q,picture,controller);if(begun)return begun;return await fetch(api('ask'),{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json',...pass},body:JSON.stringify({question:q,picture,look,who,opener:op?.id,talk:typeof talk==='undefined'?undefined:talk,history:hist.slice(-12)})})}catch(e){if(turn!==gen||again||!controller.signal.aborted&&!(e instanceof TypeError))throw turn===gen?Error('The line to her is slow. Ask again.'):e}finally{clearTimeout(clock)}}};try{const r=await send();if(!r.ok)throw Error((await r.json().catch(()=>({}))).detail||'Something went wrong. Ask again.');count(r.headers.get('X-Left'));if(typeof inMode!=='undefined'&&turn===gen)inMode(r.headers.get('X-Mode')==='adult');const rd=r.body.getReader(),dc=new TextDecoder();for(;;){if(turn!==gen){ended=true;wakeUp();return}const {done,value}=await rd.read();if(done)break;text+=dc.decode(value,{stream:true});hand()}
      if(turn!==gen)return;if(!/\w/.test(text))throw Error(CAST[who].miss);hist.push({role:'user',content:q},{role:'assistant',content:op?op.text+' '+text:text});if(typeof askMode!=='undefined')askMode();if(typeof known!=='undefined')setTimeout(known,2500)}catch(e){fail=e}finally{const i=flights.indexOf(controller);if(i>=0)flights.splice(i,1);wakeUp()}ended=true;if(!fail)hand();wakeUp()})();
    const bare=face?face.take(face.hide(text,FEEL)):{words:1,acts:[]};if(face&&ended&&!bare.words&&!/tongue/i.test(text)&&bare.acts.length&&!bare.acts.some(a=>a.loud)){tell.rest();face.play(bare.acts,0,null,0);st.textContent='';go('idle');return}
    const all=[];let len=0;if(led){const r=await led;if(turn!==gen||!r)return;all.push(r);len+=r.T.dur;await lull();if(turn===gen)openers.waited(((sounds[0]?.got>1?sounds[0].got:performance.now())-r.t0)/1000)}for(let k=0;;k++){if(turn!==gen)return;while(turn===gen&&jobs.length<=k&&!ended)await new Promise(r=>wakeUp=r);if(turn!==gen)return;if(fail)throw fail;if(jobs.length<=k)break;const o=sounds[k],r=await((k||op)&&who!=='asha'&&face?following(jobs[k],o.heard,o.acts,o.words,o.text,gen,!k):jobs[k]);if(turn!==gen||!r)return;if(r.voice){st.textContent='';len+=r.dur;if(!k)D['From question to first word']=sec();await playVoice(r);if(turn!==gen)return;all.push(r);continue}tie(r);const j=r.j;all.push(r);len+=j.dur||r.T?.dur||0;st.textContent='';if(!k){D['Her voice']=j.took?.voice;D['Acting and lips']=j.took?.acting;D['Face']=j.took?.face;if(!op)r.started=delay=>D['First word (audio clock)']=Math.max(0,sec()+delay)}await speak(r,()=>!ended||jobs.length>k+1);if(turn!==gen)return}if(turn!==gen)return;if(hold)hold.more=null;D['Length of the answer']=len;
    const b=document.createElement('button');b.textContent='Again';b.onclick=async()=>{cut();const replayTurn=turn;for(let k=0;k<all.length&&turn===replayTurn;k++){all[k].replay=true;if(all[k].voice)await playVoice(all[k]);else await speak(all[k],()=>k<all.length-1)}if(hold)hold.more=null};(tell.p||$('#log').lastElementChild)?.append(b);$('#last').replaceChildren(...Object.entries(D).filter(([,v])=>Number.isFinite(v)).flatMap(([k,v])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=k;d.textContent=(+v).toFixed(1)+' s';return[t,d]}))}
  catch(e){if(exact&&typeof askMode!=='undefined')askMode();if(turn!==gen||e.cut)return;cut();st.textContent=e.message;if(rosa)go('idle')}}
// typed words get the same start as spoken ones: a short rest after what may be the end, and the answer is begun; at most twice for one question
let resting=0,begun=0,restOf=null;$('#q').addEventListener?.('input',e=>{const q=e.target.value;clearTimeout(resting);if(early&&early.q!==sameWords(q))dropEarly();if(!q.trim()){begun=0;return}resting=setTimeout(()=>{if($('#ex').checked||begun>1||early||sameWords(q).split(' ').length<2||!restOf||restOf(q)>1000)return;begun++;askEarly(q)},400)});
$('#ask').onsubmit=e=>{clearTimeout(resting);begun=0;e.preventDefault();const q=$('#q').value;$('#q').value='';$('#q').focus({preventScroll:true});ask(q,$('#ex').checked)};// her model and the line to her are woken while he is still typing or speaking, so the question itself meets no cold start
let warmed=0;const warmUp=()=>{if(capture||performance.now()-warmed<90000)return;warmed=performance.now();const o=b=>({method:'POST',headers:{'Content-Type':'application/json',...pass},body:JSON.stringify(b)});fetch(api('warm'),o({talk})).catch(()=>{});if(OUT)for(const n of['ask','say'])fetch(api(n),o({})).catch(()=>{})};
// and kept awake while he has her open: every four minutes, for half an hour after his last word
if(!capture)setInterval(()=>{if(!document.hidden&&rosa&&!flights.length&&turn===warmTurn.n?++warmTurn.k<8:(warmTurn={n:turn,k:0},!document.hidden))warmUp()},240000);let warmTurn={n:0,k:0};
$('#q').addEventListener('input',warmUp);$('#q').onfocus=()=>{warmUp();if(mode==='idle'&&rosa)go('listen')};$('#q').onblur=()=>{if(mode==='listen')go('idle')};
const btn=(q,t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;$(q).append(b)};
const CAST={
  rosa:{title:'Rosa',ask:'Ask Rosa anything',think:'Rosa is thinking',miss:'Rosa did not find an answer. Ask again.',
    ideas:['Who are you?','Tell me a joke about your cooking','Stick your tongue out','Touch your nose with your tongue','Puff your cheeks','Wink at me','I had a bad day','You\'re a lousy shot','What should I cook tonight?'],
    grown:['You look good today','Blow me a kiss','Tell me a dirty joke']},
  asha:{title:'Asha',ask:'Ask Asha anything',think:'Asha is thinking',miss:'Asha did not find an answer. Ask again.',
    ideas:['Who are you?','You look good today','Tell me a joke about a bad shot','Stick your tongue out','Wink at me','Blow me a kiss','I had a bad day','You\'re a lousy shot','What is the capital of Karnataka?','How do you wear your hair?']}};
// ---- Warm for everyone, Adult 18+ after a press on the card. The server decides and keeps it for this talk (modes.py); here it is only shown
let who='rosa',adult=false;
const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
let talk=fresh();
function inMode(on){if(on===adult)return;adult=on;document.body.classList.toggle('adult',on);$('#mode b').textContent=on?'Adult 18+':'Warm';$('#mode button').hidden=!on;$('#grown').hidden=true;
  if(on)return pick(who,true);
  // back to Warm: what was said in adult mode leaves the page too
  const last=[...document.querySelectorAll('#log .me')].pop();document.querySelectorAll('#log .grown').forEach(p=>{if(p===last)p.classList.remove('grown');else p.remove()});$('#cap').replaceChildren();if(face){for(const f of face.D.faces)if(f.adult)delete face.on[f.name];$('#faces').replaceChildren();face.pane($('#faces'))}pick(who,true)}
async function askMode(change){const t=talk;try{const r=await fetch(api('mode'),{method:'POST',headers:{'Content-Type':'application/json',...pass},body:JSON.stringify({talk:t,...change})});if(!r.ok||t!==talk)return;const j=await r.json();inMode(j.adult);$('#grown').hidden=!j.card;return j}catch(e){}}
$('#grown [value=yes]').onclick=async()=>{const j=await askMode({adult:true});if(j?.adult){st.textContent='Adult 18+ is on. Say “stop” or “family mode” to go back.';setTimeout(()=>{if(st.textContent.startsWith('Adult 18+'))st.textContent=''},6000);fetch(api('warm'),{method:'POST',headers:{'Content-Type':'application/json',...pass},body:JSON.stringify({talk})}).catch(()=>{})}};
$('#grown [value=no]').onclick=()=>askMode({adult:false});$('#mode button').onclick=()=>{cut();if(rosa)go('idle');askMode({adult:false})};
function pick(n,keep){who=CAST[n]?n:'rosa';try{localStorage.setItem('talk-who',who)}catch(e){}
  const c=CAST[who];document.body.classList.toggle('asha',who==='asha');for(const id of ['#asha-note','#asha-still']){const el=$(id);if(el)el.hidden=who!=='asha'}
  $('nav h1').textContent=c.title;$('#q').placeholder=c.ask;cv.setAttribute('aria-label',c.title);document.title='Talk to '+c.title;
  $('#ideas').replaceChildren();for(const t of [...c.ideas,...(adult&&c.grown||[])])btn('#ideas',t,()=>ask(t,false));
  document.querySelectorAll('#cast button').forEach(b=>b.classList.toggle('on',b.dataset.who===who));
  if(!keep){turns=0;bodyView?.show(who==='rosa');cut();hist.length=0;talk=fresh();inMode(false);$('#grown').hidden=true;$('#log').replaceChildren();$('#cap').replaceChildren();say?.src?.hush();say=null;if(rosa)go('idle')}
  window.siosFrameBridge?.context({kind:'app.view',page:c.title,item:'talk'})}
document.querySelectorAll('#cast button').forEach(b=>b.onclick=()=>pick(b.dataset.who,false));
try{who=localStorage.getItem('talk-who')||'rosa'}catch(e){}
pick(P.has("body")&&!OUT?"rosa":who,true);
if(!OUT&&!capture&&!P.has('view')&&!P.has('a')&&!P.has('trace')){
  import('./body.js').then(({bodyStage})=>{
    bodyView=bodyStage(cv.parentElement,()=>{});
    bodyView.show(who==='rosa'&&turn===0)
  }).catch(console.error)
}
// ---- what she keeps about this person: seen here, and taken away here one by one or all at once
async function known(change){const box=$('#known');if(!box||capture)return;try{const r=await fetch(api(change?'forget':'memories'),change?{method:'POST',headers:{'Content-Type':'application/json',...pass},body:JSON.stringify(change)}:{headers:pass});if(!r.ok)return;const all=await r.json();
  box.hidden=who!=='rosa'||!all.length;box.querySelector('ul').replaceChildren(...all.map(x=>{const li=document.createElement('li'),t=document.createElement('span'),b=document.createElement('button');t.textContent=x.fact.replace(/^Their\b/,'Your').replace(/^They\b/,'You').replace(/\btheir\b/g,'your');b.type='button';b.textContent='Forget';b.setAttribute('aria-label','Forget: '+x.fact);b.onclick=()=>known({slot:x.slot});li.append(t,b);return li}))}catch(e){}}
if($('#known'))$('#known>button').onclick=()=>known({all:true});known();
// ---- her ears and eyes (senses.js)
let ears=null,eyes=null;const senses=import('./senses.js').then(({Ears,Eyes,pause})=>{restOf=pause;eyes=new Eyes($('#cam'),$('#see'),{say:t=>st.textContent=t,stand:P.get('see')});
  ears=new Ears($('#mic'),{free:()=>!!rosa,audio:()=>{wake();return ac},say:t=>st.textContent=t,start:()=>{warmUp();cut();go('listen')},idle:()=>go('idle'),show:t=>{$('#q').value=t;$('#q').scrollLeft=1e6},ask:q=>ask(q,false,true),early:OUT?null:askEarly,drop:dropEarly,
    hear:async b=>{const r=await fetch(api('hear'),{method:'POST',headers:{'Content-Type':b.type,...pass},body:b}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.detail||'She could not hear that. Try again.');return(j.text||'').trim()}})}).catch(e=>console.warn('no microphone or camera',e));
// ---- a phone: what was said opens from the button at the top right; the page keeps the height the keyboard leaves
const small=matchMedia('(max-width:820px),(max-height:500px)'),open=on=>{document.body.classList.toggle('open',on);$('#menu').setAttribute('aria-expanded',on)};$('#menu').onclick=()=>{open(!document.body.classList.contains('open'));$('#log').lastElementChild?.scrollIntoView({block:'end'})};addEventListener('keydown',e=>e.key==='Escape'&&open(false));
// a tap on her never stops her: it may only be there to wake a dim screen (owner, 1 Jan 2027). A new line or the microphone does
cv.addEventListener('pointerdown',()=>open(false));
const place=()=>{(small.matches?$('#right'):$('main')).append($('#exact'));open(false)};small.addEventListener('change',place);place();
const vv=window.visualViewport,fit=()=>{if(vv.scale>1.01)return;document.documentElement.style.setProperty('--tall',vv.height+'px');if(small.matches)scrollTo(0,0)};if(vv){vv.addEventListener('resize',fit);fit()}
// ---- panes
for(const g of document.querySelectorAll('.grip'))g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);const k=g.dataset.for,l=k==='left';g.onpointermove=m=>document.documentElement.style.setProperty('--'+k,Math.max(150,Math.min(520,l?m.clientX:innerWidth-m.clientX))+'px');g.onpointerup=()=>{g.onpointermove=null}};
// ---- drawing; fewer strands when the computer cannot keep up
const Q={Full:1,Medium:.5,Light:.22};let q=P.get('hair')||'Full',slow=0,seen=0;function strands(n){q=n;rosa.strands(Q[n]);mark('#load',n)}
// a spoken answer drawn frame by frame into pictures, for checking and for films (window.dbg.film)
async function recordFrames(url,size=720,every=1,from=0,to=1e9){const T=track(await(await fetch(url)).json());dbg.hold=1;const o=document.createElement('canvas'),x=o.getContext('2d');o.width=o.height=size;const out=[];for(let i=0;i<Math.min(T.n+6,to);i++){read(T,Math.min(i/30,(T.n-1)/30),A1,B1);rosa.put(A1,B1);rosa.swing(1/30);if(i<from||i%every)continue;ctl.update();lamps.quaternion.copy(cam.quaternion);R.render(sc,cam);const w=cv.width,h=cv.height,k=Math.min(w,h);x.drawImage(cv,(w-k)/2,(h-k)/2,k,k,0,0,size,size);out.push(o.toDataURL('image/jpeg',.93).slice(23))}dbg.hold=0;return out}
// every face on one picture, for checking: ?shot=1&sheet=0:8&v=Face&c=4 (faces from:to, view, columns); sheet=Smile+Wink,... draws those mixes; Name@.5 a moving face at that second; plain=1 without names, n= picture size
async function sheet(q){view(P.get('v')||'Face');dbg.hold=1;for(let i=0;i<150&&document.body.dataset.ready!=='2';i++)await new Promise(r=>setTimeout(r,200));rosa.U.uvShow.value=+P.get('uv')||0;rosa.noFolds=P.get('folds')==='0';   // &uv=1, 2: where on her skin picture each point lies (for making fold pictures)
  const N=face.D.faces.map(f=>f.name),L=/^\d+:\d+$/.test(q)?N.slice(...q.split(':').map(Number)):q.split(','),n=+P.get('n')||300,c=Math.min(+P.get('c')||4,L.length),o=document.createElement('canvas'),x=o.getContext('2d');o.width=c*n;o.height=Math.ceil(L.length/c)*n;o.style.cssText='position:fixed;inset:0;z-index:9;width:100vw;background:#111';document.body.append(o);const T=P.has('line')?track(await(await fetch(P.get('line'))).json()):still.idle;L.forEach((m,i)=>{   // &line=<a kept line>: then each cell is a moment of it, seconds~name
  const tk=P.has('line')?+m.split('~')[0]:-1;if(tk>=0)m=m.split('~')[1]||m;face.on={};face.fine={};face.at_=undefined;for(const k of m.split('+')){const [b,v]=k.split(':'),[a,w]=b.split('@');if(w)face.at_=+w;if(N.includes(a))face.on[a]=1;else face.fine[a]=+(v||1)}read(T,Math.max(0,tk),A1,B1);act(face.put(A1,0,tk>=0,true));ctl.update();lamps.quaternion.copy(cam.quaternion);R.render(sc,cam);const w=cv.width,h=cv.height,k=Math.min(w,h);x.drawImage(cv,(w-k)/2,(h-k)/2,k,k,i%c*n,Math.floor(i/c)*n,n,n);if(P.has('plain'))return;x.fillStyle='#fff';x.font='16px sans-serif';x.fillText(P.has('mm')?JSON.stringify(rosa.mm,(k,v)=>typeof v==='number'?+v.toFixed(1):v):m,i%c*n+8,Math.floor(i/c)*n+20)});document.title='sheet ready'}
// her hair while the head moves, drawn as a strip of moments: ?shot=1&strip=turn (or nod) &from=0&every=5&n=300&c=6; &curls=old is the way they moved before
async function strip(kind){dbg.hold=1;for(let i=0;i<150&&document.body.dataset.ready!=='2';i++)await new Promise(r=>setTimeout(r,200));rosa.HU.curlsOld.value=P.get('curls')==='old'?1:0;const n=+P.get('n')||300,c=+P.get('c')||6,every=+P.get('every')||5,from=+P.get('from')||0,o=document.createElement('canvas'),x=o.getContext('2d');o.width=c*n;o.height=3*n;o.style.cssText='position:fixed;inset:0;z-index:9;width:100vw;background:#111';document.body.append(o);
  const path=t=>kind==='nod'?[14*Math.sin(Math.min(t,1.5)*Math.PI*2/.75)*(t<1.5?1:0),0]:[0,t<.4?0:t<.75?28*ease((t-.4)/.35):t<1.25?28:t<1.6?28-56*ease((t-1.25)/.35):-28];let k=0;
  for(let f=0;k<c*3&&f<600;f++){const t=f/60;read(still.idle,0,A1,B1);const [p,y]=path(t);B1[0]+=p*.7;B1[3]+=p*.3;B1[1]+=y*.7;B1[4]+=y*.3;rosa.put(face.put(A1,0,false,true),B1);rosa.swing(1/60);if(f<from||(f-from)%every)continue;ctl.update();lamps.quaternion.copy(cam.quaternion);R.render(sc,cam);const w=cv.width,h=cv.height,m=Math.min(w,h);x.drawImage(cv,(w-m)/2,(h-m)/2,m,m,k%c*n,Math.floor(k/c)*n,n,n);x.fillStyle='#fff';x.font='15px sans-serif';x.fillText(t.toFixed(2)+' s',k%c*n+8,Math.floor(k/c)*n+20);k++}document.title='strip ready'}
let last=0,fps=0,drawn;function frame(ms){requestAnimationFrame(frame);if(window.dbg?.hold||document.hidden)return;
  // While the body is shown her face is drawn behind it once, and once more when all her pictures are in: else the graphics card
  // met her face at the first question and the page stood still for 1.3 s. Software draws one frame only.
  const stage=document.body.dataset.ready;
  if(bodyView?.active&&(software?seen:drawn===stage)){if(mode==='talk'||mode==='hold')pose(ms/1000);return}
  drawn=stage;
  // Keep input and audio responsive while the previous draw is still running.
  if(fence){
    const status=gl.clientWaitSync(fence,0,0);
    if(status===gl.TIMEOUT_EXPIRED)return;
    gl.deleteSync(fence);fence=null;
    if(screen2d){
      if(cv.width!==surface.width||cv.height!==surface.height){cv.width=surface.width;cv.height=surface.height}
      screen2d.drawImage(surface,0,0);
    }
  }
  if(software&&seen===1&&mode==='think'&&(!live?.at||ac.currentTime-live.at<.18))return;
  const T=ms/1000,dt=Math.min(.2,T-last);last=T;pose(T);P.has('shot')||rosa.swing(dt);ctl.update();lamps.position.set(0,0,560);lamps.quaternion.copy(cam.quaternion);R.render(sc,cam);
  if(software){
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
  }else if(!capture){
    if(!software&&renderScale>.65&&seen>10){
      slowFrames=dt>.036?slowFrames+1:Math.max(0,slowFrames-1);
      if(slowFrames>=12){renderScale=Math.max(.65,renderScale*.84);slowFrames=0;setCam()}
    }
  }
  fps=fps*.95+.05/Math.max(dt,.001);seen++;if(seen>90&&fps<24&&!document.hidden&&!P.has('hair')&&!P.has('shot')){if(++slow>45){slow=-60;if(q==='Full')strands('Medium');else if(q==='Medium')strands('Light')}}else if(slow>0)slow--}
(async()=>{try{const mb=n=>(n/1e6).toFixed(1),z=performance.now();let seen=0;const on=(w,m)=>{if(w==='done'){$('#kept').textContent=`Seen after ${(seen/1000).toFixed(1)} s, all after ${((performance.now()-z)/1000).toFixed(1)} s, `+(m.kept?'nothing downloaded':mb(m.bytes)+' MB downloaded');document.body.dataset.ready='2';if(!OUT){fetch('api/loaded',{method:'POST',headers:{'Content-Type':'application/json',...pass},body:JSON.stringify({seen:Math.round(seen),all:Math.round(performance.now()-z),bytes:m.bytes,kept:m.kept})}).catch(()=>{});fetch('api/warm',{method:'POST',headers:{'Content-Type':'application/json',...pass},body:'{}'}).catch(()=>{})}}else if(w==='error')$('#kept').textContent=m.text};
    const acting=fetch(api('acting'),{headers:pass}).then(r=>r.json()).catch(()=>[]);
    rosa=await loadRosa('static/rosa/',(g,a,k)=>st.textContent=k?'Rosa is coming':`Loading Rosa, ${mb(g)} of ${mb(a)} MB`,on);for(const k in rosa.J.still)still[k]={...rosa.J.still[k],q:rosa.core['q_'+k],w:rosa.core['w_'+k],b:rosa.core['b_'+k]};sc.add(rosa.root);face=await loadFaces(rosa.J,'static/');if(!capture){const room=new OfflineAudioContext(1,1,44100);openers.load(OUT?api('openers/'):'static/openers/',async j=>({T:track(j.face),j:j.face,b:await room.decodeAudioData(f4u(j.b).buffer)}),pass).then(()=>document.body.dataset.openers=Object.keys(openers.at).length).catch(()=>{});}rosa.own=face.own={};(await acting).forEach(x=>FEEL.add(x));face.pane($('#faces'));for(const m of (P.get('mix')||'').split(',').filter(Boolean)){const [n,v]=m.split(':');if(face.D.faces.some(f=>f.name===n))face.on[n]=1;else face.fine[n]=+v||1}film={z:.76,up:.035};ctl=new OrbitControls(cam,cv);ctl.enablePan=false;ctl.enableZoom=false;ctl.minPolarAngle=1.1;ctl.maxPolarAngle=1.9;ctl.addEventListener('change',()=>mark('#views',''));cv.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.6,Math.min(5,zoom*Math.exp(-e.deltaY*.001)));setCam()},{passive:false});light();for(const n in VIEWS)btn('#views',n,()=>view(n));for(const n in Q)btn('#load',n,()=>strands(n));strands(q);if(P.has('a'))VIEWS.Shot={a:+P.get('a'),z:+P.get('z')||1,up:+P.get('up')||0};const restoreBody=bodyView?.active;view(P.has('a')?'Shot':P.get('view')||'Film');if(restoreBody)bodyView.show(true);new ResizeObserver(setCam).observe(cv.parentElement);
    if(P.has('play')){const j=await(await fetch(P.get('play'))).json();say={T:track(j),clock:()=>+P.get('at')||0};mode='talk'}
    initializedDone(true);st.textContent='';requestAnimationFrame(frame);window.rosa=rosa;window.face=face;window.dbg={openers,get talk(){return talk},askMode,askEarly,R,sc,cam,lamps,fps:()=>fps,ask,speak,go,still,view,film:recordFrames};document.body.dataset.ready??='1';seen=performance.now()-z;if(P.has('sheet'))sheet(P.get('sheet'));if(P.has('strip'))strip(P.get('strip'))}catch(e){initializedDone(false);console.error(e);st.textContent=e.message}})();
