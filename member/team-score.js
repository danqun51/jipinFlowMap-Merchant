/* 两端共用的门店演示数据，只在当前浏览器中保存。 */
(function(w){
  'use strict';
  const key='jixiao.demo.store.performance.v1';
  const titles={staff:'员工',manager:'店长',admin:'管理员'};
  const levels=['待提升','合格','优秀','卓越'];
  const people=[
    ['he','贺宁','manager',96,'su'],['ye','叶青','staff',78,'he'],['lin','林晓','manager',83,'su'],
    ['chen','陈安','staff',99,'he'],['zhou','周沐','staff',58,'lin'],['su','苏棠','admin',101,''],
    ['xu','许禾','staff',60,'he'],['song','宋迦','staff',60,'lin'],['tang','唐妙','staff',60,'he'],
    ['desk','林小满','staff',82,'he'],
    ['cao','陈宇','staff',88,'he'],['li','李木子','staff',76,'he'],['gao','高宇','staff',95,'lin'],
    ['wang','王强','staff',97,'lin'],['lily','王莉','staff',102,'he'],['jing','陈静','staff',89,'he']
  ].map(([id,name,role,start,boss])=>({id,name,role,start,boss}));
  const events={
    staff:{verify:['服务审核通过',2],audit:['审核成功',2],late:['逾期未审核',-2],service:['项目活动 · 人工服务',2],good:['顾客好评',2],bad:['顾客差评',-2],praise:['好评附评论',1],critique:['差评附评论',-1],share:['分享活动成功',1],sms:['人工坐席短信维护',1],missSms:['未短信维护（审核通过时）',-1],call:['合规坐席电话',1],missCall:['遗漏坐席电话',-1],sale:['收银订单成交',3]},
    manager:{complaint:['员工投诉',-3],staffPraise:['员工好评',2],customerBad:['顾客投诉',-3],customerGood:['顾客好评',2],stalled:['员工超过三个月未升级',-1],up:['店员每升一级',2],down:['店员每降一级',-2]},
    admin:{complaint:['员工投诉',-3],up:['店长每升一级',2],down:['店长每降一级',-2]}
  };
  const member=id=>people.find(p=>p.id===id);
  const moneyKey={audit:'auditReward',verify:'serviceReward',service:'serviceReward',call:'phoneReward',sms:'smsReward',late:'auditFine',missCall:'phoneFine',missSms:'smsFine',bad:'serviceFine'};
  function read(){
    let v;try{v=JSON.parse(localStorage.getItem(key))}catch{}
    v=v&&v.version===1?v:{version:1,rules:Object.fromEntries(Object.entries(events).map(([role,group])=>[role,{limits:[60,80,100],points:Object.fromEntries(Object.entries(group).map(([k,a])=>[k,a[1]]))}])),scores:{},excluded:[],ledger:[],rates:{},reviews:{},processed:{}};
    for(const [role,group] of Object.entries(events)){
      for(const [k,[,points]] of Object.entries(group))v.rules[role].points[k]??=points;
    }
    return v;
  }
  function save(v){
    try{localStorage.setItem(key,JSON.stringify(v));}catch{return false}
    w.dispatchEvent(new Event('score-change'));return true;
  }
  function grade(id,role,v=read()){
    const person=member(id);if(!person)return null;
    const score=v.scores[id]?.[role]??(person.role===role?person.start:60);
    const tier=v.rules[role].limits.filter(t=>score>=t).length;
    return {tier,score,label:levels[tier]+titles[role],enabled:!v.excluded.includes(id)||role!=='staff'};
  }
  function post(v,id,role,action,why,units=1){
    const person=member(id),old=grade(id,role,v);
    if(!old?.enabled||!events[role][action])return;
    const delta=units*(action==='stalled'?-(v.rules.manager.stagnation||[2,1,0,0])[old.tier]:v.rules[role].points[action]);
    const score=Math.min(120,Math.max(0,old.score+delta));
    v.scores[id]={...v.scores[id],[role]:score};
    const current=grade(id,role,v);
    const field=moneyKey[action];
    const amount=Number(v.rates[old.tier]?.[field]||0);
    const cash=field?.endsWith('Fine')?-amount:amount;
    v.ledger.unshift({id,role,action,why,points:score-old.score,score,before:old.label,after:current.label,cash,time:Date.now()});
    const step=current.tier-old.tier;
    if(step>0&&role==='staff')(v.lastPromotion??={})[id]=Date.now();
    if(step&&person.boss&&person.role===role){
      const boss=member(person.boss);
      post(v,boss.id,boss.role,step>0?'up':'down',person.name+' · '+old.label+' → '+current.label,Math.abs(step));
    }
    if(action==='complaint'&&role==='manager'&&person.boss)post(v,person.boss,'admin','complaint',person.name+'门店投诉');
  }
  function record(id,action,ref,why){
    const v=read(),person=member(id);
    if(!person||v.processed[ref])return false;
    const job=person.role==='manager'&&Object.hasOwn(events.staff,action)?'staff':person.role;
    if(!Object.hasOwn(events[job],action)||!grade(id,job,v).enabled)return false;
    post(v,id,job,action,why);v.processed[ref]=true;return save(v);
  }
  // 只处理有明确考核起点的店员，同一未升级周期每人只记一次。
  function checkProgress(now=Date.now()){
    const v=read();
    v.lastPromotion??={};
    let changed=false;
    for(const p of people.filter(p=>p.role==='staff'&&!['xu','song','tang'].includes(p.id))){
      if(v.excluded.includes(p.id)){if(v.lastPromotion[p.id]){delete v.lastPromotion[p.id];changed=true}continue}
      if(!v.lastPromotion[p.id]){v.lastPromotion[p.id]=now;changed=true;continue}
      const start=v.lastPromotion[p.id],t=new Date(start),day=t.getDate();
      t.setDate(1);t.setMonth(t.getMonth()+3);
      t.setDate(Math.min(day,new Date(t.getFullYear(),t.getMonth()+1,0).getDate()));
      const ref='stalled.'+p.id+'.'+start;
      if(now>+t&&!v.processed[ref]){
        post(v,p.boss,'manager','stalled',p.name+'超过三个月未升级');
        v.processed[ref]=true;changed=true;
      }
    }
    if(changed)save(v);
  }
  function policy(v=read()){
    const s=v.service||{};
    const gifts=s.gifts||[{id:'sample',name:s.gift||'水润护理礼盒',spec:'到店领取 · 一份',image:s.image||'../member/assets/draw/real/giftbox.png',stock:12}];
    return {type:'points',points:10,delay:1,...s,perStaff:false,days:s.days||(s.months||3)*30,gifts};
  }
  function review(ref,id,mood,comment,reward,title){
    const v=read(),person=member(id);
    if(!person||!['good','bad'].includes(mood)||v.reviews[ref])return false;
    const s=policy(v);
    if(ref.startsWith('general.')&&Object.entries(v.reviews).some(([k,r])=>k.startsWith('general.')&&(!s.perStaff||r.id===id)&&r.time+s.days*86400000>Date.now()))return false;
    const available=s.gifts.filter(g=>g.stock>0&&g.enabled!==false);
    if(!reward&&s.type==='gift'&&available.length){
      const g=available[Math.floor(Math.random()*available.length)];
      const until=new Date(),d=until.getDate();until.setDate(1);until.setMonth(until.getMonth()+s.delay);
      until.setDate(Math.min(d,new Date(until.getFullYear(),until.getMonth()+1,0).getDate()));
      reward={gift:g.name,giftId:g.id,until:+until};
      g.stock--;v.service=s;
    }
    reward??={points:s.points||10};
    v.reviews[ref]={id,mood,comment,time:Date.now(),reward,title,ref};
    if(person.role==='staff'&&person.boss)post(v,person.boss,'manager',mood==='good'?'customerGood':'customerBad','门店服务评价');
    if(person.role==='manager')post(v,id,'manager',mood==='good'?'customerGood':'customerBad','门店服务评价');
    if(person.role==='staff'||person.role==='manager'&&!v.excluded.includes(id)){
      post(v,id,'staff',mood,'顾客评价');
      if(comment)post(v,id,'staff',mood==='good'?'praise':'critique','顾客评论');
    }
    return save(v);
  }
  function badge(id,role,v=read()){
    const p=member(id);if(!p)return '';
    const g=grade(id,role||p.role,v);
    return '<span class="team-badge team-tier-'+g.tier+'">'+(g.enabled?g.label:'未参与考核')+'</span>';
  }
  w.TeamScore={checkProgress,policy,read,save,record,review,post,people,member,grade,badge,events,titles,levels,key};
})(window);
