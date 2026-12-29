// Her ears and her eyes: the microphone (your words become the question) and the camera (one still goes with each question while it is on). Nothing is sent while the microphone is off or before you ask, and nothing is kept.
const NO={NotAllowedError:'not allowed here',NotFoundError:'not there',NotReadableError:'in use by another program'};
const why=(what,e)=>`The ${what} is ${NO[e.name]||'not working'}. ${e.name==='NotAllowedError'?'Allow it for this page in the browser, or open Rosa in a tab of her own.':'Type your question.'}`;
// how loud it is right now, 0 to 1
const meter=(ac,stream)=>{const a=ac.createAnalyser(),b=new Float32Array(1024),s=ac.createMediaStreamSource(stream);a.fftSize=1024;s.connect(a);return{now:()=>{a.getFloatTimeDomainData(b);let q=0;for(const x of b)q+=x*x;return Math.sqrt(q/b.length)},end:()=>s.disconnect()}};
export class Ears{
  constructor(b,o){this.b=b;this.o=o;b.hidden=false;b.onclick=()=>this.rec?this.rec.state==='recording'&&this.rec.stop():this.listen()}
  // stops by itself: a second of quiet after your words, eight seconds with none, or a minute
  async listen(){const {b,o}=this;if(this.wait||!o.free())return;this.wait=true;let s;try{if(!navigator.mediaDevices)throw{name:'NotAllowedError'};s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){o.say(why('microphone',e));return}finally{this.wait=false}
    const ac=o.audio(),m=meter(ac,s),kind=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(k=>MediaRecorder.isTypeSupported(k)),r=this.rec=new MediaRecorder(s,kind?{mimeType:kind,audioBitsPerSecond:32000}:{}),bits=[];let t0=performance.now(),spoke=0,quiet=1,last=t0;
    r.ondataavailable=e=>e.data.size&&bits.push(e.data);const look=setInterval(()=>{const t=performance.now(),v=m.now();quiet=Math.min(quiet*1.02,Math.max(v,.0015));b.style.setProperty('--loud',Math.min(1,v*9).toFixed(2));if(v>Math.max(.012,quiet*3.2)){last=t;if(t-t0>250)spoke+=60}if((spoke>180&&t-last>1000)||(spoke<=180&&t-t0>8000)||t-t0>60000)r.stop()},60);
    r.onstop=async()=>{clearInterval(look);m.end();s.getTracks().forEach(t=>t.stop());this.rec=null;b.classList.remove('on');b.textContent='Mic';if(spoke<=180){o.idle();o.say('I did not hear you. Try again.');return}b.disabled=true;o.say('She is listening back');try{const q=await o.hear(new Blob(bits,{type:r.mimeType}));o.say('');if(q)o.ask(q);else{o.idle();o.say('I did not catch that. Try again.')}}catch(e){o.idle();o.say(e.message)}finally{b.disabled=false}};
    b.classList.add('on');b.textContent='Done';o.start();o.say('Speak, she is listening');r.start(250)}
}
export class Eyes{
  constructor(b,box,o){this.b=b;this.box=box;this.o=o;this.v=box.querySelector('video');b.hidden=false;b.onclick=()=>this.s||this.still?this.off():this.on()}
  async on(){if(this.wait)return;this.wait=true;try{if(this.o.stand){this.still=new Image();this.still.src=this.o.stand;await this.still.decode();this.v.poster=this.still.src}else{if(!navigator.mediaDevices)throw{name:'NotAllowedError'};this.s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'}});this.v.srcObject=this.s;this.s.getVideoTracks()[0].onended=()=>this.off();await this.v.play()}this.box.hidden=false;this.b.classList.add('on');this.b.setAttribute('aria-pressed',true)}catch(e){this.off();this.o.say(why('camera',e))}finally{this.wait=false}}
  off(){this.s?.getTracks().forEach(t=>t.stop());this.s=this.still=null;this.v.srcObject=null;this.box.hidden=true;this.b.classList.remove('on');this.b.setAttribute('aria-pressed',false)}
  // the picture as it is now, never mirrored, so she can read what you hold up
  shot(){const f=this.still||(this.s&&this.v.videoWidth?this.v:null);if(!f)return null;const w=f.videoWidth||f.naturalWidth,h=f.videoHeight||f.naturalHeight,k=Math.min(1,896/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(f,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)}
}
