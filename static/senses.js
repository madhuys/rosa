// Her ears and her eyes. The microphone: your words show as you speak and become the question. The camera: one still goes with each question while it is on. Nothing is sent before you say yes, while they are off, or before you ask, and nothing is kept.
const NO={NotAllowedError:'not allowed here',NotFoundError:'not there',NotReadableError:'in use by another program'};
const why=(what,e)=>`The ${what} is ${NO[e.name]||'not working'}. ${e.name==='NotAllowedError'?'Allow it for this page in the browser, or open Rosa in a tab of her own.':'Type your question.'}`;
// asked once in each browser, before the browser's own question
const ASK={mic:['Let Rosa hear you?','Your words show on the page as you speak. Your browser turns the sound into words, and may send it to its maker to do so (Google for Chrome, Apple for Safari).','If your browser cannot do this, the recording goes to the speech service this app uses.','This app does not keep the sound. The microphone is on only after you tap it, and turns off when you stop talking.'],
  cam:['Let Rosa see you?','When you ask her something, a still from your camera can go to the AI model that writes her answer: with your first question, when you ask about what she can see, when you flirt, or when the view has changed.','Your expression is read here on your device. Only a word for it, such as “smiling”, goes with your question.','This app does not keep the pictures. Tap the camera button again to turn it off.']};
const kept=(k,v)=>{try{return v?localStorage.setItem(k,v):localStorage.getItem(k)}catch{return null}};
export function may(what){if(kept('rosa-may-'+what))return Promise.resolve(true);const d=document.querySelector('#may'),[h,...t]=ASK[what];d.querySelector('h2').textContent=h;d.querySelector('div').replaceChildren(...t.map(x=>{const p=document.createElement('p');p.textContent=x;return p}));d.returnValue='';d.showModal();
  return new Promise(ok=>d.addEventListener('close',()=>{const yes=d.returnValue==='yes';if(yes)kept('rosa-may-'+what,'1');ok(yes)},{once:true}))}
