// The public page's door: an email and the password, checked by the server; then Rosa's own page starts.
const API=document.querySelector('meta[name=rosa-server]').content,$=q=>document.querySelector(q),KEEP='rosa-pass';
const saved=()=>{try{return localStorage.getItem(KEEP)}catch{return null}},keep=t=>{try{t?localStorage.setItem(KEEP,t):localStorage.removeItem(KEEP)}catch{}};
// the owner's private link carries a key after the #; it is kept in this browser and taken out of the address
const own=new URLSearchParams(location.hash.slice(1)).get('owner');if(own){try{localStorage.setItem('rosa-owner',own)}catch{}history.replaceState(null,'',location.pathname+location.search)}
// Log out forgets the pass and the owner's key, so the next one in is a guest; the page then starts afresh at the door. On a phone the left pane is hidden: there it sits in the pane the top right button opens
const leave=()=>{for(const k of[KEEP,'rosa-owner'])try{localStorage.removeItem(k)}catch{}location.replace(location.pathname+location.search)};
function way(p){const b=document.createElement('button'),small=matchMedia('(max-width:820px),(max-height:500px)'),put=()=>(small.matches?$('#right h2'):p).after(b);b.type='button';b.id='out';b.textContent='Log out';b.onclick=leave;small.addEventListener('change',put);put()}
async function open(j,token){window.ROSA={api:API,token,files:j.files,left:j.left};document.body.classList.remove('shut');$('#door').remove();const p=document.createElement('p');p.id='left-over';p.textContent=j.left==null?'':j.left+' questions left';$('nav h1').after(p);way(p);await import('./app.js')}
const say=t=>$('#door .no').textContent=t;
$('#door').onsubmit=async e=>{e.preventDefault();const b=$('#door button');b.disabled=true;say('');let key='';try{key=own||localStorage.getItem('rosa-owner')||''}catch{}
  try{const r=await fetch(API+'enter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('#em').value,password:$('#pw').value,adult:$('#ad').checked,key})}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.detail||'Rosa is not in now. Try again later.');keep(j.token);await open(j,j.token)}
  catch(x){say(x instanceof TypeError?'Rosa is not in now. Try again later.':x.message)}b.disabled=false};
const t=saved();if(t)fetch(API+'me',{headers:{Authorization:'Bearer '+t}}).then(async r=>{if(r.ok)await open(await r.json(),t);else if(r.status===401)keep(null)}).catch(()=>{});
