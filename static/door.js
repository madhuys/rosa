// The public page's door: an email and the password, checked by the server; then Rosa's own page starts.
const API=document.querySelector('meta[name=rosa-server]').content,$=q=>document.querySelector(q),KEEP='rosa-pass';
const saved=()=>{try{return localStorage.getItem(KEEP)}catch{return null}},keep=t=>{try{t?localStorage.setItem(KEEP,t):localStorage.removeItem(KEEP)}catch{}};
// the owner's private link carries a key after the #; it is kept in this browser and taken out of the address
const own=new URLSearchParams(location.hash.slice(1)).get('owner');if(own){try{localStorage.setItem('rosa-owner',own)}catch{}history.replaceState(null,'',location.pathname+location.search)}
// Log out forgets the pass and the owner's key, so the next one in is a guest; the page then starts afresh at the door. On a phone the left pane is hidden: there it sits in the pane the top right button opens
const leave=()=>{for(const k of[KEEP,'rosa-owner'])try{localStorage.removeItem(k)}catch{}location.replace(location.pathname+location.search)};
function way(p){const b=document.createElement('button'),small=matchMedia('(max-width:820px),(max-height:500px)'),put=()=>(small.matches?$('#right h2'):p).after(b);b.type='button';b.id='out';b.textContent='Log out';b.onclick=leave;small.addEventListener('change',put);put()}
// the model that writes her words is woken the moment he is in, silently: the answer is thrown away, nothing is said or shown
const wake=token=>{try{fetch(API+'warm',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:'{}'}).catch(()=>{})}catch{}};
async function open(j,token){wake(token);window.ROSA={api:API,token,files:j.files,left:j.left};document.body.classList.remove('shut');$('#door').remove();const p=document.createElement('p');p.id='left-over';p.textContent=j.left==null?'':j.left+' questions left';$('nav h1').after(p);way(p);await import('./app.js')}
const say=t=>$('#door .no').textContent=t;

const form=$('#door'), button=$('#door button');
let google=null;
async function configure(){
  const response=await fetch(API+'firebase',{cache:'no-store'});
  if(!response.ok)throw Error('Sign-in is unavailable. Reload to try again.');
  const cfg=await response.json();
  if(!cfg.projectId)return;
  const base='https://www.gstatic.com/firebasejs/11.10.0/';
  const [{initializeApp},auth]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js')]);
  const instance=auth.getAuth(initializeApp(cfg));
  await auth.setPersistence(instance,auth.inMemoryPersistence);
  google=async()=>{
    const provider=new auth.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    const result=await auth.signInWithPopup(instance,provider);
    try{return await result.user.getIdToken()}finally{await auth.signOut(instance)}
  };
  for(const id of ['#em','#pw']){
    const field=$(id);field.required=false;field.closest('label').hidden=true;
  }
  button.textContent='Continue with Google';
}
form.onsubmit=async e=>{
  e.preventDefault();
  if(button.disabled)return;
  button.disabled=true;say('');
  let key='';
  try{key=own||localStorage.getItem('rosa-owner')||''}catch{}
  try{
    const body={adult:$('#ad').checked,key},headers={'Content-Type':'application/json'};
    if(google){
      body.idToken=await google();
      if(saved())headers.Authorization='Bearer '+saved();
    }else{
      body.email=$('#em').value;body.password=$('#pw').value;
    }
    const r=await fetch(API+'enter',{method:'POST',headers,body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw Error(j.detail||'Rosa is not in now. Try again later.');
    keep(j.token);await open(j,j.token)
  }catch(x){say(x instanceof TypeError?'Rosa is not in now. Try again later.':x.message)}
  finally{button.disabled=false}
};
async function start(){
  button.disabled=true;
  await configure();
  const t=saved();
  if(t){
    const r=await fetch(API+'me',{headers:{Authorization:'Bearer '+t}});
    if(r.ok)return open(await r.json(),t);
    if(r.status===401&&!google)keep(null);
  }
  button.disabled=false;
}
start().catch(()=>say('Sign-in is unavailable. Reload to try again.'));
