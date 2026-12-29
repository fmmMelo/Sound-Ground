'use strict';
const rate = 48000;
const clamp = (x, a=0, b=1) => Math.max(a, Math.min(b,x));
const ctx = new AudioContext({sampleRate:rate});
const cache = new Map();
function bytes64(data) {
  const raw=atob(data), bytes=new Uint8Array(raw.length);
  for(let i=0;i<bytes.length;i++) bytes[i]=raw.charCodeAt(i);
  return bytes.buffer;
}
async function decode(key) {
  if(!cache.has(key)) cache.set(key, await ctx.decodeAudioData(bytes64(window.soundBank[key])));
  return cache.get(key);
}
function at(path,u) {
  const t=clamp(u)*(path.length-1), i=Math.floor(t), a=path[i], b=path[i+1]||a;
  return [a[0]+(b[0]-a[0])*(t-i),a[1]+(b[1]-a[1])*(t-i)];
}
const distance = xy => Math.hypot(...xy);
function lengthOf(layer,s) {
  const ratio=layer.ratio*2**(s.pitch/12)*(s.motion?s.speed*2**((50-s.size)/100):1);
  return Math.ceil(cache.get(layer.key).length/ratio);
}
function mixLength(s) {
  return Math.max(0,...s.layers.filter(l=>!l.muted && l.level>0).map(l=>lengthOf(l,s)));
}
// Traverse the same drawn path in both channels. Remove endpoint drift from
// the Doppler warp to keep the transient and the end of each layer intact.
function spatial(s,n) {
  const path=s.path, count=1024, r0=distance(path[0]),r1=distance(path[path.length-1]);
  const pan=[],gain=[],cut=[],warp=[];
  let sum=0, prev=r0;
  for(let i=0;i<=count;i++){
    const u=i/count, xy=at(path,u), r=distance(xy), d=s.distance*.01;
    const velocity=(r-prev)*count-(r1-r0);
    if(i) sum+=1-clamp(s.doppler*.0015*velocity,-.7,.7);
    prev=r;
    warp.push(sum);
    pan.push(s.motion?clamp(xy[0]/(1+.5*d),-.96,.96):0);
    gain.push(s.motion?1/(1+.85*r+1.6*d):1);
    cut.push(s.motion?clamp(1-.35*r-.5*d+.3*Math.min(0,xy[1]),.06,1):1);
  }
  for(let i=0;i<=count;i++) warp[i]=s.motion?warp[i]/sum:i/count;
  const table=[pan,gain,cut,warp].map(()=>new Float32Array(n));
  [pan,gain,cut,warp].forEach((values,j)=>{
    for(let i=0;i<n;i++) {
      const f=i*count/n,k=Math.floor(f);
      table[j][i]=values[k]+(values[k+1]-values[k])*(f-k);
    }
  });
  return table;
}
async function render(s) {
  const n=mixLength(s);
  if(!n) throw Error('Enable at least one layer.');
  if(n>rate*90) throw Error('Shorten your clip or increase speed (90 s max).');
  const tail=s.echo||s.space?rate*2:0;
  const offline=new OfflineAudioContext(2,n+tail,rate);
  const dry=offline.createBuffer(2,n,rate);
  const left=dry.getChannelData(0), right=dry.getChannelData(1);
  const [pan,gain,cut,warp]=spatial(s,n);
  for(const layer of s.layers){
    if(layer.muted || !layer.level) continue;
    const src=cache.get(layer.key),len=lengthOf(layer,s);
    for(let c=0;c<2;c++){
      const ch=src.getChannelData(Math.min(c,src.numberOfChannels-1)),dst=c?right:left;
      const reversed=s.reverse!==!!layer.reverse;
      for(let i=0;i<len;i++){
        let index=warp[Math.min(n-1,Math.floor(i*n/len))]*(ch.length-1);
        if(reversed) index=ch.length-1-index;
        const a=Math.floor(index);
        dst[i]+=layer.level*.01*(ch[a]+((a+1<ch.length?ch[a+1]:ch[a])-ch[a])*(index-a));
      }
    }
  }
  let l=0,r=0;
  for(let i=0;i<n;i++){
    const volume=gain[i]*Math.min(1,i/(rate*s.attack*.001+1),(n-i-1)/(rate*s.release*.001+1));
    const side=(left[i]-right[i])*(s.width-100)*.005;
    l+=cut[i]*(left[i]+side-l);
    r+=cut[i]*(right[i]-side-r);
    left[i]=l*volume*Math.sqrt(1-pan[i]);
    right[i]=r*volume*Math.sqrt(1+pan[i]);
  }
  const src=offline.createBufferSource(); src.buffer=dry;
  const shelf=offline.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=1500;shelf.gain.value=s.tone*.15;
  const hp=offline.createBiquadFilter();hp.type='highpass';hp.frequency.value=s.low;
  const lp=offline.createBiquadFilter();lp.type='lowpass';lp.frequency.value=s.high;
  const drive=offline.createWaveShaper();
  if(s.drive) drive.curve=Float32Array.from({length:2049},(_,i)=>Math.tanh((i/1024-1)*(1+s.drive*.055)));
  src.connect(shelf).connect(hp).connect(lp).connect(drive).connect(offline.destination);
  function delay(seconds,level,feedback) {
    const d=offline.createDelay(), wet=offline.createGain(),fb=offline.createGain();
    d.delayTime.value=seconds; wet.gain.value=level; fb.gain.value=feedback;
    drive.connect(d).connect(wet).connect(offline.destination);
    d.connect(fb).connect(d);
  }
  if(s.echo) delay(.23,s.echo*.008,.34);
  if(s.space) [.0297,.0371,.0411,.0437,.053].forEach(t=>delay(t,s.space*.002,.76));
  src.start();
  const audio=await offline.startRendering();
  let peak=.000001;
  for(let c=0;c<2;c++) for(const x of audio.getChannelData(c)) peak=Math.max(peak,Math.abs(x));
  const level=Math.min(10**(s.output/20),.98/peak);
  for(let c=0;c<2;c++){
    const ch=audio.getChannelData(c);
    for(let i=0;i<ch.length;i++) ch[i]*=level;
  }
  return audio;
}
function wav(audio) {
  const size=audio.length*6, data=new ArrayBuffer(44+size), view=new DataView(data);
  let offset=0;
  function text(x){ for(const c of x) view.setUint8(offset++,c.charCodeAt(0)); }
  function put(x,n=4){ for(let i=0;i<n;i++){view.setUint8(offset++,x&255);x>>=8;} }
  text('RIFF'); put(36+size); text('WAVEfmt '); put(16);put(1,2);put(2,2);
  put(rate);put(6*rate);put(6,2);put(24,2);text('data');put(size);
  const l=audio.getChannelData(0),r=audio.getChannelData(1);
  for(let i=0;i<l.length;i++) {put(Math.round(clamp(l[i],-1,1)*8388607),3);put(Math.round(clamp(r[i],-1,1)*8388607),3);}
  return new Uint8Array(data);
}
