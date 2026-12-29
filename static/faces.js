// Her face as separate parts that mix: named faces, single moves (left and right apart) and feelings, laid over whatever she is doing.
// faces.json holds the named faces and the tags Rosa may write; main.py reads the same file.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
// a face may also travel: move holds for each control its [second, value] points, laid on top of mix (an eye roll, wriggling brows, a head shake)
const along=(p,t)=>{if(t<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++)if(t<p[i][0]){const [a,x]=p[i-1],[b,y]=p[i];return x+(y-x)*ease((t-a)/(b-a))}return p[p.length-1][1]};
// feelings she says that show on the face by themselves
const SHOWS={crying:'cries','near tears':'tears up',heartbroken:'tears up','voice breaking':'tears up','sobs quietly':'cries',sobs:'cries'};
const DARK=['Sad','Pain','Sick','Lonely','Nervous','Angry','Hate','Disgusted','Irritated','Tired'],SHARED=/^(BrowIn|Squint|CheekUp|Frown|Stretch|ChinUp|UpperLipUp|LowerLipDown)/;
const MARK=0xE000,TAG=/\[([^\]]*)\]/g,BUSY=/^(Fix|JawOpen|RoundLips|KissLips|PressLips|BiteLip|Clench|ChinUp|LowerLip|UpperLip|Puff|CheeksIn|JawSide|JawForward|MouthSide|Stretch)/,LIPS=/^(Smile|Dimple|Frown)/;
export class Faces{
  constructor(J,D){this.J=J;this.D=D;this.K=J.shapes;this.at=Object.fromEntries(J.names.map((n,i)=>[n,i+J.shapes]));this.on={};this.fine={};this.power=1;this.now={};this.acts=[];this.busy=0;this.T=0;this.out=new Float32Array(200);this.head=[0,0,0];this.cry={wet:0,red:0,at:[0,0,0,0],on:[0,0,0,0],due:[0,0,0,0]};
    // "winks the other eye" before "winks", "tongue to the nose" before "tongue"
    const wide=new Set(['Bite lip','Closed smile','Wink','Tongue out','Jaw to the side','One brow up']);this.re=D.faces.map((f,i)=>({i,re:new RegExp(f.words,'i')})).sort((a,b)=>wide.has(D.faces[a.i].name)-wide.has(D.faces[b.i].name))}
  find(piece){const p=piece.trim(),x=this.D.faces.findIndex(f=>f.tag===p.toLowerCase());return x>=0?x:this.re.find(r=>r.re.test(p))?.i??-1}
  // ---- what Rosa writes: "[smug, winks] Hola" -> "[smug] ◆Hola", ◆ one letter that stands for the face
  hide(text,known){return text.replace(TAG,(m,t)=>{const say=[];let marks='',tongue=false;for(const p of t.split(/,| and /)){const k=known?.has(p.trim().toLowerCase())?-1:this.find(p);if(k>=0&&this.D.faces[k].name==='Tongue out'){tongue=true;continue}const sh=k<0&&SHOWS[p.trim().toLowerCase()];if(sh)marks+=String.fromCharCode(MARK+this.D.faces.findIndex(f=>f.tag===sh));if(k<0)say.push(p.trim());else marks+=String.fromCharCode(MARK+k)}return tongue?`[sticks tongue out${marks}]`:(say.some(Boolean)?`[${say.filter(Boolean).join(', ')}] `:'')+marks})}
  // one part of her answer -> the words for her voice, and which face comes at which word
  take(part){const acts=[];let n=0;for(const m of part.matchAll(/\[[^\]]*\]|[\uE000-\uE0FF]|[^\s\[\uE000-\uE0FF]+/g)){const c=m[0].charCodeAt(0);for(const q of m[0][0]==='['?m[0]:'')if(q>='\uE000'&&q<='\uE0FF')acts.push({word:0,face:q.charCodeAt(0)-MARK});if(c>=MARK&&c<MARK+256)acts.push({word:n,face:c-MARK});else if(m[0][0]!=='['&&/\w/.test(m[0]))n++}
    return {text:part.replace(/[\uE000-\uE0FF]/g,'').replace(/\s+/g,' ').trim(),acts,words:n}}
  // seconds her voice waits, so a kiss at the start or the end of a sentence has the mouth to itself
  wait(acts,words,end){let s=0;for(const a of acts||[]){const f=this.D.faces[a.face];if(f.mouth&&(end?words>0&&a.word>=words:a.word===0))s=Math.max(s,f.sec*.8)}return s}
  play(acts,words,T,lead){for(const a of acts||[]){const f=this.D.faces[a.face],w=T?.words||[];let t=!T||a.word===0&&lead?0:a.word>=words&&words?lead+T.dur-.1:lead+(w[Math.min(a.word,w.length-1)]?.[1]||0)-.12;const end=T&&words?lead+T.dur+.35:0;t=Math.max(0,t);this.acts.push({t0:this.T+t,slow:!!(f.hold||f.move),sec:f.hold?Math.max(f.sec,Math.min(end-t,f.sec*3)):f.sec,mix:f.mix,move:f.move})}}
  // what is still on her face lets go softly under the next thing; what had not begun is dropped
  stop(){this.acts=this.acts.filter(x=>x.t0<this.T);for(const x of this.acts)x.cut??=this.T}
  // ---- sums it all up and lays it over a (her own amounts); a itself stays as it was
  put(a,dt,talking,jump){this.T+=dt;let quick=0;const want={},add=(m,k)=>{for(const n in m)want[n]=(want[n]||0)+m[n]*k};for(const f of this.D.faces)if(this.on[f.name]){add(f.mix,this.power);if(f.move){const q=jump?this.at_??f.sec*(f.look||.45):this.T%(f.sec+.8);for(const n in f.move)want[n]=(want[n]||0)+along(f.move[n],q)*this.power;quick=Math.max(quick,1)}}add(this.fine,1);for(const n in this.fine)if(this.D.feel?.[n]&&this.fine[n]>0)add(this.D.feel[n],this.fine[n]*(1-this.busy));   // a feeling on its slider has its own mouth, until she speaks
   
    const u=jump?1:1-Math.exp(-dt*(quick?26:9)),now=this.now;for(const n of new Set([...Object.keys(want),...Object.keys(now)])){now[n]=(now[n]||0)+((want[n]||0)-(now[n]||0))*u;if(Math.abs(now[n])<1e-3&&!want[n])delete now[n]}
    this.busy+=((talking?1:0)-this.busy)*(jump?1:1-Math.exp(-dt*14));const m={...now};let beat=this.T;this.acts=this.acts.filter(x=>this.T<Math.min(x.t0+x.sec+.6,(x.cut??1e9)+.5));
    for(const x of this.acts){const q=this.T-x.t0,r=Math.min(x.slow?.3:.16,x.sec*.35),k=ease(q/r)*(1-ease((q-x.sec+r)/(r*1.6)))*(x.cut===undefined?1:1-ease((this.T-x.cut)/.45));if(k>0&&(x.mix.TongueWag||x.mix.TongueLick))beat=q;if(k>0){for(const n in x.mix)m[n]=(m[n]||0)+x.mix[n]*k;for(const n in x.move||{})m[n]=(m[n]||0)+along(x.move[n],q)*k}}
    const o=this.out,at=this.at,own0=at.TongueTip;o.set(a);this.weep(m,dt,jump);for(let i=0;i<3;i++){const n=['HeadNod','HeadTurn','HeadTilt'][i];this.head[i]=m[n]||0;delete m[n]}let some=false;for(const n in m){some=true;break}for(const n in this.own??={})this.own[n]=0;if(!some)return o;
    // her voice may already bring that feeling: then the face only adds what is still missing, so nothing is played twice
    let felt=0;for(const n of DARK)felt+=Math.max(0,a[at[n]]||0);const spare=1-.6*clamp(felt);if(felt>.02)for(const n in m){if(this.K<=at[n]&&at[n]<own0){if(m[n]>0)m[n]=Math.max(0,Math.min(m[n],1.05-Math.max(0,a[at[n]])))*(DARK.includes(n)?spare:1)}else if(SHARED.test(n))m[n]*=spare}
    // a face made with the mouth takes the place of her resting smile
    let mouth=0;for(const n in m)if(BUSY.test(n)||/^(Tongue|Frown)/.test(n))mouth=Math.max(mouth,Math.min(1,Math.abs(m[n])));const calm=clamp(m.Calm||0);mouth=Math.max(mouth,calm);delete m.Calm;if(calm)for(const s of ['Left','Right'])m['Frown'+s]=(m['Frown'+s]||0)+.42*calm*(1-clamp(2*(m['Smile'+s]||0)))*(1-this.busy);   // her mouth rests a little turned up: a calm one is level
    if(mouth){const r=1-.9*mouth*(1-this.busy);for(let i=this.K;i<own0;i++)o[i]*=r}
    // while she speaks her words own the lips and the jaw
    for(const n in m)if(n.startsWith('Fix'))this.own[n]=m[n];   // how much of each face is on, before her words take the mouth: its folds stay its own
    for(const n in m)if(this.busy>.01){if(BUSY.test(n))m[n]*=1-.8*this.busy;else if(LIPS.test(n))m[n]*=1-.45*this.busy;else if(/^Tongue/.test(n))m[n]*=1-this.busy}
    // the tongue needs the mouth to itself, and her eyes stay on you while it is out
    const own=at.TongueTip,his=clamp(a[own]+a[own+1]+a[own+2]+a[own+3]+a[own+4]),lk=clamp(m.TongueLick||0),up=clamp(m.TongueUp||0)*(1-lk),tg=clamp(m.Tongue||0)*(1-up)*(1-lk),out=clamp(tg+up+lk+his),not=1-out;
    if(out>0){for(const n of ['JawOpen','RoundLips','KissLips','PressLips','BiteLip','Clench','UpperLipIn','LowerLipIn','LowerLipOut','ChinUp','PuffLeft','PuffRight','CheeksIn','JawSide','MouthSide','LookSide','LookHigh'])if(m[n])m[n]*=not}
    const shut=clamp(m.PressLips||0);if(m.JawOpen)m.JawOpen*=1-shut;if(m.Clench&&m.JawOpen)m.JawOpen*=1-clamp(m.Clench);
    const put=(n,v)=>{if(v&&at[n]!==undefined)o[at[n]]+=v},two=(n,l,r)=>{const v=clamp(m[n]||0,-1,1);put(v<0?l:r,Math.abs(v));delete m[n]};
    const hat=(g,c)=>clamp(1-Math.abs(g-c));if(tg>0){const g=tg*3,wag=m.TongueWag?Math.sin(beat*5)*clamp(m.TongueWag):0,s=clamp((m.TongueSide||0)+wag,-1,1),b=Math.abs(s),k=1-his,L=s<0?'Right':'Left';put('TongueTip',hat(g,1)*k);put('TongueHalf',hat(g,2)*k);put('TongueOut',hat(g,3)*clamp(1-b*2)*k);put('Tongue'+L,hat(g,3)*hat(b*2,1)*k);put('TongueCurl'+L,hat(g,3)*hat(b*2,2)*k)}
    if(up>0){const g=up*3;put('TongueUpInside',hat(g,1)*(1-his));put('TongueFoldHalf',hat(g,2)*(1-his));put('TongueFold',hat(g,3)*(1-his))}if(lk>0){const s=-Math.cos(beat*Math.PI/1.7),b=Math.abs(s),k=lk*(1-his);put('TongueCurl'+(s<0?'Right':'Left'),b*k);put('TongueFoldHalf',(1-b)*k)}for(const n of ['Tongue','TongueSide','TongueUp','TongueWag','TongueLick'])delete m[n];
    // her own left is on your right: "left" on the sliders is what you see
    two('LookSide','LookRight','LookLeft');{const v=clamp(m.LookHigh||0,-1,2);put('LookDown',Math.max(0,-v));put('LookUp',v<1?Math.max(0,v):2-v);put('LookUpFar',Math.max(0,v-1));delete m.LookHigh}two('JawSide','JawRight','JawLeft');two('MouthSide','MouthRight','MouthLeft');
    for(const [e,s] of [['EyeLeft','Left'],['EyeRight','Right']]){const v=clamp(m[e]||0);if(v){put('BlinkHalf'+s,v<.5?2*v:2-2*v);put('Blink'+s,Math.max(0,2*v-1))}delete m[e]}
    for(const n in m)put(n,clamp(m[n],0,1.15));
    // no eye shuts further than shut, whatever is added up (a wink on top of a blink, a squint on top of a laugh)
    for(let e=0;e<2;e++){const L=this.J.lid[e];let c=0;for(let i=0;i<L.length;i++)if(o[i])c+=L[i]*o[i];if(c>1)o[at[e?'BlinkRight':'BlinkLeft']]-=c-1}
    return o}
  // ---- tears: the eyes fill, then drops run one after another, stop and start as real ones do, and dry slowly once she is done
  weep(m,dt,jump){const c=this.cry;c.chin=clamp((m.ChinCrumple||0)+.4*this.busy*Math.max(0,(this.out[this.at.Sad]||0)-.25));delete m.ChinCrumple;const w=clamp(m.Tears||0),one=clamp(m.TearOne||0);delete m.Tears;delete m.TearOne;const wet=clamp(Math.max(w*1.6,one,clamp(m.WetEyes||0))),red=clamp(Math.max(w,.45*wet));delete m.WetEyes;
    if(jump){c.wet=wet;c.red=red;c.at=w>.3?[.82,.55,.3,.62]:[one,0,0,0];c.on=w>.3?[1,1,1,1]:[one?1:0,0,0,0];return}
    c.wet+=(wet-c.wet)*(1-Math.exp(-dt*(wet>c.wet?2.2:.35)));c.red+=(red-c.red)*(1-Math.exp(-dt*(red>c.red?1.1:.16)));
    for(let i=0;i<4;i++){const go=w>.3||(i===0&&one>.3);if(go&&c.on[i]<=.02&&c.at[i]===0){c.due[i]+=dt;if(c.due[i]>[.25,.9,1.9,2.6][i]&&c.wet>.45){c.on[i]=1;c.at[i]=.001;c.due[i]=0}}
      if(c.at[i]>0){const q=c.at[i],stick=.5+.5*Math.sin(q*23+i*1.7);c.at[i]=Math.min(1,q+dt*(.09+.42*stick*stick));if(c.at[i]>=1){c.on[i]-=dt*(go?.35:.13);if(c.on[i]<=0){c.on[i]=0;c.at[i]=0}}}}}
  // ---- the pane
  pane(el,keep){const D=this.D,mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e},chips=mk('div','row chips'),tune=mk('div','tune'),draw=()=>{chips.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',!!this.on[b.textContent]);b.setAttribute('aria-pressed',!!this.on[b.textContent])});tune.querySelectorAll('input[type=range]').forEach(r=>{r.value=this.fine[r.dataset.k.replace('*','Left')]||this.fine[r.dataset.k.replace('*','Right')]||0;r.parentElement.classList.toggle('on',+r.value!==0)})};
    for(const f of D.faces){const b=mk('button','',f.name);b.onclick=()=>{if(this.on[f.name])delete this.on[f.name];else this.on[f.name]=1;draw()};chips.append(b)}
    const slide=(name,lo,v,f,k)=>{const l=mk('label','slide'),s=mk('span','',name),r=mk('input');r.type='range';r.min=lo;r.max=1;r.step=.01;r.value=v;if(k)r.dataset.k=k;r.oninput=()=>{f(+r.value);l.classList.toggle('on',+r.value!==0)};r.ondblclick=()=>{r.value=k?0:1;r.oninput()};l.append(s,r);return l};
    let side='both';const sides=mk('div','row');for(const [n,t] of [['both','Both sides'],['Left','Her left'],['Right','Her right']]){const b=mk('button',n===side?'on':'',t);b.onclick=()=>{side=n;sides.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};sides.append(b)}
    for(const g of D.parts){const d=mk('details');d.append(mk('summary','',g.name));if(g.name==='Tongue')d.append(mk('p','note','Her eyes stay on you while her tongue is out.'));for(const [n,k,both] of g.rows)d.append(slide(n,both?-1:0,0,v=>{const set=q=>{if(v)this.fine[q]=v;else delete this.fine[q]};if(k.endsWith('*')){for(const s of ['Left','Right'])if(side==='both'||side===s)set(k.slice(0,-1)+s)}else set(k)},k));tune.append(d)}
    // mixes the owner keeps, in this browser
    const mine=mk('div','row'),read=()=>{try{return JSON.parse(localStorage.getItem('rosa-mixes')||'{}')}catch{return {}}},show=()=>{mine.replaceChildren(...Object.entries(read()).map(([n,x])=>{const s=mk('span','kept'),b=mk('button','',n),q=mk('button','x','×');q.title='Remove '+n;q.setAttribute('aria-label','Remove '+n);b.onclick=()=>{this.on={...x.on};this.fine={...x.fine};draw()};q.onclick=()=>{const a=read();delete a[n];localStorage.setItem('rosa-mixes',JSON.stringify(a));show()};s.append(b,q);return s}))};
    const f=mk('form','keep'),i=mk('input'),go=mk('button','','Keep'),clear=mk('button','','Clear the face');i.placeholder='Name this mix';i.maxLength=24;i.setAttribute('aria-label','Name this mix');clear.type='button';clear.onclick=()=>{this.on={};this.fine={};draw()};f.onsubmit=e=>{e.preventDefault();const n=i.value.trim();if(!n||!(Object.keys(this.on).length+Object.keys(this.fine).length))return;const a=read();a[n]={on:this.on,fine:this.fine};localStorage.setItem('rosa-mixes',JSON.stringify(a));i.value='';show()};f.append(i,go);
    el.append(chips,slide('Strength',0,1,v=>this.power=v),clear,mk('h2','','Fine tune'),sides,tune,mk('h2','','Your mixes'),f,mine);show()}
}
export async function loadFaces(J,base){return new Faces(J,await(await fetch(base+'faces.json',{cache:'no-cache'})).json())}
