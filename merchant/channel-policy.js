// 交互稿共用的合同日历与规则。日期内部统一为 [from, until)，结束日显示前一天。
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ChannelPolicy=api;
})(globalThis,function(){
  'use strict';
  const iso=d=>d.toISOString().slice(0,10);
  const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&iso(new Date(s))===s;
  const shift=(s,n)=>iso(new Date(Date.parse(s)+86400000*n));
  function month(s,n){
    const [y,m,d]=s.split('-').map(Number);
    const end=new Date(Date.UTC(y,m+n,0)).getUTCDate();
    return iso(new Date(Date.UTC(y,m+n-1,Math.min(d,end))));
  }
  function quarters(year){
    return Array.from({length:4},(_,i)=>{
      const from=iso(new Date(Date.UTC(year,i*3,1))),until=month(from,3);
      return {key:year+'Q'+(i+1),title:'第 '+(i+1)+' 季度',from,until,due:shift(until,-1)};
    });
  }
  function calendar({start,end,delay=0,year,renewed='',agency=false}){
    const begin=date(start)?month(start,delay):'';
    const expires=date(end)?shift(end,1):'';
    const months=begin?Array.from({length:3},(_,i)=>{
      const from=month(start,delay+i),until=month(start,delay+i+1);
      return {from,until,due:shift(until,-1),title:'第 '+(i+1)+' 个月',reason:expires&&until>expires?'合同期不足':''};
    }):[];
    const after=months[2]?.until;
    const rows=quarters(year).map(q=>{
      let reason='';
      if(start&&q.until<=start)reason=agency?'合作前':'开店前';
      else if(after&&q.from<after)reason=agency?'新代理商月度跟进':q.until<=begin?'培训期':'新店维护期';
      else if(expires&&q.from>=expires)reason='合同期外';
      else if(expires&&q.until>expires||date(renewed)&&q.from<renewed&&q.until>renewed)reason='不足整季';
      return {...q,reason};
    });
    return {months,rows,after};
  }
  function plan(start,end,total){
    if(!date(start)||!date(end)||end<start||!Number.isSafeInteger(total)||total<0)throw Error('请核对合作日期和开发店数');
    const qs=[];
    for(let y=+start.slice(0,4);y<=+end.slice(0,4);y++)
      qs.push(...quarters(y).filter(q=>q.until>start&&q.from<=end));
    return qs.map((q,i)=>({...q,target:Math.floor(total/qs.length)+(i<total%qs.length?1:0)}));
  }
  const defaults={activity:[0,0,0],stars:[0,0,0,0,0],agency:[0,0,0,0],thresholds:[30,50,70],loss:[0,0,0]};
  function development(done,target,c=defaults){
    const pct=target>0?done*100/target:null;
    const k=pct==null?-1:c.thresholds.findIndex(n=>pct<n);
    return {pct,loss:k<0?0:c.loss[k]};
  }
  // 按已知档位计算完整季度。降级由降级规则单独记账。
  function stalled(kind,before,after,c=defaults){
    if(!Number.isInteger(before)||!Number.isInteger(after)||after!==before)return 0;
    return c[kind]?.[before-(kind==='agency'?1:0)]||0;
  }
  const prefix='flowmap:channel:demo:v1:';
  function read(key,fallback=null){
    try{return JSON.parse(localStorage.getItem(prefix+key))??fallback;}catch{return fallback;}
  }
  function save(key,value){
    try{localStorage.setItem(prefix+key,JSON.stringify(value));}
    catch{throw Error('本机保存失败，请检查可用空间后重试');}
  }
  const delay=()=>[1,2].includes(read('delay'))?read('delay'):0;
  function quarterLoss(kind,events,asOf,year,contract={}){
    const c=read('points',defaults);
    if(!c[kind]?.some(n=>n>0)||!date(asOf))return [];
    const byStore=new Map(),lines=[];
    for(const e of events){
      if(!Number.isInteger(e.value)||!Number.isFinite(Date.parse(e.at)))continue;
      const day=iso(new Date(Date.parse(e.at)+28800000)),id=e.storeId||'';
      if(!byStore.has(id))byStore.set(id,[]);
      byStore.get(id).push({...e,day});
    }
    for(const [id,rows] of byStore){
      rows.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
      const first=+rows[0].day.slice(0,4),last=+asOf.slice(0,4);
      const years=year?[year]:Array.from({length:Math.max(0,last-first+1)},(_,i)=>first+i);
      for(const y of years){
        const plan=calendar({year:y,delay:delay(),...contract});
        for(const q of plan.rows){
          if(q.reason||q.until>asOf)continue;
          const before=rows.findLast(r=>r.day<q.from),after=rows.findLast(r=>r.day>=q.from&&r.day<q.until);
          const loss=stalled(kind,before?.value,after?.value??before?.value,c);
          if(loss)lines.push({storeId:id,period:q.key,at:q.due+'T23:59:59+08:00',points:-loss,kind:'stalled',
            label:q.key+' · '+(kind==='activity'?['僵尸','不活跃','比较活跃','非常活跃'][before.value]+'未改善':before.value+' 星未升星')});
        }
      }
    }
    return lines;
  }
  const grades=['diamond','gold','silver','bronze','ordinary'];
  const allowed=tier=>grades.includes(tier===null?'ordinary':tier)&&read('claim',['diamond']).includes(tier===null?'ordinary':tier);
  const names=['基础功能','旗舰功能','增值功能','全功能'];
  const types=['普通店','中大型店','连锁店'];
  const goodsNames=['全功能','豪华版功能'];
  function prices(owner,method='cash'){
    const goods=method==='goods',key=goods?'goodsPrices:':'prices:';
    const preset={mode:'type',notes:(goods?goodsNames:names).map(()=>''),amounts:types.map(()=>goods?[3000,5000]:[3000,7000,4000,10000])};
    return read(key+owner,read(key+'headquarters',preset));
  }
  function offers(owner,category,method='cash'){
    const c=prices(owner,method),index=c.mode==='flat'?0:['chain','branch'].includes(category)?2:category==='large'?1:0;
    return (method==='goods'?goodsNames:names).map((name,i)=>({name,note:c.notes[i],amountCents:Math.round(c.amounts[index][i]*100)}));
  }
  function developmentTasks(today,paid){
    const tasks=read('developerTargets',{agency:[1,3],store:[0,0]});
    const quarter=quarters(+today.slice(0,4))[Math.floor((+today.slice(5,7)-1)/3)];
    return ['agency','store'].map(kind=>({kind,values:[today.slice(0,7)+'-01',quarter.from].map((from,i)=>{
      const target=tasks[kind][i],done=paid[kind].filter(day=>date(day)&&day>=from&&day<=today).length;
      return {target,done,remaining:Math.max(0,target-done)};
    })}));
  }
  return {developmentTasks,quarterLoss,month,date,shift,quarters,calendar,plan,defaults,development,stalled,read,save,delay,allowed,grades,names,goodsNames,types,prices,offers};
});
