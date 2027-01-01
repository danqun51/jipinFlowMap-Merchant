// 非音乐音效，用噪声、金属碰撞和计时器提示模拟开场音效。默认开启，跟随开场播放速度。
(()=>{
'use strict';
const lengths={jab:.89,hook:1.02,impact:1.95,wind:1.28,burst:1.65,bell:1.55,tick:.48,signal:.84};
const cache=new Map();
// 本地三段单声道拟音，WAV 24 kHz，16 位 PCM。离线和慢网时仍有轻量回退。
const strikes=['jab','hook','impact'];
let loading;
function prepare(){
  if(!loading)loading=fetch('assets/sfx/beauty-strikes.wav?v=1220')
    .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
    .then(buffer=>{
      const view=new DataView(buffer);
      if(view.getUint32(0)!==0x52494646 || view.getUint32(24,true)!==24000 ||
          view.getUint16(22,true)!==1 || view.getUint16(34,true)!==16 ||
          view.getUint32(36)!==0x64617461 || buffer.byteLength!==44+3860*48)throw Error();
      let pos=44;
      for(const kind of strikes){
        const pcm=new Float32Array(Math.round(24000*lengths[kind]));
        for(let i=0;i<pcm.length;i++,pos+=2)pcm[i]=view.getInt16(pos,true)/32768;
        cache.set(kind,pcm);
      }
      return true;
    }).catch(()=>false);
  return loading;
}
function samples(kind){
  if(cache.has(kind))return cache.get(kind);
  const hz=24000, data=new Float32Array(Math.round(hz*lengths[kind]));
  let seed=137;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  // 两级低通相减，生成不同宽度的噪声带。
  function noise(start,duration,lo,hi,amplitude,attack,decay,swell=false){
    const k=1-Math.exp(-2*Math.PI*hi/hz), j=1-Math.exp(-2*Math.PI*lo/hz);
    const offset=Math.round(hz*start),n=Math.min(data.length-offset,Math.round(duration*hz));
    let upper=0,edge=0,lower=0;
    for(let i=0;i<n;i++){
      const t=i/hz,u=i/n;
      edge+=k*(2*rand()-1-edge);
      upper+=k*(edge-upper);lower+=j*(upper-lower);
      const env=Math.min(1,t/attack)*Math.exp(-t*decay)*Math.min(1,(1-u)*10);
      data[offset+i]+=(upper-lower)*amplitude*env*(swell?Math.sin(Math.PI*u)**2:1);
    }
  }
  if(strikes.includes(kind)){
    // 资源暂时不可用时，发力点仍与实录一致。
    const force=1+strikes.indexOf(kind)*.22;
    noise(.05,.22,210,1850,.62,.02,2,true);
    noise(.248,.07,460,6400,1.45*force,.001,63);
    noise(.25,.22,110,630,2.5*force,.002,15);
    noise(.27,.52,50,390,1.6*force,.006,10);
  }else if(kind==='tick'||kind==='signal'){
    // 电子计时器的短鸣与到时长鸣，窄脉冲门控产生蜂鸣器质感。
    const end=kind==='signal',duration=end?.56:.18;
    noise(0,.024,900,6200,.064,.002,120);
    for(let i=0;i<data.length;i++){
      const t=i/hz;
      const phase=2*Math.PI*((end?1670:1190)*t+1.8*(1-Math.exp(-t*72)));
      const tone=Math.sin(phase)+.16*Math.sin(2*phase)+.055*Math.sin(3*phase);
      const gate=end?.68+.32*Math.tanh(4*Math.cos(2*Math.PI*t*12)):1;
      const edge=Math.min(1,t/.005)*Math.exp(-Math.max(0,t-duration)*22);
      data[i]=data[i]+tone*gate*edge*.135*Math.exp(-t*1.35);
    }
  }else if(kind==='bell'){
    // 一次金属碰击，瞬态之后是不规则的壳体共振。
    noise(0,.04,1900,7500,.14,.001,120);
    for(const [freq,amp,fall] of [[1393,.26,3.8],[2157,.12,4.6],[2983,.09,6.7],[4471,.045,11],[5713,.032,20]]){
      for(let i=0;i<data.length;i++){
        const t=i/hz;
        data[i]+=amp*Math.sin(2*Math.PI*freq*t)*Math.min(1,440*t)*Math.exp(-fall*t)*Math.min(1,(data.length-i)/1200);
      }
    }
  }else if(kind==='wind'){
    noise(0,1.28,115,1020,.65,.02,.4,true);
    noise(.23,.97,670,3600,.15,.02,.5,true);
    noise(.76,.32,180,1700,.29,.01,4,true);
  }else{
    for(const t of [0,.47,.88]){
      noise(t,.65,63,285,1.4,.009,6);
      for(let k=0;k<22;k++)noise(t+.05+rand()*.43,.1,800,6100,.08*rand(),.002,45);
    }
  }
  const delay=kind==='tick'||kind==='signal'?2320:4900;
  const echoing=!['bell',...strikes].includes(kind);
  for(let i=0;i<data.length;i++){
    const echo=echoing && i>=delay?data[i-delay]*.16:0;
    data[i]=.8*Math.tanh(data[i]+echo);
  }
  cache.set(kind,data);return data;
}
function play(ctx,kind,offset=0,rate=1){
  if(!ctx||ctx.state!=='running'||offset>=lengths[kind])return;
  const pcm=samples(kind);
  const buffer=ctx.createBuffer(1,pcm.length,24000);
  buffer.getChannelData(0).set(pcm);
  const src=ctx.createBufferSource();src.buffer=buffer;src.playbackRate.value=rate;
  const volume=ctx.createGain();
  volume.gain.value=0;
  volume.gain.linearRampToValueAtTime(.89,ctx.currentTime+.006);
  src.connect(volume).connect(ctx.destination);
  src.start(0,offset);
}
window.BeautyImpact={prepare,play,samples,lengths};
})();
