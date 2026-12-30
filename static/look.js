// What your face shows, read on this device: MediaPipe's face model (vendor/mediapipe, Apache-2.0) scores 52 small face movements; only one of the words below ever leaves, with your question.
export const LOOKS=['laughing','smiling','looking surprised','frowning','looking sad','scrunching their nose','puckering their lips','winking','closing their eyes','calm','out of view'];
// s: movement name to score, 0 to 1, or null when there is no face
export function read(s){if(!s)return'out of view';const g=n=>s[n]||0,two=n=>(g(n+'Left')+g(n+'Right'))/2,smile=two('mouthSmile'),jaw=g('jawOpen'),up=g('browInnerUp'),shut=[g('eyeBlinkLeft'),g('eyeBlinkRight')];
  if(Math.min(...shut)>.65)return'closing their eyes';if(Math.abs(shut[0]-shut[1])>.4&&Math.max(...shut)>.6)return'winking';if(smile>.4)return jaw>.25?'laughing':'smiling';if(two('noseSneer')>.4)return'scrunching their nose';
  if((up>.4||two('browOuterUp')>.5)&&(jaw>.2||two('eyeWide')>.35))return'looking surprised';if(two('mouthFrown')>.3||(smile<.15&&two('browDown')<.3&&(up>.5||(up>.2&&two('mouthStretch')>.3))))return'looking sad';if(two('browDown')>.45)return'frowning';if(g('mouthPucker')>.75)return'puckering their lips';return'calm'}
// a word changes only when three readings in a row agree, so a blink is not "closing their eyes"
export const steady=()=>{let now='',next='',n=0;return w=>{n=w===next?n+1:1;next=w;if(n>=3||!now)now=w;return now}};
export class Look{
  static async open(){const at=f=>new URL('./vendor/mediapipe/'+f+'?v=1.5.0',import.meta.url).href,{FaceLandmarker}=await import('./vendor/mediapipe/vision_bundle.mjs'),files={wasmLoaderPath:at('vision_wasm_internal.js'),wasmBinaryPath:at('vision_wasm_internal.wasm')};
    const make=delegate=>FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:at('face_landmarker.task'),delegate},runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true}),l=new Look();l.f=await make('GPU').catch(()=>make('CPU'));return l}
  // about six times a second; slower on a slow device, so that she keeps moving smoothly
  start(pic,tell){this.stop();const keep=steady(),soft={};let seen=false;const step=()=>{const z=performance.now();let ms=0;if(!document.hidden&&(pic.naturalWidth||pic.videoWidth)){try{const c=this.f.detectForVideo(pic,z).faceBlendshapes?.[0]?.categories;if(c)for(const x of c)soft[x.categoryName]=seen?soft[x.categoryName]*.5+x.score*.5:x.score;seen=!!c;this.raw=c?soft:null;this.word=keep(read(this.raw));tell(this.word)}catch(e){console.warn('face reading stopped',e);this.word='';tell('');return}ms=this.ms=performance.now()-z}this.t=setTimeout(step,Math.max(160,ms*5))};step()}
  stop(){clearTimeout(this.t);this.word=''}
}
