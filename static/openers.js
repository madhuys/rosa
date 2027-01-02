// Her first words while the answer is on its way: which of her short reactions fits what was said (openers.py makes them).
// Read from his words alone, in a fraction of a millisecond, so the choice stands before he has finished. Unsure: a neutral one. Bad news always wins over good.
export const ON=true;   // false: she says nothing before her answer, as before 2 January 2027
const W=s=>new RegExp('(?:^|[^a-z\'])(?:'+s+')(?![a-z])','i');
const BAD=W("died|dies|dead|dying|death|passed away|funeral|cancer|tumou?r|suicid\\w*|kill myself|killed|murder\\w*|self.harm|hurt myself|hurting|hospital|ambulance|emergency|sick|ill|illness|disease|depress\\w*|anxi\\w*|panic\\w*|lonely|alone|heart ?broken|broke up|break ?up|divorce\\w*|cheated on|left me|dumped|fired|laid off|lost my|lost the|lost our|losing|failed|fail|failing|rejected|accident|crash\\w*|stolen|robbed|broken|afraid|scared|terrified|crying|cried|cry|sad|upset|awful|terrible|horrible|worst|miserable|hopeless|exhausted|worried|stressed|in pain|hurts|miscarriage|bullied|abus\\w*|war|flood|fire|evicted|debt|miss (?:him|her|them|my)|bad (?:day|news|week|night|dream|time)|rough (?:day|week|night)|hard (?:day|week|time)|hate my(?:self)?|ate my|chewed|not (?:ok|okay|well|good|great|happy|fine)|no good|can't sleep|cannot sleep|goodbye forever");
const NOT=W("not|no|never|don't|didn't|doesn't|won't|wasn't|isn't|aren't|can't|couldn't|cannot|nobody|nothing|without|almost|nearly|but|if|unless|pretend|would|should|could|hope|wish|maybe");
const GOOD=W("i passed|we passed|i won|we won|i got the|got the job|got promoted|promotion|i got in|got accepted|got engaged|engaged|getting married|got married|we're pregnant|i'm pregnant|having a baby|graduated|finished my|i did it|we did it|it worked|good news|great news|best day|so happy|i'm happy|birthday is today|it's my birthday|bought a house|first prize|proud of myself");
const JOKE=W("joke|jokes|make me laugh|something funny|be funny|pun");
const HI=/^\W*(?:(?:hi|hey|hello|hola|yo|hiya|howdy|good (?:morning|evening|afternoon))\b[\s,!.]*(?:there|rosa|again|girl|you)?[\s,!.]*)(.*)$/i;
const YOU=W("you(?:'re| are| look| looked| seem| sound| smell)(?: (?:so|very|really|just|absolutely|too|such an?|an?|the))* (?:good|great|beautiful|pretty|gorgeous|lovely|stunning|hot|sexy|cute|amazing|wonderful|funny|smart|clever|sweet|kind|best|nice|fantastic|perfect|brilliant)|(?:love|like|adore) (?:you|your)|your (?:eyes|smile|hair|voice|laugh) (?:is|are)|miss you|nice (?:smile|hair|earrings|voice)");
const RUDE=W("you(?:'re| are)(?: (?:so|very|really|just|such|a|an|the))* (?:lousy|bad|terrible|awful|ugly|stupid|dumb|boring|slow|old|lazy|wrong|liar|cheat\\w*|loser|annoying|fake|weird|crazy|useless|silly)|you (?:suck|missed|lost|cheated|lie|lied|stink|can't (?:shoot|cook|sing|dance|drive))|i bet you|i can beat|better than you|making that up|shut up");
const DO=/^\W*(?:please |can you |could you |now |rosa,? |okay,? )*(?:stick|touch|puff|wink|blow|smile|laugh|frown|roll|raise|show|nod|shake|sing|dance|close|open|pout|growl|whisper|shout|scream|wave|look (?:up|down|left|right|at me)|do (?:a|an|your|the)|make a|give me a (?:smile|wink|kiss|laugh))\b/i;
const ASKS=/\?\s*$|^\W*(?:and |so |but |okay,? |then )*(?:who|what|when|where|why|how|which|whose|is|are|was|were|do|does|did|can|could|would|should|will|have|has|tell me|explain|describe|give me|name)\b/i;
export function kindOf(text){
  const q=String(text||'').replace(/[’]/g,"'").trim(),n=(q.match(/[\p{L}\p{N}']+/gu)||[]).length;if(!n)return null;
  if(BAD.test(q))return ASKS.test(q)&&!/\b(?:i|i'm|my|me|we|our)\b/i.test(q)?'neutral':RUDE.test(q)?'tease':/\bjoke/i.test(q)?'neutral':'bad';
  if(GOOD.test(q))return NOT.test(q)||/\?\s*$/.test(q)?'neutral':'good';
  if(JOKE.test(q))return NOT.test(q)?'neutral':'joke';
  if(RUDE.test(q))return NOT.test(q.replace(/can't/i,''))?'neutral':'tease';
  if(YOU.test(q))return NOT.test(q)||ASKS.test(q)?'neutral':'compliment';
  const hi=HI.exec(q);if(hi)return hi[1].replace(/\W/g,'')&&!/^(?:who are you|how are you|how's it going|what's up|nice to meet you)/i.test(hi[1])?kindOf(hi[1]):'greeting';
  if(DO.test(q))return'do';
  if(ASKS.test(q))return n>3?'question':'neutral';
  return'neutral'}
// the stock: fetched once she stands there, decoded, and never the same twice while others are left
export class Openers{
  constructor(){this.all=[];this.at={};this.past=[];this.took=[]}
  // how long after she began her last answers were ready (the middle of five): on a slow line she takes a longer reaction instead of falling silent
  waited(s){this.took.push(s);if(this.took.length>5)this.took.shift()}
  get need(){const t=[...this.took].sort((a,b)=>a-b);return t.length?t[t.length>>1]:3.2}
  async load(base,make,headers={}){const get=async n=>{const r=await fetch(base+n,{headers});if(!r.ok)throw Error(n);return r.json()},list=await get('index.json');this.all=list.filter(x=>x.dur<=4);for(const k of new Set(list.map(x=>x.kind))){const long=this.all.filter(x=>x.kind===k&&x.dur>=1.85);if(long.filter(x=>x.dur<=2.75).length>2)this.all=this.all.filter(x=>x.kind!==k||long.includes(x))}   // her answer is ready about two seconds after she begins: shorter ones left a hole of a second and a half (20 questions, 2 January 2027)
    
    const line=[...this.all].sort((a,b)=>this.rank(a)-this.rank(b));   // four at a time, those that fit anything first
    await Promise.all([1,2,3,4].map(async()=>{for(let x;x=line.shift();)try{const j=await get(x.id+'.json');this.at[x.id]=await make(j,x)}catch{}}))}
  rank(x){const k=['neutral','greeting','bad','question'].indexOf(x.kind);return(k<0?4:k)+(+x.id.split('-')[1]>2?9:0)}
  pick(text,rnd=Math.random){const k=ON&&kindOf(text);if(!k)return null;let pool=this.all.filter(x=>x.kind===k&&this.at[x.id]);if(!pool.length)pool=this.all.filter(x=>x.kind==='neutral'&&this.at[x.id]);if(!pool.length)return null;
    const n=this.need,slow=n>2.9,fit=pool.filter(x=>!x.dur||(slow?x.dur>=Math.min(2.95,n-.4):x.dur<=2.75));if(fit.length>1)pool=fit;
    const age=x=>{const i=this.past.lastIndexOf(x.id);return i<0?99:this.past.length-i},old=pool.filter(x=>age(x)>Math.min(pool.length-1,4)),x=(old.length?old:pool)[Math.floor(rnd()*(old.length||pool.length))];return x}
  // the answer is late: one more small word of hers, never the one she used last
  bridge(kind='bridge',rnd=Math.random){const last=this.past.findLast(i=>i.startsWith(kind)),pool=this.all.filter(x=>x.kind===kind&&this.at[x.id]&&x.id!==last);return pool[Math.floor(rnd()*pool.length)]||null}
  said(x){this.past.push(x.id);if(this.past.length>40)this.past.shift()}
}