import {kindOf} from './openers.js';
// how loud it is right now, 0 to 1
const meter=(ac,stream)=>{const a=ac.createAnalyser(),b=new Float32Array(1024),s=ac.createMediaStreamSource(stream);a.fftSize=1024;s.connect(a);return{now:()=>{a.getFloatTimeDomainData(b);let q=0;for(const x of b)q+=x*x;return Math.sqrt(q/b.length)},end:()=>s.disconnect()}};
const Live=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition,NOT_HERE=['network','service-not-allowed','language-not-supported'];
// what is plainly a finished sentence: a greeting, a compliment, a piece of news or a question of four words and more
const whole=q=>{const k=kindOf(q);return!!k&&k!=='neutral'&&(k!=='question'||q.split(/\s+/).length>3)};
// how long no new word may come before the question counts as finished. The browser itself waits one to two seconds; a sentence left hanging ("and", "my", a comma) gets the longer wait
export const pause=q=>/(?:^|\s)(?:and|but|or|so|because|if|when|that|which|who|the|an?|my|your|his|her|our|their|to|of|in|on|at|for|with|from|about|like|is|are|was|were|am|i|i'm|um+|uh+|er+|well|then|than|as)$|[,:;-]$/i.test(q)?1700:whole(q)?650:800;
// an eighth of a second after the last new word she begins on the answer; it is used when nothing more comes
const SOON=120;
export class Ears{
  constructor(b,o){this.b=b;this.o=o;b.hidden=false;b.onclick=()=>this.sr?this.sr.stop():this.rec?this.rec.state==='recording'&&this.rec.stop():this.listen()}
  lit(on,live){const b=this.b;b.classList.toggle('on',on);b.classList.toggle('live',on&&!!live);b.setAttribute('aria-pressed',on);b.title=on?'Done speaking':'Speak your question';b.setAttribute('aria-label',b.title)}
  async listen(){if(this.wait||!this.o.free())return;this.wait=true;let yes=false;try{yes=await may('mic')}finally{this.wait=false}if(!yes||!this.o.free())return;return Live&&!this.deaf?this.live():this.record()}
  // the browser's own live speech to text: words come while you speak, and it ends by itself when you stop
  live(){const {o}=this,r=this.sr=new Live();let q='',bad='';r.lang=navigator.language||'en-US';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
    const long=setTimeout(()=>{if(!q){this.deaf=true;r.abort()}},12000);   // on some phones it starts and never hears: next time the recorder is used
    let rest,soon,end;const over=()=>{if(this.sr!==r)return;r.stop();r.onend()};   // she does not wait for the browser to say that it has stopped: that took up to .3 s
    r.onresult=e=>{const now=Array.from(e.results,x=>x[0].transcript).join(' ').replace(/\s+/g,' ').trim();if(now!==q){q=now;clearTimeout(rest);clearTimeout(soon);o.drop?.();if(q){rest=setTimeout(over,pause(q));if(pause(q)<1000)soon=setTimeout(()=>o.early?.(q),SOON)}}o.show(q)};r.onerror=e=>bad=e.error;
    r.onend=()=>{if(this.sr!==r)return;clearTimeout(long);clearTimeout(rest);clearTimeout(soon);clearTimeout(end);this.sr=null;this.lit(false);o.show('');o.say('');if(q){o.ask(q);return}if(NOT_HERE.includes(bad)){this.deaf=true;if(o.hear){this.record();return}}
      o.idle();o.say(bad==='not-allowed'?why('microphone',{name:'NotAllowedError'}):bad==='audio-capture'?why('microphone',{name:'NotFoundError'}):NOT_HERE.includes(bad)?'This browser cannot turn speech into words. Type your question.':'I did not hear you. Try again.')};
    this.lit(true,true);o.start();o.say('Speak, she is listening');try{r.start()}catch{bad='network';r.onend()}}
  // the recorder, where the browser has none. It stops by itself: three quarters of a second of quiet after your words, eight seconds with none, or a minute
  async record(){const {b,o}=this;if(this.wait||!o.free())return;this.wait=true;let s;try{if(!navigator.mediaDevices)throw{name:'NotAllowedError'};s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){o.idle();o.say(why('microphone',e));return}finally{this.wait=false}
    const ac=o.audio(),m=meter(ac,s),kind=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(k=>MediaRecorder.isTypeSupported(k)),r=this.rec=new MediaRecorder(s,kind?{mimeType:kind,audioBitsPerSecond:32000}:{}),bits=[];let t0=performance.now(),spoke=0,quiet=1,last=t0,tried=0,said=null;
    // what he has said so far is written down in the first pause; when nothing more comes, those are his words and she has lost no time
    const write=()=>{tried=last;const at=last,me=said={at,q:null};r.requestData();setTimeout(()=>{me.p=o.hear(new Blob(bits,{type:r.mimeType})).then(q=>{me.q=q;if(said===me&&last===at&&q)o.early?.(q);return q})},30);setTimeout(()=>me.p?.catch(()=>{}),31)};
    r.ondataavailable=e=>e.data.size&&bits.push(e.data);const look=setInterval(()=>{const t=performance.now(),v=m.now();quiet=Math.min(quiet*1.02,Math.max(v,.0015));b.style.setProperty('--loud',Math.min(1,v*9).toFixed(2));if(v>Math.max(.012,quiet*3.2)){last=t;if(t-t0>250)spoke+=60}if(spoke>180&&t-last>300&&tried!==last&&r.state==='recording')write();if((spoke>180&&t-last>750)||(spoke<=180&&t-t0>8000)||t-t0>60000)r.stop()},60);
    r.onstop=async()=>{clearInterval(look);m.end();s.getTracks().forEach(t=>t.stop());this.rec=null;this.lit(false);if(spoke<=180){o.idle();o.say('I did not hear you. Try again.');return}b.disabled=true;o.say('She is listening back');try{const q=said?.p&&said.at===last&&await said.p.catch(()=>'')||await o.hear(new Blob(bits,{type:r.mimeType}));o.say('');if(q)o.ask(q);else{o.idle();o.say('I did not catch that. Try again.')}}catch(e){o.idle();o.say(e.message)}finally{b.disabled=false}};
    this.lit(true);o.start();o.say('Speak, she is listening');r.start(250)}
}
// Is a picture worth sending with this question? The words, the view and the time are looked at here, for nothing; when in doubt it goes.
const SIGHT=/\b(look\w*|see|seen|watch\w*|show\w*|hold\w*|wear\w*|this|these|here|colou?rs?|picture|photo|camera|face|hair|eyes?|smil\w*|shirt|dress\w*|hat|glasses|beard|room|behind|hands?|fingers?|read|guess|describe|am i|do i|pretty|handsome|beautiful|gorgeous|cute|ugly|outfit)\b/i;
// she must see who asks for any of this
const HEAT=/(sex|kiss|moan|lick|nak|nude|strip|bed\b|fuck|horny|flirt|hot\b|touch|body|boob|tit|ass\b|cock|dick|pussy|suck|spank|want you|want me|love|babe|baby|darling|tongue|undress|naughty|dirty|turn.{0,8} on)/i;
const PLAIN=/\b(the|is|are|you|your|what|how|who|why|when|where|did|can|tell|i)\b/i;   // English she can judge; anything else is in doubt
export const AGAIN=120000;
// two small grey pictures, 0 to 1: how much of the view is different, whatever the light does
export function moved(a,b){const m=x=>x.reduce((s,v)=>s+v,0)/x.length,ma=m(a),mb=m(b);let n=0;for(let i=0;i<a.length;i++)if(Math.abs((a[i]-ma)-(b[i]-mb))>.12)n++;return n/a.length}
export function worth(q,look,last,view,now){return !last||now-last.at>AGAIN||!look||look==='out of view'||SIGHT.test(q)||HEAT.test(q)||!PLAIN.test(q)||moved(last.view,view)>.1}
export class Eyes{
  constructor(b,box,o){this.b=b;this.box=box;this.o=o;this.v=box.querySelector('video');this.t=box.querySelector('b');b.hidden=false;b.onclick=()=>this.s||this.still?this.off():this.on()}
  async on(){if(this.wait)return;this.wait=true;try{if(!await may('cam'))return;if(this.o.stand){this.still=new Image();this.still.src=this.o.stand;await this.still.decode();this.v.poster=this.still.src}else{if(!navigator.mediaDevices)throw{name:'NotAllowedError'};this.s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'}});this.v.srcObject=this.s;this.s.getVideoTracks()[0].onended=()=>this.off();await this.v.play()}this.box.hidden=false;this.b.classList.add('on');this.b.setAttribute('aria-pressed',true);this.reading()}catch(e){this.off();this.o.say(why('camera',e))}finally{this.wait=false}}
  // reading your face is extra: the camera works without it
  async reading(){const on=this.s||this.still;try{this.face??=await(await import('./look.js')).Look.open()}catch(e){console.warn('no face reading',e);return}if(on===(this.s||this.still))this.face.start(this.still||this.v,w=>this.t.textContent=w?'You: '+w.replace(/their/,'your'):'')}
  look(){return this.face?.word||undefined}
  off(){this.last=null;this.face?.stop();this.t.textContent='';this.s?.getTracks().forEach(t=>t.stop());this.s=this.still=null;this.v.srcObject=null;this.box.hidden=true;this.b.classList.remove('on');this.b.setAttribute('aria-pressed',false)}
  // what goes with a question: her still when it is worth one, and always the word for your face. Nothing when the camera is off
  glance(q){const f=this.still||(this.s&&this.v.videoWidth?this.v:null);if(!f)return{};const look=this.look(),c=document.createElement('canvas');c.width=32;c.height=24;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(f,0,0,32,24);
    const d=x.getImageData(0,0,32,24).data,view=Float32Array.from({length:768},(_,i)=>(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255),at=performance.now();if(!worth(q,look,this.last,view,at))return{look};this.last={view,at};return{picture:this.shot()||undefined,look}}
  // the picture as it is now, never mirrored, so she can read what you hold up
  shot(){const f=this.still||(this.s&&this.v.videoWidth?this.v:null);if(!f)return null;const w=f.videoWidth||f.naturalWidth,h=f.videoHeight||f.naturalHeight,k=Math.min(1,896/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(f,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)}
}
