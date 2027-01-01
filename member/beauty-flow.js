/* 客户端交互图。缩略图来自构建后的会员页面，点击后打开独立的交互实例。 */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const labels={
  project:{hydra:'水光焕颜护理',care:'肩颈舒缓调理',lift:'面部紧致提拉',body:'全身按摩焕活'},
  period:{limited:'限时活动',long:'长期活动'},
  method:{once:'全额付款',installment:'分期付款',zero:'零首付分期'},
  deposit:{none:'无定金',single:'单档定金',multi:'多档定金'},
  refund:{yes:'可退',no:'不可退'},gift:{yes:'有赠品',no:'无赠品'},
  flow:{new:'新客',senior:'老客',zombie:'长期未到店'}
};
const titles={project:'主推项目',period:'活动时间',method:'付款计划',deposit:'定金模式',refund:'定金退还',gift:'附赠内容',flow:'顾客身份'};
const defaults={project:'hydra',period:'long',method:'once',deposit:'none',refund:'yes',gift:'yes',days:90,flow:'new',copies:{}};
const params=new URLSearchParams(location.search);
function readConfig(){
  const [method,deposit,refund,,gift,days]=String(params.get('setup')||'').split('.');
  const raw={project:params.get('featured'),period:params.has('setup')&&!params.has('period')?'limited':params.get('period'),
    method,deposit,refund,gift,flow:params.get('flow')};
  const out={...defaults,copies:{}};
  for(const key in raw)if(Object.hasOwn(labels[key],raw[key]))out[key]=raw[key];
  if(/^d[1-9]\d{0,4}$/.test(days)&&+days.slice(1)<=36500)out.days=+days.slice(1);
  try{
    const source=JSON.parse(params.get('copies')||'{}');
    for(const key of Object.keys(labels.project)){
      if(source?.[key])out.copies[key]=BeautyCopy.copyOf({...source[key],version:2});
    }
  }catch{}
  return out;
}
function writeConfig(url,d){
  const q=url.searchParams;
  const deposit=d.method!=='once'?d.deposit:'none';
  const refund=deposit==='none'?'yes':d.refund;
  q.set('period',d.period);
  q.set('featured',d.project);
  q.set('flow',d.flow);
  q.set('setup',[d.method,deposit,refund,refund,d.gift,'d'+d.days].join('.'));
}
let config=readConfig();
function stepURL(step,cfg=config,copy=cfg.copies[cfg.project]){
  const url=new URL('beauty.html',location.href);
  url.search='?exp=beauty&scene=6&frame=0&v=terms4';
  writeConfig(url,cfg);
  url.searchParams.set('step',step);
  if(copy)url.searchParams.set('copy',JSON.stringify(copy));
  return url.href;
}
const names={
  intro:'活动开场',price:'价格揭晓',gift:'加赠好礼',more:'项目推荐',count:'开抢倒数',time:'活动预告',rush:'开始抢单',won:'抢单成功',
  list:'项目列表',giftDetail:'赠品详情',timeout:'超时重抢',detail:'项目详情',rules:'活动规则',
  plan:'确认方案',deposit:'选择定金',location:'授权定位',login:'手机登录',auth:'授权手机号',register:'会员资料',
  staff:'选择店员',form:'填写资料',address:'收货地址',pay:'模拟付款',success:'付款成功',order:'订单详情',
  approved:'审核通过',used:'使用中',done:'核销完成',rejected:'审核未通过'
};
function describe(){
  const {method,deposit,flow,project,gift}=config;
  const zero=method==='zero',free=zero&&deposit==='none',multi=method!=='once'&&deposit==='multi';
  const planThumb=zero?(free?'free':multi?'tierplan':'single'):method==='once'?'plan':'installment';
  const main=[
    ['活动开场与抢单',['intro','price',gift==='yes'?'gift':'more','count',...(config.period==='limited'?['time']:[]),'rush','won']],
    ['确认方案与下单',['plan',...(multi?['deposit']:[]),'location',...(flow==='new'?['login','register']:[]),'staff',...(flow==='senior'?[]:['form'])]],
    ['订单与到店履约',[...(free?[]:['pay']),'success','order','approved',...(project==='lift'?[]:['used']),'done']]
  ];
  const branches={intro:['list','跳过开场'],gift:['giftDetail','查看赠品'],rush:['timeout','超过 20 秒'],
    won:['detail','查看项目'],login:['auth','微信授权'],form:['address','选择地址'],order:['rejected','审核驳回']};
  const text={...names,success:free?'下单成功':names.success,form:flow==='zombie'?'核对资料':names.form};
  const thumb={plan:planThumb,success:free?'freeSuccess':'success',form:flow==='zombie'?'zombie':'form'};
  return {main,branches,text,thumb};
}
let sequence=[],now,sourceButton;
function button(id,name,image,small,caption){
  const b=document.createElement('button');
  const variant=config.project!=='hydra'&&['intro','price','gift','count','time','rush','won','detail','plan','giftDetail','timeout','more'].includes(image);
  if(variant)image=config.project+'-'+image;
  b.className=small?'branch node':'main-node node';
  b.dataset.step=id;
  b.innerHTML='<img alt="" draggable="false" src="assets/beauty-flow/'+image+'.jpg"><span><small>'+caption+'</small><b>'+name+'</b></span>';
  b.setAttribute('aria-label',caption+' '+name);
  b.onclick=()=>{sourceButton=b;experience(id)};
  return b;
}
function draw(){
  const {main,branches,text,thumb}=describe();
  const menu=$('scenario');
  menu.querySelector('i').className=config.project;
  menu.querySelector('b').textContent=labels.project[config.project];
  menu.querySelector('span').textContent=[labels.period[config.period],labels.method[config.method],
    config.method!=='once'?labels.deposit[config.deposit]:'',labels.gift[config.gift],labels.flow[config.flow]].filter(Boolean).join(' · ');
  $('stages').replaceChildren();
  sequence=main.flatMap(([,steps])=>steps);
  main.forEach(([name,steps],i)=>{
    const section=document.createElement('section');
    section.id='stage'+(i+1);
    section.innerHTML='<h2><em>0'+(i+1)+'</em>'+name+'</h2><div class="row"></div>';
    const row=section.querySelector('.row');
    row.style.setProperty('--steps',steps.length);
    for(const id of steps){
      const holder=document.createElement('div');
      holder.className='stack';
      const no=String(sequence.indexOf(id)+1).padStart(2,'0');
      holder.append(button(id,text[id],thumb[id]||id,false,no));
      if(branches[id]){
        const [child,caption]=branches[id];
        holder.append(button(child,text[child],child,true,caption));
        if(child==='detail')holder.append(button('rules',text.rules,'rules',true,'查看规则'));
      }
      row.append(holder);
    }
    $('stages').append(section);
  });
  layout();
  highlight();
}
// 桌面一行一个阶段，窄屏按蛇形换行，以节点实测位置绘制箭头。
function layout(){
  const canvas=$('canvas'),base=canvas.getBoundingClientRect(),svg=$('lines');
  const paths=[];
  const add=(d,branch=false)=>paths.push('<path class="'+(branch?'dashed':'solid')+'" d="'+d+'" marker-end="url(#tip)"/>');
  const pos=node=>{
    const r=node.getBoundingClientRect(),x=r.left-base.left,y=r.top-base.top;
    return {x,y,right:x+r.width,bottom:y+r.height,cx:x+r.width/2,cy:y+node.querySelector('img').offsetHeight/2};
  };
  let previous;
  document.querySelectorAll('.row').forEach(row=>{
    // 清除上个断点的显式位置，避免隐式列干扰窄屏换行。
    for(const cell of row.children)cell.style.gridArea='';
    const cols=getComputedStyle(row).gridTemplateColumns.split(' ').length;
    const stacks=[...row.children];
    stacks.forEach((stack,i)=>{
      const line=Math.floor(i/cols),col=i%cols;
      stack.style.gridColumn=String(line%2?cols-col:col+1);
      stack.style.gridRow=String(line+1);
    });
    if(previous){
      const a=pos(previous.firstChild),b=pos(stacks[0].firstChild);
      const mid=row.parentElement.getBoundingClientRect().top-base.top-14;
      const edge=a.cx>base.width/2?a.right+10:a.x-10;
      const start=a.cx>base.width/2?a.right+3:a.x-3;
      // 沿阶段外侧绕行，避免连线盖住标题和分支。
      const across=edge>0?'H0Q-10 '+mid+' -10 '+(mid+10):'H-10';
      add('M'+start+' '+a.cy+'H'+edge+'V'+mid+across+'V'+b.cy+'H'+(b.x-4));
    }
    previous=stacks.at(-1);
    stacks.forEach((stack,i)=>{
      const a=pos(stack.firstChild);
      const next=stacks[i+1];
      if(next){
        const b=pos(next.firstChild);
        if(Math.abs(a.y-b.y)<2){
          const right=b.cx>a.cx;
          add('M'+(right?a.right+4:a.x-4)+' '+a.cy+'H'+(right?b.x-5:b.right+5));
        }else{
          if(!stack.querySelector('.branch'))add('M'+a.cx+' '+(a.bottom+4)+'V'+(b.y-5));
          else{
            const x=a.cx<base.width/2?a.x-10:a.right+10;
            add('M'+a.cx+' '+(a.bottom+4)+'V'+(a.bottom+12)+'H'+x+'V'+(b.y-13)+'H'+b.cx+'V'+(b.y-4));
          }
        }
      }
      for(const child of stack.querySelectorAll('.branch')){
        const before=pos(child.previousElementSibling),after=pos(child);
        const x=after.x+20;
        add('M'+x+' '+(before.bottom+1)+'V'+(after.y-3),true);
      }
    });
  });
  svg.setAttribute('viewBox','0 0 '+base.width+' '+base.height);
  svg.querySelector('g').innerHTML=paths.join('');
}
const player=$('player'),screen=$('screen');
function loadPage(id){
  now=id;
  const {text,branches}=describe();
  const prev=sequence.indexOf(id);
  const parent=id==='rules'?'detail':Object.keys(branches).find(k=>branches[k][0]===id);
  $('nodeTitle').textContent=text[id];
  $('prev').disabled=prev===0;
  $('prev').onclick=()=>loadPage(parent||sequence[prev-1]);
  const next=id==='rejected'?null:({list:'detail',detail:'won',timeout:'rush',rules:'detail',auth:'register',address:'form',giftDetail:'rush'})[id]||sequence[prev+1];
  $('next').textContent=next?'下一节点 ›':'返回交互图';
  $('next').onclick=()=>next?loadPage(next):leave();
  const frame=document.createElement('iframe');
  frame.title='会员端 · '+text[id];
  frame.setAttribute('data-member-flow','');
  frame.src=stepURL(id);
  screen.replaceChildren(frame);
}
function experience(id){
  if(!player.open){
    history.pushState({viewer:true},'',location.href);
    player.showModal();
  }
  loadPage(id);
}
function leave(){if(history.state?.viewer)history.back();else player.close()}
player.oncancel=e=>{e.preventDefault();leave()};
player.onclick=e=>{if(e.target===player)leave()};
player.onclose=()=>{
  screen.replaceChildren();
  sourceButton?.focus({preventScroll:true});
};
$('leave').onclick=leave;
$('reload').onclick=()=>loadPage(now);
$('start').onclick=()=>{sourceButton=$('start');experience('intro')};
window.addEventListener('popstate',()=>{if(player.open)player.close();else if(history.state?.viewer){player.showModal();loadPage(now||'intro')}});
$('compact').onclick=()=>{
  const on=document.body.classList.toggle('compact');
  $('compact').setAttribute('aria-pressed',String(on));
  layout();
};
let draft;
const form=$('conditions'),panel=$('config');
function conditions(){
  form.replaceChildren();
  for(const key of ['period','project','method','deposit','refund','days','gift','flow']){
    if(['deposit','refund'].includes(key)&&draft.method==='once')continue;
    if(key==='refund'&&draft.deposit==='none')continue;
    if(key==='days'){
      if(draft.period!=='long'&&draft.method!=='zero'&&(draft.method==='once'||draft.deposit==='none'))continue;
      const field=document.createElement('label');
      field.innerHTML='<b>到店有效期</b><input type="number" inputmode="numeric" min="1" max="36500" required> 天';
      const input=field.querySelector('input');
      input.value=draft.days;
      input.oninput=()=>{draft.days=input.value};
      form.append(field);
      continue;
    }
    const group=document.createElement('fieldset');
    group.innerHTML='<legend>'+titles[key]+'</legend>';
    const options=document.createElement('div');
    for(const [value,name] of Object.entries(labels[key])){
      const b=document.createElement('button');
      b.type='button';b.dataset.option=key;b.dataset.value=value;
      b.setAttribute('aria-pressed',String(value===draft[key]));
      if(key==='project')b.innerHTML='<i class="'+value+'"></i>';
      b.append(name);
      b.onclick=()=>{
        draft[key]=value;
        conditions();
        form.querySelector('[data-option='+key+'][aria-pressed=true]').focus({preventScroll:true});
      };
      options.append(b);
    }
    group.append(options);form.append(group);
  }
}
function settings(){
  draft={...config,copies:{...config.copies}};
  conditions();panel.showModal();form.parentElement.scrollTop=0;
}
$('scenario').onclick=$('settings').onclick=settings;
$('cancel').onclick=()=>panel.close();
$('reset').onclick=()=>{draft={...defaults,copies:{}};conditions()};
$('project-template').onclick=()=>{
  if(!form.reportValidity())return;
  ProjectCopy.open({
    plan:{name:labels.project[draft.project],payment:{introCopy:draft.copies[draft.project]}},
    preview:copy=>({url:stepURL('intro',draft,copy),dispose(){}}),
    save:copy=>{draft.copies[draft.project]=copy;$('project-template').textContent='模板已设置'}
  });
};
panel.onclose=()=>{$('project-template').textContent='模板设置'};
form.onsubmit=e=>{
  e.preventDefault();
  config=draft;
  const url=new URL(location.href);
  writeConfig(url,config);
  const changes={};
  for(const [key,copy] of Object.entries(config.copies)){
    const diff=Object.fromEntries(Object.keys(BeautyCopy.template).filter(k=>copy[k]!==BeautyCopy.template[k]).map(k=>[k,copy[k]]));
    if(Object.keys(diff).length)changes[key]=diff;
  }
  if(Object.keys(changes).length)url.searchParams.set('copies',JSON.stringify(changes));else url.searchParams.delete('copies');
  history.replaceState(null,'',url);panel.close();draw();
};
function highlight(){
  const current=window.scrollY+innerHeight>=document.documentElement.scrollHeight-3?3:[...document.querySelectorAll('#stages section')].filter(s=>s.getBoundingClientRect().top<=innerHeight*.36).length;
  document.querySelectorAll('.bar a').forEach((a,i)=>a.classList.toggle('active',i===Math.max(0,current-1)));
}
window.addEventListener('scroll',highlight,{passive:true});
new ResizeObserver(layout).observe($('canvas'));
draw();highlight();
})();
