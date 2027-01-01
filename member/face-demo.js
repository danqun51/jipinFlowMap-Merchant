/* 门店双端演示。模拟状态只在当前页面内流转。 */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const icons = {
  face:'M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4M9 9v1m6-1v1m-7 4q4 5 8 0',
  kiosk:'M6 2h12a1 1 0 0 1 1 1v14H5V3a1 1 0 0 1 1-1Zm4 3h4m-2 12v5m-5 0h10',
  mobile:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 5h4m-3 14h2',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3',
  signal:'M2 17v-2m4 2v-5m4 5V9m4 8V6M20 9h14v8H20zm17 3v2',
  back:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',play:'M6 4 20 12 6 20Z',pause:'M8 5v14m8-14v14',
  reset:'M4 11a8.5 8.5 0 1 1 2 7M4 4v7h7',tick:'m5 12 5 5 9-10',
  camera:'M3 7h4l2-3h6l2 3h4v13H3Zm13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  scan:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5m0-3h18',
  gift:'M3 8h18v4H3zM5 12v9h14v-9m-7 9V8c-1-8-10-5-6-1q1 1 6 1c1-8 10-5 6-1q-1 1-6 1Z',
  nfc:'M3 10q9-10 18 0M6 13q6-7 12 0M9 16q3-3 6 0m-3 3h.1',
  user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 6 0 0 1 16 0v2',
  qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zm11 0h3v3h4v4m-7 0v-1m7-6h.1'
};
function icon(id) {
  return '<svg aria-hidden="true" viewBox="0 0 '+(id==='signal'?'40':'24')+' 24" fill="'+(id==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const gifts=[
  ['氨基酸净透洁面乳','100g',68,'gift/cleanser.jpg'],
  ['玻尿酸保湿喷雾','150ml',88,'gift/mist.jpg'],
  ['修护保湿面霜','50g',98,'gift/cream.jpg'],
  ['紫光焕亮面膜','5 片装',79,'draw/real/mask.png'],
  ['臻颜紧致精华液','30ml',128,'draw/real/serum.png']
];
const staff=['小雅','林悦','安琪'];
const portrait='assets/gift/demo-portrait.jpg';
const params=new URLSearchParams(location.search);
const scan=params.get('scan');
const activities={
  gift:{title:'每月领礼',heading:'有一份惊喜礼物待拆开',sub:'会员专享 · 随机送出一份好礼',button:'立即领取',result:'本月专属礼品',confirm:'领取礼品',done:'领取成功',prefix:'LP'},
  draw:{title:'幸运抽奖',heading:'幸运转盘，惊喜到店',sub:'会员免费抽奖 · 看看今天的好运',button:'立即抽奖',result:'恭喜抽中好礼',confirm:'领取奖品',done:'领奖成功',prefix:'CJ'},
  presale:{title:'限时预售',heading:'焕亮紧致护理组合',sub:'焕亮净肤 5 次 · 面部紧致 1 次',button:'立即预订',result:'确认预售项目',confirm:'预订项目',done:'预订成功',prefix:'YS'}
};
let activity=Object.hasOwn(activities,params.get('activity'))?params.get('activity'):'gift';
const campaign=()=>activities[activity];
const presale=()=>activity==='presale';
const reservation=['焕亮紧致护理组合','净肤 5 次 · 紧致 1 次',520,'beauty-care.png'];
const returnSeconds=8;
const roles=['new','old','inactive'];
const entry=new Map([['register',['new','form']],['follow',['old','followed']],['returning',['inactive','followed']],['verify',['inactive','update']]]);
let [role,stage]=entry.get(scan)||[roles.includes(params.get('user'))?params.get('user'):'new','ready'];
const returning=()=>role!=='new';
const inactive=()=>role==='inactive';
let auto=false, timer, toastTimer, stream, request=0, resumeMirror=false;
let gift=-1, clerk=-1;
const prizes=new Map();
function assignGift(){
  if(presale())return;
  if(gift<0)gift=Math.floor(Math.random()*gifts.length);
  prizes.set(activity,gift);
}
if(stage==='update'){
  const item=Number(params.get('item'));
  if(params.has('item')&&Number.isInteger(item)&&gifts[item])gift=item;
  assignGift();
}
const selected=()=>presale()?reservation:gifts[gift];
const profile=()=>({name:'林小满',sex:'女',company:'云杉设计',birth:'1996-05-20',region:'广东省 广州市 白云区',addr:'云杉路 8 号'});
const contact=()=>({phone:'13900001004',region:'广东省 广州市 白云区',addr:'云杉路 8 号'});
let data=profile(), details=contact();
const steps={
  intro:['活动开场','身份已确认，请在刷脸机上参与活动','立即领取',3600],
  ready:['刷脸识别','请站在刷脸机前，正视镜头','开始刷脸',2800],
  detect:['正在识别','刷脸机比对会员档案，判断是否为老用户','完成识别',3200],
  register:['扫码注册','没有匹配的会员档案，请用手机扫描注册二维码','模拟扫码',3800],
  follow:['扫码关注','已匹配会员，请用微信扫码关注公众号','模拟扫码',3700],
  scanning:['微信扫一扫','手机识别刷脸机屏幕上的二维码','完成扫码',1550],
  form:['完善资料','在手机上填写会员资料，提交后请回到刷脸机前','确认提交',6400],
  followed:['关注公众号','在手机上确认关注，刷脸机将自动继续当前活动','确认关注',3300],
  rescan:['二次刷脸','资料已提交，请回到刷脸机前，对准镜头后再次刷脸','开始二次刷脸',4800],
  camera:['拍照建档','请保持不动，倒计时结束后自动拍照并关联刚提交的资料','立即拍照',3100],
  saved:['建档成功','照片与本次注册的会员资料已模拟绑定','继续活动',1800],
  spinning:['正在抽奖','转盘停下后自动显示奖品','查看奖品',2500],
  result:['礼品揭晓','系统已随机送出一份礼品，请确认领取','领取礼品',4200],
  verify:['扫码核对资料','已一年未到店，请用微信扫码核对电话和地址','模拟扫码',4300],
  checking:['微信扫一扫','手机识别刷脸机上的资料核对码','完成扫码',1550],
  update:['核对资料','请在手机上核对电话和地址，有变化可直接修改','确认资料',6400],
  clerk:['选择店员','选择本次接待店员，在刷脸机上确认领取','确认领取',4000],
  success:['领取详情','倒计时结束后清空本次资料，返回人脸识别','返回刷脸',0]
};
const phases=()=>[
  'ready',...(returning()?['follow','followed']:['register','form','rescan','camera']),
  'intro','result',...(inactive()?['verify','update']:[]),'clerk','success'
];
const phase=()=>({detect:'ready',scanning:returning()?'follow':'register',checking:'verify',saved:'camera',spinning:'result'})[stage]||stage;
const onPhone=()=>['form','followed','scanning','checking','update'].includes(stage);
const verifying=()=>['verify','checking','update'].includes(stage);
const scanType=()=>verifying()?'verify':returning()?'follow':'register';
function codeFile(){
  const kind=inactive()&&scanType()==='follow'?'returning':scanType();
  const prefix=activity==='gift'?'':activity+'-';
  return prefix+kind+(kind==='verify'&&!presale()?'-'+gift:'');
}
const codeName=()=>({verify:'资料核对',follow:'关注',register:'注册'})[scanType()];
const scanning=()=>stage==='scanning'||stage==='checking';
function size(){
  const m=$('main');
  const narrow=innerWidth<820;
  const w=narrow?368:1050,h=narrow?665:704;
  const factor=Math.min((m.clientWidth-12)/w,(m.clientHeight-8)/h,1.32);
  $('#scene').style.zoom=Math.max(narrow ? .53 : .60,factor);
}
window.addEventListener('resize',size);
new ResizeObserver(size).observe($('main'));
function toast(text){
  clearTimeout(toastTimer);$('#toast').hidden=false;$('#toast').textContent=text;
  toastTimer=setTimeout(()=>$('#toast').hidden=true,3500);
}
function stopCamera(){
  request++;
  stream?.getTracks().forEach(t=>t.stop());stream=null;
}
async function mirror(){
  if(stream){resumeMirror=false;stopCamera();render();return}
  const version=++request;
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error();
    toast('仅在本机显示镜像，不保存、不上传');
    const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
    if(version!==request||!['ready','detect','rescan','camera'].includes(stage)){
      feed.getTracks().forEach(t=>t.stop());return;
    }
    stream=feed;resumeMirror=true;render();
  }catch{
    if(version===request){resumeMirror=false;toast('摄像头不可用，已使用示范照，仍可继续演示')}
  }
}
window.addEventListener('pagehide',()=>{resumeMirror=false;stopCamera()});
function scanView(){
  const photo=stage==='camera', second=stage==='rescan', wait=stage==='ready'||second;
  const heading=second?'请再次刷脸':photo?'正在拍照建档':wait?'欢迎到店':'正在识别…';
  const tip=second?'资料已提交，拍照后即可参加活动':photo?'拍照后自动关联会员资料':wait?'刷脸后查看本次到店活动':'请正视镜头，保持自然表情';
  return `<div class="mirror"><img src="${portrait}" alt="虚构顾客示范照">
    ${stream?'<video playsinline muted autoplay></video>':''}
    <span class="source"><i></i>${stream?'本机镜像':'示范画面'}</span>
    <div class="guide"><b></b><b></b><b></b><b></b><i></i></div>
    <span class="mirror-label">${photo?'请保持不动':second?'请回到刷脸机前，正视镜头':wait?'请将面部对准取景框':'正在匹配会员档案'}</span>
    ${photo?'<strong class="countdown">3</strong>':''}</div>
    <div class="face-controls">
      <h2>${heading}</h2>
      <p>${tip}</p>
      ${wait?'<button class="primary" data-action="next">'+icon('face')+steps[stage][2]+'</button>':'<div class="loading"></div>'}
      <button class="mirror-btn" data-action="mirror">${icon('camera')}${stream?'关闭镜像':'使用本机摄像头'}</button>
    </div>`;
}
function codeView(){
  const waiting=['form','followed','update'].includes(stage);
  const qr=codeFile();
  return `<div class="codeview"><div class="member">${returning()?'<img src="'+portrait+'" alt="">':icon('user')}
    <div><b>${returning()?'林小满，欢迎回来':'首次到店，欢迎您'}</b><small>${inactive()?'已识别会员 · 一年未到店':returning()?'已识别会员 · 138 **** 8000':'未找到人脸档案'}</small></div></div>
    <h2>${verifying()?'请扫码核对会员资料':returning()?'微信扫码关注':'微信扫码注册'}</h2>
    <p>${verifying()?'请核对手机号和地址':returning()?'关注妮采会员中心，继续参与活动':'在手机小程序中填写会员资料'}</p>
    <div class="qr"><img src="assets/gift/${qr}.svg" alt="${codeName()}演示二维码">
      ${waiting?'<div class="veil">'+icon('tick')+'已扫码</div>':''}</div>
    <small>${waiting?(verifying()?'等待手机核对资料':returning()?'等待手机确认关注':'等待手机提交资料'):'扫码可在手机上单独体验'}</small>
    ${waiting?'<div class="loading"></div>':'<button data-action="next" class="primary">'+icon('scan')+(scanning()?'正在扫码':'模拟手机扫码')+'</button>'}
  </div>`;
}
function product(){
  const [title,spec,price,img]=selected();
  return `<div class="product"><img src="assets/${img}" alt=""><div><b>${title}</b><small>${spec}${presale()?'':' · 原价 ¥'+price}</small></div><em>¥${presale()?price:0}</em></div>`;
}
function wheel(){
  const slices=gifts.map((g,i)=>`<i style="--turn:${72*i}deg"><img src="assets/${g[3]}" alt=""></i>`).join('');
  return `<div class="wheel"><div class="disc" style="--stop:${1440-72*gift}deg">${slices}</div><b>好运</b></div>`;
}
function opening(){
  const c=campaign();
  const tabs=Object.entries(activities).map(([key,item])=>`<button data-action="activity" data-type="${key}" aria-pressed="${activity===key}">${item.title}</button>`).join('');
  const art=presale()?'<div class="care"><b>预售价 <strong>¥'+reservation[2]+'</strong></b></div>'
    :activity==='draw'?wheel():`<div class="halo"></div><button class="package" data-action="next" aria-label="领取会员礼"><i></i><b>${$('#bow').innerHTML}</b></button>`;
  return `<div class="gift reveal"><div class="campaigns" role="group" aria-label="切换活动">${tabs}</div>
    <h2>${c.heading}</h2><p>${c.sub}</p>${art}
    <small class="entry-note">会员身份已确认</small>
    <button class="gold" data-action="next">${c.button}</button></div>`;
}
function giftView(){
  const c=campaign();
  const heading='<div class="eyebrow">NICAI　·　'+c.title+'</div>';
  if(stage==='intro')return opening();
  if(stage==='spinning')return `<div class="gift reveal spinning">${heading}<h2>正在抽奖</h2><p>转盘停下，揭晓你的好礼</p>${wheel()}</div>`;
  if(stage==='result'){
    const [title,spec,price,img]=selected();
    return `<div class="gift surprise">${heading}<h2>${c.result}</h2>
      <div class="prize"><img src="assets/${img}" alt=""><h3>${title}</h3><small>${spec}</small>
      <p>${presale()?'预售价 <b>¥'+price+'</b>':'<s>原价 ¥'+price+'</s>　<b>免费领取</b>'}</p></div>
      <small>${presale()?'模拟预订，不会扣款':'本次已为你随机选定一份好礼'}</small>
      <button class="gold" data-action="next">${c.confirm}</button></div>`;
  }
  if(stage==='clerk')return `<div class="gift clerk">${heading}<h2>选择接待店员</h2>${product()}
    <div class="choices">${staff.map((s,i)=>`<button data-action="clerk" data-index="${i}" aria-pressed="${clerk===i}"><b>${s[0]}</b>${s}<i></i></button>`).join('')}</div>
    <button class="gold" data-action="next" ${clerk<0?'disabled':''}>${steps.clerk[2]}</button></div>`;
  return `<div class="gift success">${heading}<div class="check">${icon('tick')}</div><h2>${c.done}</h2><p>${presale()?'预订详情 · 模拟预订，不扣款':'礼品详情 · 请向接待店员领取'}</p>
    <div class="receipt">${product()}<p>服务门店<b>妮采美妆 · 白云店</b></p><p>接待店员<b>${staff[clerk]}</b></p>
    <p>${presale()?'预订':'领取'}编号<b>${c.prefix}-000${presale()?1:gift+1}</b></p><p>${presale()?'预售价':'实付金额'}<b>¥${presale()?reservation[2].toFixed(2):'0.00'}</b></p></div>
    <button class="gold" data-action="next"><span id="remaining">${returnSeconds}</span> 秒后返回人脸识别</button></div>`;
}
function display(){
  if(['ready','detect','rescan','camera'].includes(stage))return scanView();
  if(stage==='saved')return '<div class="saved"><div class="check">'+icon('tick')+'</div><h2>拍照成功</h2><p><span id="customer"></span> · 已模拟完成会员建档</p></div>';
  if(verifying()||['register','follow','scanning','form','followed'].includes(stage))return codeView();
  return giftView();
}

const wechat='<svg class="wechat" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#08bf62" rx="15"/><path fill="white" d="M15 39C2 28 12 12 28 12c10 0 18 6 19 14-11-2-23 6-21 18l-6-1-7 3zm23 12c-16-8-8-23 6-23 16 0 21 15 10 22l2 5-6-3q-6 2-12-1"/><g fill="#08bf62"><circle cx="21" cy="23" r="2"/><circle cx="34" cy="23" r="2"/><circle cx="39" cy="37" r="1.7"/><circle cx="50" cy="37" r="1.7"/></g></svg>';
function phone(){
  const top=title=>'<div class="wxhead">'+title+'<i>•••　◉</i></div>';
  if(['register','follow','scanning','verify','checking'].includes(stage))return `<div class="scanner">微信扫一扫<div class="finder">${scanning()?'<img alt="" src="assets/gift/'+codeFile()+'.svg">':icon('qr')}<i></i></div>
    <p>对准刷脸机上的${codeName()}码</p><button data-action="next" class="green">${scanning()?'识别中…':'模拟扫码'}</button></div>`;
  if(stage==='update')return `${top('妮采会员中心')}<form id="profile" class="verify-form" autocomplete="off">
    <h2>核对会员资料</h2><small>一年未到店，请核对以下示例资料</small>
    <div class="identity"><img src="${portrait}" alt="">林小满 · 已注册会员</div>
    <label>手机号<input type="tel" inputmode="numeric" name="phone" pattern="1[0-9]{10}" required maxlength="11" title="请填写 11 位手机号"></label>
    <label>所在地区<input name="region" required maxlength="30"></label>
    <label>详细地址<input name="addr" required maxlength="50"></label>
    <small>如有变动可直接修改，请勿填写真实信息。</small>
    <button class="green" type="submit">确认资料，继续参与</button></form>`;
  if(stage==='form')return `${top('妮采会员中心')}<form id="profile" autocomplete="off">
    <h2>完善会员资料</h2><small>仅作演示，请使用示例资料</small>
    <div class="identity"><img src="${portrait}" alt="">138 **** 8000</div>
    ${[['name','姓名'],['sex','性别'],['company','单位'],['birth','生日'],['region','所在地区'],['addr','详细地址']].map(([key,label])=>`<label>${label}${key==='sex'?'<select name="sex"><option>女</option><option>男</option></select>':'<input required maxlength="30" name="'+key+'" type="'+(key==='birth'?'date':'text')+'">'}</label>`).join('')}
    <button class="green" type="submit">确认提交</button></form>`;
  if(stage==='followed')return `${top('公众号')}<div class="wxresult"><b class="nicai">N</b><h2>妮采会员中心</h2><p>会员礼遇与到店服务提醒</p><button class="green" data-action="next">模拟关注公众号</button></div>`;
  if(['ready','detect'].includes(stage))return `<div class="standby"><div class="wx-icon">${wechat}</div><h2>微信扫一扫</h2><p>请先在刷脸机上识别面部</p>
    <div class="mini-card"><b class="nicai">N</b><div><b>妮采会员中心</b><small>到店活动 · 会员专享</small></div></div>
    <small class="waiting"><i></i>等待${codeName()}二维码</small></div>`;
  const done=stage==='success';
  return `${top('妮采会员中心')}<div class="wxresult"><div class="check">${icon('tick')}</div><h2>${done?campaign().done:inactive()&&stage==='clerk'?'资料已确认':returning()?'已关注':'资料已提交'}</h2>
    <p>${done?'接待店员 · '+staff[clerk]:stage==='rescan'?'请回到刷脸机前，再刷一次脸':stage==='camera'?'请看向刷脸机，完成拍照':'请在刷脸机上继续参与'}</p>
    ${done?product():'<div class="handoff">'+icon('kiosk')+'<span>返回刷脸机操作</span></div>'}</div>`;
}
function stopPlay(){
  auto=false;clearTimeout(timer);updatePlay();
}
function updatePlay(){
  $('#play').innerHTML=auto?icon('pause')+'暂停演示':icon('play')+'自动演示';
}
let clock, countdown;
function schedule(){
  clearTimeout(timer);clearInterval(clock);
  if(stage==='success'){
    countdown=returnSeconds;
    $('#remaining').textContent=countdown;
    clock=setInterval(()=>{
      if(--countdown===0)reset();
      else $('#remaining').textContent=countdown;
    },1000);
    return;
  }
  if(stage==='camera'){
    countdown=3;
    $('.countdown').textContent=countdown;
    clock=setInterval(()=>{if(countdown>1)$('.countdown').textContent=--countdown},1000);
  }
  if(auto || ['detect','scanning','checking','camera','saved','spinning'].includes(stage)){
    timer=setTimeout(()=>{
      if(stage==='clerk'&&clerk<0){clerk=0;render();timer=setTimeout(next,1400)}
      else next();
    },steps[stage][3]);
  }
}
function render(){
  const c=campaign();
  document.body.dataset.activity=activity;
  steps.intro[2]=c.button;
  steps.result=presale()?['预售详情','确认预售项目和价格，本次演示不扣款',c.confirm,4200]
    :[activity==='draw'?'中奖详情':'礼品揭晓','系统已随机送出一份好礼，请确认领取',c.confirm,4200];
  steps.clerk=['选择店员','请选择本次接待店员',presale()?'确认预订':'确认领取',4000];
  steps.success[0]=presale()?'预订详情':'领取详情';
  const list=phases(), index=list.indexOf(phase()), [name,hint,button]=steps[stage];
  document.body.dataset.stage=stage;
  document.body.dataset.device=onPhone()?'phone':'kiosk';
  $('#count').textContent=(index+1)+' / '+list.length;
  $('#steps').innerHTML=list.map((id,i)=>`<li class="${i<index?'passed':i===index?'current':''}"><button data-action="jump" data-index="${i}" ${i>=index?'disabled':''}><i>${i<index?icon('tick'):i+1}</i>${steps[id][0]}</button></li>`).join('');
  for(const id of roles)$('[data-action='+id+']').setAttribute('aria-pressed',String(role===id));
  $('.transfer span').textContent=({verify:'扫码核对',checking:'扫码中',update:'等待核对',clerk:inactive()?'已确认':'',register:'扫码注册',follow:'扫码关注',form:'等待提交',scanning:'扫码中',followed:'等待关注',rescan:'提交成功',camera:'二次刷脸',saved:'已建档',success:'已领取'})[stage]||'';
  $('#display').innerHTML=display();
  $('#phoneView').innerHTML=phone();
  if($('#customer'))$('#customer').textContent=data.name;
  if($('video')&&stream)$('video').srcObject=stream;
  if($('#profile'))for(const [key,value] of Object.entries(stage==='update'?details:data))$('#profile').elements[key].value=value;
  $('#caption').textContent=name;
  $('#hint').textContent=hint;
  $('#next').innerHTML=button+icon('next');
  $('#next').disabled=stage==='clerk'&&clerk<0;
  $('[data-action=prev]').disabled=stage==='ready';
  updatePlay();
  size();
}
function go(id){
  if(!['ready','detect','rescan','camera'].includes(id))stopCamera();
  if(id==='success')auto=false;
  if(id==='result'||id==='spinning')assignGift();
  if(id==='saved'||id==='ready'||id==='intro')resumeMirror=false;
  stage=id;render();schedule();
  if(id==='rescan'&&resumeMirror&&!stream)mirror();
}
function reset(nextRole=role){
  stopCamera();auto=false;role=nextRole;data=profile();details=contact();prizes.clear();gift=-1;clerk=-1;go('ready');
}
function next(){
  if(stage==='form'||stage==='update'){
    const form=$('#profile');
    if(!form.reportValidity()||Object.values(stage==='update'?details:data).some(v=>!v.trim())){stopPlay();toast('请补全示例资料');return}
  }
  if(stage==='clerk'&&clerk<0)return;
  if(stage==='success'){reset();return}
  const afterIntro=activity==='draw'&&gift<0?'spinning':'result';
  const target={intro:afterIntro,ready:'detect',detect:returning()?'follow':'register',register:'scanning',follow:'scanning',
    scanning:returning()?'followed':'form',form:'rescan',rescan:'camera',camera:'saved',saved:'intro',followed:'intro',result:inactive()?'verify':'clerk',
    spinning:'result',verify:'checking',checking:'update',update:'clerk',clerk:'success'};
  go(target[stage]);
}
document.addEventListener('submit',e=>{e.preventDefault();next()});
document.addEventListener('input',e=>{
  if(e.target.form?.id==='profile'){stopPlay();(stage==='update'?details:data)[e.target.name]=e.target.value}
});
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-action]');
  if(!btn||btn.disabled)return;
  const action=btn.dataset.action;
  const index=Number(btn.dataset.index);
  if(action==='activity'){
    if(activity===btn.dataset.type)return;
    stopPlay();
    activity=btn.dataset.type;
    gift=prizes.get(activity)??-1;
    clerk=-1;
    render();return;
  }
  if(action==='play'){
    if(auto){stopPlay();clearInterval(clock);return}
    if(stage==='success')reset();
    auto=true;updatePlay();schedule();return;
  }
  if(action==='close'){$('#info').close();return}
  if(action==='info'){
    stopPlay();clearInterval(clock);$('#info').showModal();return;
  }
  if(roles.includes(action)||action==='reset'){reset(action==='reset'?role:action);return}
  if(action==='mirror'){
    stopPlay();
    clearInterval(clock);
    const current=stage;
    mirror().finally(()=>{if(stage===current&&!document.hidden&&!$('#info').open)schedule()});
    return;
  }
  stopPlay();
  switch(action){
    case 'prev': {
      const previous={checking:'verify',detect:'ready',scanning:returning()?'follow':'register',saved:'camera',spinning:'intro'}[stage];
      go(previous||phases()[phases().indexOf(phase())-1]);break;
    }
    case 'jump': go(phases()[index]);break;
    case 'next': next();break;
    case 'clerk': clerk=index;render();break;
  }
});
$('#info').addEventListener('close',schedule);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    resumeMirror=false;stopCamera();stopPlay();clearInterval(clock);
    if(stage==='success')reset();
  }
  else if(!$('#info').open){render();schedule()}
});
render();schedule();
})();
