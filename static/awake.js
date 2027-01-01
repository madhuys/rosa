// The phone's screen stays on while she thinks and speaks, and a little after, so her last words can be read (owner, 1 Jan 2027).
// on() is called inside the tap that asks her: an iPhone grants the lock only then. tick() keeps it, takes it again after the
// page was away, and lets it go `tail` ms after she is done. Where the browser has no lock, nothing happens.
export class Awake{
  constructor({busy,nav=navigator,doc=document,now=()=>performance.now(),tail=15000,again=2000}){Object.assign(this,{busy,nav,doc,now,tail,again});this.lock=null;this.asking=false;this.want=-1e9;this.tried=-1e9}
  on(){this.want=this.now();return this.take()}
  take(){if(this.lock||this.asking||!this.nav.wakeLock||this.doc.visibilityState!=='visible')return;this.asking=true;this.tried=this.now();
    let p;try{p=Promise.resolve(this.nav.wakeLock.request('screen'))}catch(e){p=Promise.reject(e)}
    return p.then(l=>{this.lock=l;l.addEventListener('release',()=>{if(this.lock===l)this.lock=null})},()=>{}).finally(()=>{this.asking=false})}
  tick(){const t=this.now();if(this.busy())this.want=t;
    if(t-this.want>this.tail){const l=this.lock;this.lock=null;l?.release().catch(()=>{});return}
    if(!this.lock&&t-this.tried>=this.again)return this.take()}
}
