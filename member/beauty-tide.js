/* 最惠变美 · 水光。所有坐标以 800 宽为基准，水面与球心共享同一投影。 */
(() => {
'use strict';
const TAU=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(x,1));
function ramp(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
function surface(w,h,options){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d',options);
}
function stops(g,list){
  for(const [p,color] of list)g.addColorStop(p,color);
  return g;
}
function wash(c,x,y,w,h,list,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
  c.fillStyle=stops(c.createRadialGradient(0,0,0,0,0,1),list);
  c.fillRect(-1,-1,2,2);c.restore();
}
const ice=[[0,'#f4ffff'],[.09,'#bff6ffdc'],[.32,'#6ed8ff66'],[1,'#3c8fff00']];
const opal=[[0,'#fffbe7'],[.13,'#fff0cabf'],[.43,'#ffbb8f40'],[1,'#ff9b9000']];

// 球面的内外反光和弯曲的高光带在离屏只绘制一次。
function lens(){
  const c=surface(640,640);
  c.translate(320,320);c.beginPath();c.arc(0,0,296,0,TAU);c.clip();
  wash(c,0,0,296,296,[[0,'#030c180d'],[.54,'#04162f19'],[.78,'#1b4e6a28'],[.9,'#73d7ff38'],
    [.964,'#c1f0ff77'],[.979,'#3e6b9260'],[.99,'#8fe3ff57'],[1,'#f5ffffbc']]);
  c.globalCompositeOperation='lighter';
  wash(c,-137,-218,191,62,[[0,'#d0faff6e'],[.6,'#89c5ff32'],[1,'#478fee00']],-.55);
  wash(c,144,212,169,66,[[0,'#ffd5a92e'],[1,'#ffd1a300']],-.56);
  function crescent(start,length,r,width,alpha,color){
    c.save();c.rotate(start);
    // 不对称弧面，边缘保留细小色散。
    const path=new Path2D();
    path.arc(0,0,r,-length,length);
    path.bezierCurveTo(r-width*.35,r*.29,r-width*.35,-r*.29,r*Math.cos(length),-r*Math.sin(length));
    c.clip(path);
    const g=c.createRadialGradient(0,0,r-width,0,0,r);
    g.addColorStop(0,color+'00');g.addColorStop(.8,color+'90');g.addColorStop(1,color+'ff');
    c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(-300,-300,600,600);
    c.restore();
  }
  crescent(3.98,.95,293,44,.28,'#76ddff');
  crescent(4.08,.44,278,14,.7,'#e0faff');
  crescent(4.04,.33,281,6,.68,'#ffffff');
  crescent(4.11,.31,265,8,.3,'#7dc9ff');
  crescent(5.74,.45,290,13,.42,'#ffdec5');
  crescent(5.69,.18,283,6,.71,'#fffff5');
  crescent(.93,.79,293,18,.53,'#ffb499');
  crescent(1.57,.68,292,36,.62,'#a2e2ff');
  crescent(1.66,.42,279,11,.59,'#f4ffff');
  crescent(2.87,.28,289,7,.73,'#faffff');
  c.strokeStyle='#eaf9ffac';c.lineWidth=1.3;c.beginPath();c.arc(0,0,294,0,TAU);c.stroke();
  return c.canvas;
}

// 预采样海面法线。两层不同方向的波纹在远处压缩，靠近镜头时逐渐拉开。
function water(){
  const w=400,h=222,ctx=surface(w,h);
  const frame=ctx.createImageData(w,h);
  let seed=47;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const grid=Float32Array.from({length:65536},()=>rand()*2-1);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),a=ramp(0,1,x-i),b=ramp(0,1,y-j);
    const p=(i&255),q=((i+1)&255),m=(j&255)*256,n=((j+1)&255)*256;
    return (grid[p+m]*(1-a)+grid[q+m]*a)*(1-b)+(grid[p+n]*(1-a)+grid[q+n]*a)*b;
  }
  const table=new Float32Array(512*512);
  const wave=(x,y)=>noise(x/40,y/8)*.54+noise(x/16,y/4)*.29+noise(x/6,y/2)*.17;
  function rowWave(x,y){
    const blend=ramp(435,512,x);
    return (1-blend)*wave(x,y)+(blend?blend*wave(x-512,y):0);
  }
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const blend=ramp(462,512,y);
    table[x+512*y]=(1-blend)*rowWave(x,y)+(blend?blend*rowWave(x,y-512):0);
  }
  const rows=Array.from({length:h},(_,y)=>{
    const z=y/h;
    return {v:Math.floor(208*Math.log(1+z*7)),scale:.64/(.23+z),
      fade:ramp(0,24,y)*(1-ramp(.47,1,z)),z};
  });
  let previous=-1;
  return function draw(c,t,energy,dawn){
    const tick=Math.floor(t*30);
    if(previous!==tick){
      previous=tick;
      let k=0;
      for(let y=0;y<h;y++){
        const {v,scale,fade,z}=rows[y];
        const phase=(t*14+v),row=Math.floor(phase),f=phase-row;
        const l=(row&511)*512,m=((row+1)&511)*512;
        const n=((v*2-Math.floor(t*9))&511)*512;
        for(let x=-w/2;x<w/2;x++){
          const i=Math.floor(scale*x+256)&511;
          const swell=table[l+i]*(1-f)+table[m+i]*f+.38*table[n+((i*2+tick/3)&511)];
          const d=Math.abs(x+swell*32);
          const column=1/(1+(d*d)/(480+2320*z));
          const spec=Math.max(0,.34+swell);
          const light=spec*spec*(.07+.97*column+.18/(1+((d-135)/17)**2));
          const reflection=(.14+.28*column+light*1.64)*(.92+energy);
          // 揭价时暖色沿水面铺开，保留两边原有的蓝调。
          const gold=dawn*column;
          frame.data[k++]=11+reflection*(128+gold*208);
          frame.data[k++]=30+reflection*(196+gold*50);
          frame.data[k++]=48+reflection*(232-gold*88);
          // 水面只叠加微弱的反光，保留照片的色彩和细节。
          frame.data[k++]=255*fade*(.045+.11*spec);
        }
      }
      ctx.putImageData(frame,0,0);
    }
    c.drawImage(ctx.canvas,0,715,800,444);
  };
}
// 以花心为原点。把叶脉和金边烘到透明画布，播放时仅转动各层花瓣。
function petal(width,height,warm){
  const ctx=surface(width,height),w=width,h=height;
  const color=warm?'#ffdf9d':'#95eaff';
  const outline=new Path2D();
  outline.moveTo(w*.5,h);
  outline.bezierCurveTo(w*.4,h*.85,-w*.39,h*.54,w*.5,1);
  outline.bezierCurveTo(w*1.39,h*.54,w*.6,h*.85,w*.5,h);
  ctx.clip(outline);
  ctx.fillStyle=stops(ctx.createLinearGradient(0,0,w,0),[
    [0,color+'ae'],[.1,warm?'#c18062a0':'#38789bb3'],[.28,'#163851ad'],[.62,'#0a2940e8'],[.85,'#316080b0'],[1,color+'ed']]);
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle=stops(ctx.createLinearGradient(0,0,0,h),[
    [0,'#ffefd3ed'],[.07,color+'4c'],[.24,'#19415a00'],[.62,'#00132c51'],[1,color+'be']]);
  ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  for(let i=-42;i<=42;i++){
    const a=i/42;
    ctx.strokeStyle=color;ctx.globalAlpha=.025+.18*Math.pow(Math.abs(a),7)+.06*Math.pow(Math.sin(i*1.62),6);
    ctx.lineWidth=i%6===0?1.8:.9;
    ctx.beginPath();ctx.moveTo(w*.5,h);
    ctx.bezierCurveTo(w*(.5+.1*a),h*.85,w*(.5+.89*a),h*.54,w*.5,1);ctx.stroke();
  }
  ctx.globalAlpha=.7;
  ctx.strokeStyle=stops(ctx.createLinearGradient(0,0,0,h),[[0,'#fff8e1'],[.3,color],[.58,'#7ac7ec41'],[1,'#ffe7b4']]);
  ctx.lineWidth=4;ctx.stroke(outline);
  ctx.globalAlpha=.55;
  wash(ctx,w*.5,0,w*.24,h*.18,opal);
  return ctx.canvas;
}
function ingot(){
  const gold=surface(128,96);
  const rim=stops(gold.createLinearGradient(0,20,0,87),[[0,'#fff7c2'],[.3,'#ef962c'],[.48,'#ffdd64'],[.76,'#cd6715'],[1,'#ffc153']]);
  gold.fillStyle=rim;
  gold.beginPath();gold.moveTo(5,23);gold.quadraticCurveTo(64,67,123,23);
  gold.bezierCurveTo(120,52,103,59,98,78);gold.quadraticCurveTo(64,94,30,78);
  gold.bezierCurveTo(24,59,8,52,5,23);gold.fill();
  gold.beginPath();gold.ellipse(64,31,59,16,0,0,TAU);
  gold.fillStyle='#91430c';gold.fill();
  gold.strokeStyle='#ffe598';gold.lineWidth=4;gold.stroke();
  gold.beginPath();gold.ellipse(64,27,31,22,0,0,TAU);
  gold.fillStyle=stops(gold.createRadialGradient(54,13,1,64,29,32),
    [[0,'#ffffe8'],[.3,'#ffec95'],[.84,'#e5971b'],[1,'#91451c']]);gold.fill();
  wash(gold,46,60,12,23,opal,-.37);
  return gold.canvas;
}
function make(canvas,finalLabel=''){
  const c=canvas.getContext('2d');
  if(!c)return null;
  const glass=lens(),sea=water();
  const light=surface(256,256),warm=surface(128,128);
  wash(light,128,128,128,128,ice);
  wash(warm,64,64,64,64,opal);
  let cold=false;
  function glow(x,y,w,h,alpha=1,gold=false){
    if(alpha<=0||w<.1||h<.1)return;
    c.globalAlpha=clamp(alpha);c.drawImage(gold&&!cold?warm.canvas:light.canvas,x-w,y-h,w*2,h*2);
  }
  function glint(x,y,s,a,gold=false){
    glow(x,y,s,s,a*.62,gold);
    glow(x,y,s*1.4,s*.04,a,gold);
    glow(x,y,s*.046,s*.77,a*.95,gold);
    glow(x,y,s*.12,s*.12,a);
  }
  function sphere(x,y,r,rot,alpha){
    c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha=alpha;
    c.drawImage(glass,-r*1.081,-r*1.081,r*2.162,r*2.162);
    c.restore();
  }
  let seed=731;
  const random=()=>(seed=seed*16807%2147483647)/2147483647;
  const dust=Array.from({length:115},()=>({x:random()*800,y:random()*1130,r:random()**4*4+.65,p:random()*TAU}));
  // 金色精华落入光幕，衔接下一次换价。
  function serum(dt,y,r){
    if(dt<-.68||dt>=0)return;
    const u=clamp(1+dt/.68),top=y-r;
    const cy=top-102*(1-u*u)-17;
    const alpha=ramp(0,.25,u);
    c.save();c.translate(400,cy);c.scale(1.13,1.03+.21*u);
    glow(0,-16,45,75,.39*alpha,true);
    c.globalCompositeOperation='source-over';
    c.globalAlpha=alpha;
    c.beginPath();c.moveTo(0,-49);
    c.bezierCurveTo(5,-22,21,-14,21,1);
    c.bezierCurveTo(21,29,-21,29,-21,1);
    c.bezierCurveTo(-21,-14,-5,-22,0,-49);
    c.fillStyle=stops(c.createLinearGradient(-21,0,21,0),[[0,'#fff6dc'],[.23,'#ffdc9fbe'],[.53,'#b975334a'],[.83,'#ffd8a788'],[1,'#fffde1']]);
    c.fill();c.strokeStyle='#ffe4b8';c.lineWidth=1.35;c.stroke();
    c.globalCompositeOperation='lighter';glint(-9,-7,21,alpha,true);
    glow(3,14,12,4,alpha,true);
    c.restore();
  }

  // 先将成交价栅格化一次，按水波逐行偏移，倒影比正文慢半拍。
  const mirror=surface(800,220);
  const value=finalLabel;
  const em=Math.min(123,752/Math.max(3,value.length));
  mirror.font=em+'px "Beauty Brush",serif';
  mirror.translate(400,10);mirror.scale(1,-1);
  mirror.textAlign='center';mirror.fillStyle='#ffe1b0';
  mirror.fillText(value,20,0,614);
  function reflection(t,age){
    const alpha=ramp(.4,1.05,age)*(1-ramp(2,2.48,age));
    if(alpha<=0)return;
    for(let i=0;i<150;i+=3){
      const phase=i*.32+Math.sin(i*4.9-t*4)*.65;
      const shift=(4+i*.16)*Math.sin(phase+t*4);
      c.globalAlpha=alpha*(1-i/150)*(.24+.16*Math.cos(phase*2+t*5));
      c.drawImage(mirror.canvas,0,10+i*1.22,800,4,shift,834+i,800,3);
    }
  }

  // 两侧薄薄的水幕向外翻卷，在水线留下香槟色的反光。
  function bloom(age,reveal){
    if(age<0||!reveal)return;
    const lift=ramp(0,.7,age), fall=ramp(.7,2.5,age);
    const h=lift*(1-.45*fall),spread=lift+fall*.21;
    const fade=reveal*(1-.62*fall);
    glow(400,817,392,26,.65*fade,true);
    for(const side of [-1,1]){
      c.save();c.translate(400,818);c.scale(side,1);
      const edge=294+spread*113;
      const grad=stops(c.createLinearGradient(0,0,0,-h*630),[[0,'#fffaf010'],[.16,'#ffeabecc'],[.53,'#ffc891ee'],[.72,'#ffeac599'],[1,'#ffefd400']]);
      c.strokeStyle=grad;
      for(let i=0;i<40;i++){
        const q=i/39;
        const curl=Math.sin(2.8*q+age*2+side*.7);
        const crest=h*(340+q*104+side*35+curl*42);
        const stripe=Math.cos(q*11+age*2);
        c.globalAlpha=fade*(i===0||i===39 ? .87 : .115+.21*stripe**8);
        c.lineWidth=i===0?2:1.7;
        c.beginPath();
        c.moveTo(44,0);
        c.bezierCurveTo(170,-h*(14+q*37),edge-48-q*76,-crest*.22,edge-37-q*39,-crest*.64);
        c.bezierCurveTo(edge-8-q*7,-crest*1.08,edge-145+q*135,-crest*.95,edge+80,-crest*1.64);
        c.stroke();
      }
      for(let i=0;i<27;i++){
        const k=(i*.618034)%1;
        const t=(age-.05-k*.34)/(1.14+k*.65);
        if(t<0||t>1)continue;
        const x=135+160*k+t*145;
        const y=-(250+240*k+Math.cos(i*3+side)*85)*4*t*(1-t);
        const size=1.4+(i*13%17)*.37;
        const a=fade*Math.sin(t*Math.PI);
        glow(x,y,size*2,size*2,a,true);
        if(i%7===0)glint(x,y,size*6,a,true);
      }
      glow(edge-74,-h*172,62,h*196,fade*.47,true);
      glow(edge-55,-h*302,54,h*160,fade*.24,true);
      glint(edge-60,-h*(197+side*53+71*age),63,fade*.76,true);
      c.restore();
    }
  }
  function ripple(age,intensity){
    if(age<0||age>2.9)return;
    for(let i=0;i<5;i++){
      const a=age-i*.082;
      if(a<=0)continue;
      const r=385*(1-Math.exp(-a*1.38));
      const fade=ramp(0,.11,a)*(1-ramp(.15,2.36,a))*intensity/(1+i*.45);
      c.beginPath();c.ellipse(400,817,r,r*.18,0,0,TAU);
      c.globalAlpha=fade*.73;c.lineWidth=i?1.4:2.6;c.strokeStyle='#b5f4ff';c.stroke();
      glow(400-r*.71,817+r*.127,45,3.6,fade);
      glow(400+r*.55,817-r*.15,54,2.5,fade,true);
    }
  }
  // 光沿水滴的下缘滑行，进入数字范围时几乎凝住，最后带走碎光。
  function sweep(u,t){
    const a=ramp(0,.13,u)*(1-ramp(1.12,1.44,u));
    if(!a)return;
    const x=u<.34?-85+420*u/.34:u<1?335+130*(u-.34):420.8+520*((u-1)/.4)**1.5;
    const burst=Math.exp(-(((u-1)/.076)**2));
    const height=yy=>535-39*((yy-400)/410)**2;
    const y=height(x);
    const grad=stops(c.createLinearGradient(x-664,0,x+5,0),[[0,'#4466ff00'],[.32,'#52a6ff50'],[.73,'#a9ffffbf'],[1,'#ffffff']]);
    c.strokeStyle=grad;
    for(let j=0;j<27;j++){
      const phase=(j-13)/13;
      c.globalAlpha=a*(j===13?.98:.24);
      c.lineWidth=j===13?3.2:1.05;
      c.beginPath();
      for(let k=0;k<=50;k++){
        const v=k/50,px=x-670*v;
        const amp=phase*(v*(186+65*Math.sin(t*2))+Math.sin(v*5)*32);
        c.lineTo(px,height(px)+amp*Math.sin(v*5+phase+2.1*t));
      }
      c.stroke();
    }
    glow(x,y,295+burst*490,96+burst*390,(.72+.28*burst)*a);
    glow(x,y,530,8+burst*18,a);
    glow(x,y,57+burst*217,47+burst*165,a);
    glow(x,y,114+burst*70,25+burst*94,a);
    glint(x,y,66+burst*100,a);
    glow(x,y,3,170+burst*240,.58*a);
    for(let j=0;j<45;j++){
      const v=(j*.017+u*.92)%1;
      const px=x-420*v;
      glow(px,height(px)+Math.sin(j*7)*v*104,2.8,2.8,a*(1-v),j%4===0);
    }
    glow(400+(x-400)*.76,830,220,17,a*.72);
  }
  const petals=[petal(432,620,false),petal(367,530,false),petal(310,436,true)];
  const backdrop=surface(800,884);
  // 低分辨率光幕只承载花瓣或镜片。背景照片和原生文字始终在独立的层上。
  const haze=surface(37,41),soft=surface(240,265);
  // 36 帧共用一张透明度图。DOM 用同一格作遮罩，画布只裁对应的那一格。
  // 坐标从主体方形的左上角起算，画布比主体向上多出 140 像素。
  const side=100,steps=36;
  const texture=surface(side,side*(steps+1));
  const timing=new Float32Array(side*side);
  const grains=[];
  const noise=Float32Array.from({length:16384},random);
  function field(x,y){
    const i=Math.floor(x),j=Math.floor(y);
    const a=ramp(0,1,x-i),b=ramp(0,1,y-j);
    const row=k=>noise[(i&127)+128*(k&127)]*(1-a)+noise[((i+1)&127)+128*(k&127)]*a;
    return row(j)*(1-b)+row(j+1)*b;
  }
  function makeMask(){
    const buf=texture.createImageData(side,texture.canvas.height);
    for(let i=0;i<timing.length;i++){
      const x=i%side,y=Math.floor(i/side);
      const drift=.23*field(x*.16,y*.16)+.29*field(x*.46,y*.46)+.48*noise[i];
      const at=timing[i]=.05+.46*clamp(1.38*drift-.19);
      for(let n=0;n<=steps;n++){
        buf.data[(n*timing.length+i)*4+3]=255*ramp(-.08,.045,at-n/steps);
      }
    }
    texture.putImageData(buf,0,0);
    canvas.parentElement.style.setProperty('--dust-map','url("'+texture.canvas.toDataURL()+'")');
    canvas.parentElement.style.setProperty('--map-height',100*(steps+1)+'%');
  }
  makeMask();
  function shard(x,y){
    const i=Math.min(side-1,Math.max(0,Math.floor(x*side/800)));
    const j=Math.min(side-1,Math.max(0,Math.floor((y-140)*side/800)));
    const at=timing[j*side+i];
    return {x,y,at,life:1-at};
  }
  function lightCurve(age,progress){
    // 最后几帧统一收光，防止迟发的碎片停留在下一次揭价的区域。
    return ramp(0,.18,age)*(1-ramp(.22,1,age))*(1-ramp(.85,.98,progress));
  }
  function sampleFrame(){
    const sample=surface(200,221);
    sample.drawImage(backdrop.canvas,0,0,200,221);
    const pixels=sample.getImageData(0,0,200,221).data;
    for(let i=0;i<200*221;i++){
      const x=i%200,y=Math.floor(i/200),dx=(x-100)/89,dy=(y-132)/77;
      const d=Math.hypot(dx,dy);
      if(d<.43 || pixels[4*i+3]<14 || random()>(d>.74 ? .21 : .072))continue;
      const k=random();
      grains.push({...shard(x*4,y*4),angle:random()*TAU,dx:dx*(30+random()*97),
        dy:dy*59-30-random()*96,size:1.6+7*k**4,gold:random()<.18});
    }
  }
  function disperse(u,strength){
    if(!grains.length)sampleFrame();
    soft.globalCompositeOperation='destination-in';
    soft.drawImage(texture.canvas,0,Math.round(u*steps)*side,side,side,0,140*265/884,240,800*265/884);
    soft.globalCompositeOperation='source-over';
    c.save();
    c.globalCompositeOperation='lighter';
    for(const g of grains){
      const age=(u-g.at)/g.life;
      if(age<=0||age>=1)continue;
      const a=g.angle,phase=age*5+a;
      const x=g.x+age*g.dx+Math.sin(phase)*age*38;
      const y=g.y+age*g.dy+Math.cos(phase*.8)*age*29;
      const sparkle=lightCurve(age,u);
      const size=g.size*(1-.6*age);
      const edge=Math.max(Math.abs(x-400)/290,Math.abs(y-534)/182);
      const alpha=sparkle*strength*ramp(.63,1.04,edge)*(.34+.47*Math.sin(phase*2)**2);
      if(alpha<.018)continue;
      if(g.size>6.5)glow(x,y,20,15,alpha*.62,g.gold);
      c.globalAlpha=alpha;
      c.fillStyle=g.gold?'#ffd797':'#dcf8ff';
      if(size<3.3)c.fillRect(x,y,size,size);
      else{
        const w=size*Math.cos(phase),h=size*Math.sin(phase);
        c.beginPath();c.moveTo(x-w,y-h);c.lineTo(x+h*.66,y-w*.66);c.lineTo(x+w,y+h);c.fill();
      }
    }
    c.restore();
  }
  function veil(progress,opacity,hold){
    // 两次缩放柔化边缘，保持很低的框体不透明度。无需 WebView 支持 Canvas 滤镜。
    haze.clearRect(0,0,37,41);
    haze.drawImage(backdrop.canvas,0,0,37,41);
    soft.clearRect(0,0,240,265);
    soft.drawImage(haze.canvas,0,0,240,265);
    if(progress>0&&progress<1)disperse(progress,opacity);
    if(!hold)return;
    c.save();
    c.globalCompositeOperation='source-over';
    c.globalAlpha=opacity*hold*.23;
    c.drawImage(soft.canvas,0,0,800,884);
    c.restore();
  }

  function flower(t,open,pulse){
    const f=backdrop;
    f.clearRect(0,0,800,884);
    const baseY=812+7*Math.sin(t*1.45);
    function leaf(n,angle,scale,opacity){
      const pet=petals[n];
      f.save();f.translate(400,baseY);f.rotate(angle);
      f.scale(scale*(.7+.3*open),scale*(.62+.38*open-.045*pulse));
      f.globalAlpha=opacity;f.drawImage(pet,-pet.width/2,-pet.height);f.restore();
    }
    const sway=.023*Math.sin(t*1.9);
    leaf(0,sway,1,.95);
    for(const side of [-1,1]){
      leaf(0,side*(.33*open+sway),.956,.83);
      leaf(1,side*(.69*open-sway),.986,.92);
      leaf(2,side*(1.06*open+sway),.93,.91);
      leaf(2,side*(1.25*open-sway),.76,.74);
    }
    f.globalCompositeOperation='destination-in';
    f.fillStyle=stops(f.createLinearGradient(0,799,0,826),[[0,'#fff'],[1,'#fff0']]);
    f.fillRect(0,0,800,884);
    f.globalCompositeOperation='source-over';
    wash(f,400,543,355,307,[[0,'#041225fc'],[.48,'#061729f5'],[.7,'#071f35cc'],[1,'#03172e00']]);
  }

  // 每次换价前先让旧框边缘碎开，在下一档数字显现时只淡入新的光幕。
  function frameLight(t,progress,hold,renew,open,pulse){
    flower(t,open,pulse);
    veil(progress,renew,hold);
    const power=renew*hold;
    const arc=t*.62;
    const x=291*Math.cos(arc);
    const y=237*Math.sin(arc);
    glow(400+x,522+y,136,103,.27*power);
    glow(400-x,522-y,130,104,.21*power,true);
    glow(400,817,310,22,.38*power,true);
  }

  // 仅在退场起始帧取一次字形。按浏览器排版取每个字的坐标，兼容多行、变价、字体回退。
  const ink=surface(800,800,{willReadFrequently:true});
  const motes=[];
  let dissolving=null,content='';
  function sampleLetters(view){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width)return;
    const scale=800/rect.width;
    let top=800,bottom=0;
    const range=document.createRange();
    const walker=document.createTreeWalker(view,NodeFilter.SHOW_TEXT);
    ink.clearRect(0,0,800,800);
    ink.textAlign='center';
    ink.textBaseline='middle';
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      const owner=node.parentElement;
      if(!node.data.trim()||owner.closest('.film-art')||!owner.getClientRects().length)continue;
      const style=getComputedStyle(owner);
      ink.font=style.fontWeight+' '+(parseFloat(style.fontSize)*scale)+'px '+style.fontFamily;
      ink.fillStyle=owner.matches('.amount,.time-value b')?'#ffbe41':'#fff';
      let start=0;
      for(const char of node.data){
        range.setStart(node,start);
        start+=char.length;
        range.setEnd(node,start);
        if(!char.trim())continue;
        const box=range.getBoundingClientRect();
        if(!box.width)continue;
        const x=(box.left-rect.left+box.width/2)*scale;
        const y=(box.top-rect.top+box.height/2)*scale-140;
        top=Math.min(top,y-box.height*scale);
        bottom=Math.max(bottom,y+box.height*scale);
        ink.fillText(char,x,y);
      }
    }
    if(bottom<=top)return;
    const first=Math.max(0,Math.floor(top));
    const rows=Math.min(800,Math.ceil(bottom))-first;
    if(rows<=0)return;
    const pixels=ink.getImageData(0,first,800,rows).data;
    // 从笔画上取样，字屑和同一位置的外框碎光使用同一个发散时刻。
    for(let y=first+1;y<first+rows;y+=3){
      for(let x=1;x<800;x+=3){
        const k=(800*(y-first)+x)*4;
        if(pixels[k+3]<95)continue;
        const side=(x-400)/400;
        const r=random();
        motes.push({...shard(x,y+140),
          vx:side*83+random()*80-30,vy:-37-random()*125,
          a:random()*TAU,size:1.9+3.5*r**3,gold:pixels[k+2]<170});
      }
    }
  }
  function dissolveLetters(view,u){
    if(dissolving && (!u || dissolving!==view || view.textContent!==content)){
      dissolving.classList.remove('dissolving');
      dissolving.style.removeProperty('--phase');
      motes.length=0;
      dissolving=null;
    }
    if(!u || !view)return;
    if(!dissolving){
      dissolving=view;
      content=view.textContent;
      sampleLetters(view);
      view.classList.add('dissolving');
    }
    view.style.setProperty('--phase',100*Math.round(u*steps)/steps+'%');
    c.save();
    c.globalCompositeOperation='lighter';
    for(const p of motes){
      const q=(u-p.at)/p.life;
      if(q<=0||q>=1)continue;
      const curl=q*q;
      const x=p.x+curl*p.vx+q*18*Math.sin(p.a+4*q);
      const y=p.y+curl*p.vy+q*14*Math.cos(p.a+5*q);
      const a=lightCurve(q,u);
      const size=p.size*(1-.65*q);
      if(p.size>5.04)glow(x,y,14,11,.36*a,p.gold);
      c.fillStyle=p.gold?'#ffcd71':'#dcfaff';
      c.globalAlpha=a*(.72+.26*Math.sin(p.a+7*q));
      c.fillRect(x-size*.5,y-size*.5,size,size*(1+q*.7));
    }
    c.restore();
  }

  // 元宝用曲面高光塑形。只从两边落下，为报价留出干净的阅读区。
  const gold=ingot();
  const coins=Array.from({length:24},(_,i)=>({
    side:i%2?1:-1,delay:i*.077+random()*.09,span:.87+random()*.44,
    x:random(),size:28+random()*45,roll:random()*TAU
  }));
  function shower(age,strength){
    for(const coin of coins){
      const v=(age-coin.delay)/coin.span;
      if(v<=0||v>=1)continue;
      const y=16+v*v*854;
      const border=ramp(130,360,y)*(1-ramp(690,835,y));
      const x=400+coin.side*(88+coin.x*249+border*(213-coin.x*201)+Math.sin(coin.roll+v*6)*19);
      const a=strength*ramp(0,.15,v)*(1-ramp(.8,1,v));
      const w=coin.size;
      glow(x,y,w,w,a*.28,true);
      c.save();c.globalCompositeOperation='source-over';c.translate(x,y);
      c.rotate(.59*Math.sin(coin.roll+v*5));c.scale(.63+.37*Math.sin(coin.roll+v*9),1);
      c.globalAlpha=a;c.drawImage(gold,-w/2,-w*.375,w,w*.75);c.restore();
      glint(x-w*.13,y-w*.17,w*.5,a*Math.max(0,Math.cos(coin.roll+v*12)),true);
    }
  }

  // 左右错开两束礼花。轨迹按阻力减速，尾部受重力下垂。
  const sparks=Array.from({length:82},(_,i)=>{
    const angle=i*2.39996,speed=88+random()*163;
    return {vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),life:1+random()*.71};
  });
  function fireworks(t,x,y,goldLight){
    if(t<=0||t>1.8)return;
    glow(x,y,170,170,.88*(1-ramp(.01,.34,t)),goldLight);
    for(const {vx,vy,life} of sparks){
      if(t>life)continue;
      const u=t/life,dist=1-Math.exp(-3*t),prior=Math.max(0,t-.168*(1-u));
      const ex=x+vx*dist,ey=y+vy*dist+105*t*t;
      const power=Math.sin(Math.PI*Math.sqrt(u))*.83;
      c.globalAlpha=power;c.strokeStyle=goldLight?'#ffce85':'#9eeaff';c.lineWidth=2;
      c.beginPath();c.moveTo(x+vx*(1-Math.exp(-3*prior)),y+vy*(1-Math.exp(-3*prior))+105*prior*prior);
      c.lineTo(ex,ey);c.stroke();glow(ex,ey,7,7,power,goldLight);
    }
  }

  // 礼物下方的光丝沿水面盘旋，向上托住赠品。
  function ribbon(t,alpha){
    glow(400,492,379,362,.59*alpha,true);
    const color=stops(c.createLinearGradient(70,0,730,0),[[0,'#ffca7600'],[.12,'#ffe9ad'],[.52,'#ffce7899'],[.92,'#fff2c6'],[1,'#ffc78000']]);
    c.strokeStyle=color;
    for(let i=0;i<18;i++){
      const s=i/17;
      c.lineWidth=i===0?2.5:1.3;c.globalAlpha=alpha*(i===0 ? .88:.16);
      c.beginPath();
      c.moveTo(65,316+110*s+49*Math.sin(t*3));
      c.bezierCurveTo(296,405-156*s,698,366+120*s,694,465);
      c.bezierCurveTo(685,548,138,500+s*84,122,616-56*s);
      c.bezierCurveTo(98,708+55*s,604,660+46*s,745,597+s*58);
      c.stroke();
    }
    for(const side of [-1,1]){
      glint(400+side*273,472+side*59*Math.cos(t*2),70,alpha,true);
    }
  }
  function paint({celebrate,view,release,hold,clock,time,scene,titleDuration,landing,duration,transition,outro,focus,drops,reveal}){
    cold=scene==='beam';
    const t=clock/1000;
    const hit=scene==='price'?Math.exp(-(((time-landing-760)/172)**2)):0;
    const price=scene==='price';
    const local=time/1000;
    const opening=(clock-titleDuration)/1000;
    const gift=scene==='gift';
    const pulse=price?drops.reduce((a,d)=>a+Math.exp(-(((time-d.at-760)/80)**2)),0):0;
    const lift=ramp(.18,.94,outro);
    const splash=Math.exp(-(((opening+.1)/.15)**2));
    c.clearRect(0,0,800,1230);
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    // 首次标价沿方框掠过一束光，随后由同一遮罩带走框和字。
    if(price&&view.classList.contains('original')){
      const power=ramp(.68,1.02,local)*hold;
      const x=120+515*ramp(.8,2.12,local);
      c.globalCompositeOperation='lighter';
      glint(x,388,34,.84*power,true);
      glow(x,388,120,3,.94*power,true);
      glow(800-x,692,145,4,.7*power);
      dissolveLetters(view,release);
      return;
    }
    sea(c,t,hit*.65+splash+.21*pulse-.31*reveal+.35*transition-.17-.13*focus,reveal);
    c.globalCompositeOperation='lighter';
    glow(400,774,650,96,.37);
    glow(400,817,250,24,.65+hit*.4);
    glow(400,814,109,7,.65,true);
    ripple(t-.37,1);
    if(scene==='beam')ripple(time/1000-.72,1);
    if(price){
      for(const d of drops)ripple((time-d.at-760)/1000,.62);
      ripple((time-landing-760)/1000,1.04);
      ripple((time-landing-1010)/1000,.76);
      reflection(t,(time-landing)/1000);
      bloom((time-landing)/1000,reveal);
    }
    if(scene==='title'||scene==='more'){
      const alpha=ramp(0,.51,local)*(1-ramp(1.78,2.45,local));
      glow(400,480,500,240,.48*alpha,true);
      glow(400,807,364,46,.64*alpha,true);
      const x=40+720*ramp(.35,2.05,local);
      glint(x,548+4*Math.cos(local*2),60,.76*alpha,true);
      glow(x,548,201,3,alpha,true);
      ripple(local*.71,.86);
    }
    if(gift){
      const revealTime=local-.78;
      const a=ramp(.04,.94,revealTime)*hold;
      c.save();c.translate(0,230);c.scale(1,.73);ribbon(Math.max(0,revealTime),a);c.restore();
      const flash=Math.exp(-(((revealTime-.65)/.23)**2));
      glow(400,367,310,82,(.35+.48*flash)*a,true);
      for(const side of [-1,1]){
        const d=103+42*ramp(0,.86,local);
        glint(400+side*d,367,36+flash*48,a*(.6+.4*flash),true);
      }
      c.save();c.globalCompositeOperation='source-over';c.globalAlpha=a;
      wash(c,400,777,370,134,[[0,'#051529d9'],[.55,'#06172c9c'],[1,'#091f3600']]);
      c.restore();
    }
    if(scene==='time'||(celebrate&&scene==='rise')){
      ripple(local,.98);
      fireworks(local-.42,150,274,true);
      fireworks(local-.89,655,210,false);
      fireworks(local-1.3,695,595,true);
    }
    if(outro){
      const crest=Math.sin(lift*Math.PI);
      ripple(outro*2.2-.52,1);
      glow(400,814,110+lift*230,24+crest*63,.38+.47*crest);
      glow(400,835,127+lift*172,5+lift*6,.34+.28*crest,true);
      glow(400,839,257,99,.18*lift);
      glow(400,814-187*lift,286,123,.22*lift);
      // 涟漪从按钮两端向外扩散。
      for(const side of [-1,1]){
        glint(400+side*(84+219*lift),810-16*crest,58,crest*.92);
      }
    }
    // 水雾的纵深由不同大小、虚化程度和流速表现。
    for(const p of dust){
      const h=1170-(p.y+t*(6+p.r*5))%1170;
      const alpha=(.47+.37*Math.cos(p.p+t*1.56))*ramp(0,320,h)*(1-ramp(850,1110,h));
      const dx=p.x+Math.sin(p.p+t*.6)*16;
      glow(dx,h,2*p.r,2*p.r,alpha,p.p<2.7);
    }
    // 水滴落下，涟漪上方浮起主镜片。
    if(opening>-.53&&opening<-.08){
      const phase=opening+.53;
      const drop=112+690*Math.min(1,(phase/.42)**2);
      sphere(400,drop,20,.1,ramp(0,.13,phase)*(1-ramp(.4,.45,phase)));
      glow(400,drop-32,6,100,.7);
      glow(400,803,229,90,splash);
    }
    for(let n=0;n<6;n++){
      const side=n%2?-1:1;
      const yy=885-(n*147+t*(20+n*5))%798;
      const x=400+side*(316+54*Math.cos(t*.64+n*3.6));
      const size=5+(n*47%22);
      const opacity=ramp(210,400,yy)*(1-ramp(751,880,yy));
      sphere(x,yy,size,.2*Math.sin(n+t),opacity*.74*(1-reveal));
      glow(x-size*.43,yy-size*.67,size*.36,size*.36,opacity*.8);
    }
    if((price && time<landing) || scene==='time'){
      const prev=price?drops.filter(d=>d.at<=time).pop():null;
      const renew=ramp(0,prev?300:620,time-(prev?.at??0));
      frameLight(t,release,hold,renew,ramp(0,.78,local),pulse);
    }else if(scene==='count'){
      glow(400,540,240,240,.26*transition);
      glow(400,813,190,16,.8*transition);
    }
    if(scene==='beam')sweep(1.48*time/duration,t);
    if(price){
      for(const d of drops){
        const dt=(time-d.at-760)/1000;
        if(dt<0)serum(dt,456,258);
        else if(dt<.39)glow(400,202,172,126,.72*(1-ramp(0,.39,dt)),true);
      }
      if(reveal>0)shower((time-landing)/1000,reveal);
    }
    if(transition>0){
      // 镜片推近时沿稀疏的视线轨迹散开，不改变文字的亮度。
      const power=transition*transition;
      c.lineWidth=1.65;
      for(let i=0;i<80;i++){
        const u=i*.754877%1,angle=i*2.39996;
        const r=64+u*(93+360*power);
        const x=Math.cos(angle),dy=Math.sin(angle);
        c.globalAlpha=transition*(1-u*.8)*.82;
        c.strokeStyle=i%6?'#90eaff':'#ffddad';
        c.beginPath();c.moveTo(400+x*r,535+dy*r);
        c.lineTo(400+x*(r+power*58),535+dy*(r+power*58));c.stroke();
      }
      glow(400,541,500,245,power*.82);
    }
    dissolveLetters(view,release);
  }
  return paint;
}
window.BeautyTide={make,ingot};
})();
