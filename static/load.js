// Works beside the page: fetches Rosa's files, keeps them in this browser (their names change when they change), unpacks them, and hands over plain arrays.
let base,J,store,bytes=0,kept=true;
const url=f=>base+f,openStore=async()=>{try{return await caches.open('rosa')}catch{return null}};
// on the public page her files are locked; the door gives the key
let lock;const plain=async b=>lock?crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(b,0,12)},lock,new Uint8Array(b,12)):b;
async function get(f,tick){return plain(await raw(f,tick))}
async function raw(f,tick){let r=store&&await store.match(url(f)).catch(()=>null);if(r){const b=await r.arrayBuffer();tick?.(b.byteLength);return b}
  kept=false;r=await fetch(url(f));if(!r.ok)throw Error('A part of Rosa did not load. Reload the page.');const rd=r.body.getReader(),a=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;a.push(value);n+=value.length;bytes+=value.length;tick?.(value.length)}
  const b=new Uint8Array(n);let o=0;for(const x of a){b.set(x,o);o+=x.length}if(store)store.put(url(f),new Response(b)).catch(()=>{});return b.buffer}
const open=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
// rows of whole numbers: split bytes, small first, maybe as differences (projects/.../rosa-live/e5_pack.py writes them)
// near: for each skin point its neighbours with a smaller number, from the triangles; a point told as 'near' is the mean of those plus a small rest
let near;function neighbours(I,n){const s=Array.from({length:n},()=>[]),put=(a,b)=>{const h=a>b?a:b,l=a>b?b:a;if(!s[h].includes(l))s[h].push(l)};for(let i=0;i<I.length;i+=3){put(I[i],I[i+1]);put(I[i+1],I[i+2]);put(I[i+2],I[i])}const at=new Uint32Array(n+1),to=[];s.forEach((x,i)=>{to.push(...x);at[i+1]=to.length});return {at,to:Uint32Array.from(to)}}
function rows(u,h,info,each){let o=h+info.o;const n=info.n,v=new Int32Array(n);info.m.forEach((m,c)=>{const k=m&3,d=m>>2;let s=0;for(let i=0;i<n;i++){let z=u[o+i];if(k>1)z|=u[o+n+i]<<8;if(k>2)z|=u[o+2*n+i]<<16;const x=z&1?-(z+1>>1):z>>1;if(d===2){const a=near.at[i],b=near.at[i+1];if(b>a){let t=0;for(let j=a;j<b;j++)t+=v[near.to[j]];v[i]=x+Math.floor(t/(b-a))}else v[i]=x+(i?v[i-1]:0)}else v[i]=d?(s+=x):x}o+=k*n;each(v,c)})}
function unpack(u){const l=new DataView(u.buffer).getUint32(0,true),D=JSON.parse(new TextDecoder().decode(u.subarray(4,4+l))),h=4+l,out={};
  for(const nm in D){const a=D[nm],n=a.n,C=a.c;
    if(a.ty==='shape'){const S=Math.ceil(n/256)*256*4,L=a.layers.length,P=new Int16Array(S*L),N=new Int16Array(S*L);rows(u,h,a,(v,c)=>{const t=c%7,o=(c/7|0)*S+(t<4?t:t-4),T=t<4?P:N;for(let i=0;i<n;i++)T[o+i*4]=v[i]});out[nm]={layers:a.layers,P,N};continue}
    if(a.ty==='strand'||a.ty==='along'){const p=a.ty==='strand'?3:2,K=C/p,o=new Int16Array(n*C),s=new Int32Array(n*p),w=new Int32Array(n*p);rows(u,h,a,(v,c)=>{const k=c/p|0,j=c%p;for(let i=0;i<n;i++){const q=i*p+j;if(p===3&&k>1)s[q]+=v[i];else if(k)s[q]=v[i];w[q]=k?w[q]+s[q]:v[i];o[i*C+c]=w[q]}});out[nm]=o;continue}
    const o=a.ty==='u4'?new Uint32Array(n*C):a.ty==='u1'?new Uint8Array(n*C):new Float32Array(n*C);rows(u,h,a,(v,c)=>{const s=a.step*(a.mul?a.mul[c]:1);for(let i=0;i<n;i++)o[i*C+c]=v[i]*s});out[nm]=o;if(nm==='index')near=neighbours(o,D.pos.n)}
  return out}
const buffers=(x,s=new Set())=>{for(const k in x){const v=x[k];if(ArrayBuffer.isView(v))s.add(v.buffer);else if(v&&typeof v==='object'&&!(v instanceof ImageBitmap))buffers(v,s);else if(v instanceof ImageBitmap)s.add(v)}return s};
const say=m=>postMessage(m,[...buffers(m)]);
const pic=async(f,t)=>createImageBitmap(new Blob([await get(f,t)],{type:'image/jpeg'}),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
function strands(d,k){const n=d.R.length,K=J.hair.k,p=new Int16Array(n*K*4),a=new Uint8Array(n*K*4);for(let i=0;i<n;i++)for(let q=0;q<K;q++){const o=(i*K+q)*4,s=(i*K+q)*3,t=(i*K+q)*2;p[o]=d.P[s];p[o+1]=d.P[s+1];p[o+2]=d.P[s+2];p[o+3]=d.S[i];a[o]=d.tone[i*2];a[o+1]=d.tone[i*2+1];a[o+2]=d.A[t];a[o+3]=d.A[t+1]}return {level:k,p,a,rad:d.R}}
onmessage=async e=>{const t0=performance.now();try{base=e.data.base;J=e.data.J;if(e.data.key)lock=await crypto.subtle.importKey('raw',Uint8Array.from(e.data.key.match(/../g),h=>parseInt(h,16)),'AES-GCM',false,['decrypt']);store=await openStore();const F=J.files,X=J.pics,all=F.core.size+Object.values(X).reduce((s,p)=>s+p.small.size,0);let got=0;const tick=n=>{got+=n;postMessage({at:'load',got,all,kept})};
  const names=Object.keys(X),[core,...im]=await Promise.all([get(F.core.f,tick).then(open).then(unpack),...names.map(n=>pic(X[n].small.f,tick))]);say({at:'core',core,pics:Object.fromEntries(names.map((n,i)=>[n,im[i]]))});
  for(const k of ['hair0','feel','hair1','hair2']){const d=unpack(await open(await get(F[k].f)));say(k==='feel'?{at:'feel',...d.shapes}:{at:'hair',...strands(d,+k[4])})}
  for(const n of names)if(X[n].full)say({at:'pic',name:n,image:await pic(X[n].full.f)});
  postMessage({at:'done',kept,bytes,ms:performance.now()-t0});
  if(store){const ok=new Set([...Object.values(F).map(x=>x.f),...Object.values(X).flatMap(x=>[x.small.f,x.full?.f])].map(f=>new URL(url(f||''),location.href).href));for(const k of await store.keys())if(!ok.has(k.url))store.delete(k)}
  }catch(x){postMessage({at:'error',text:x.message})}};
