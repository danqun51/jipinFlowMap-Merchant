// 交互稿按同源浏览器保存，按提交时的维护对象与员工归属记账。
(function(root){
  const prefix='flowmap:channel:demo:v1:',key=prefix+'reviews';
  function read(k,d){
    try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}
  }
  const day=at=>new Date(Date.parse(at)+28800000).toISOString().slice(0,10);
  function cycle(){
    const months=read(prefix+'reviewMonths',3);
    return Number.isInteger(months)&&months>=1&&months<=12?months:3;
  }
  function period(at,months=cycle()){
    const [year,m]=day(at).split('-').map(Number),i=Math.floor((m-1)/months);
    const date=m=>year+'-'+String(m).padStart(2,'0')+'-01';
    return {from:date(1+i*months),until:(i+1)*months>=12?(year+1)+'-01-01':date(1+(i+1)*months),
      title:year+'年'+(months===3?'第'+(i+1)+'季度':(1+i*months)+'至'+Math.min(12,(i+1)*months)+'月')};
  }
  function records(){
    const rows=read(key,[]);
    return Array.isArray(rows)?rows.filter(row=>row&&Number.isFinite(Date.parse(row.at))):[];
  }
  const same=(r,ctx)=>r.kind===ctx.kind&&r.target===ctx.target;
  function existing(ctx,at){
    const p=period(at);
    return records().find(r=>same(r,ctx)&&((day(r.at)>=p.from&&day(r.at)<p.until)||(day(at)>=r.from&&day(at)<r.until)));
  }
  function employee(ctx){
    if(ctx.agentId||ctx.kind==='partner')return '';
    const s=read('flowmap:office:v1:headquarters:demo',null);
    if(s){
      const staff=s.assignments.findLast(a=>a.target===ctx.target)?.staff;
      return !s.marketRestricted||s.participants.some(p=>p.id===staff)?staff||'':'';
    }
    return ({'agent-huaxi':'demo-headquarters-business-01','agent-yuzhong':'demo-headquarters-manager-01',
      'admin-store-05':'demo-headquarters-business-01','admin-store-06':'demo-headquarters-manager-01'})[ctx.target]||'';
  }
  function submit(ctx,good,text,at=new Date().toISOString()){
    if(!ctx.target||!['agency','direct','partner'].includes(ctx.kind)||!ctx.demo)throw Error('当前账号不可点评');
    if(existing(ctx,at))throw Error('本期已点评，下期可再次评价');
    const staff=employee(ctx);
    const row={...period(at),id:ctx.kind+'|'+ctx.target+'|'+at,kind:ctx.kind,target:ctx.target,name:ctx.name,staff,
      agentId:ctx.agentId||'',good:!!good,text:text.trim().slice(0,300),at};
    localStorage.setItem(key,JSON.stringify([...records(),row]));
    return row;
  }
  function open(context){
    const ctx=context();
    if(!ctx?.demo||!ctx.target)return;
    const at=new Date().toISOString(),prior=existing(ctx,at);
    const dial=document.createElement('dialog');
    dial.style.cssText='width:min(90vw,420px);border:0;border-radius:20px;padding:20px;color:#24465d';
    dial.innerHTML='<form style="display:grid;gap:14px"><b>维护服务点评</b><strong></strong><span></span>'+
      '<div><label><input type="radio" name="score" value="good" required> 好评</label>　　 <label><input type="radio" name="score" value="bad" required> 差评</label></div>'+
      '<textarea style="font:inherit;padding:12px;border-radius:12px" rows="4" placeholder="写下评价，留空仅记录点赞或不满意" maxlength="300"></textarea>'+
      '<small role="status">每 '+cycle()+' 个月可评一次，提交后本期不能重复点评。</small>'+
      '<button style="border:none;background:#207da6;color:white;padding:12px;border-radius:10px">提交点评</button><button type="button" style="padding:10px">关闭</button></form>';
    const form=dial.querySelector('form'),msg=form.querySelector('small'),text=form.querySelector('textarea');
    form.querySelector('strong').textContent=ctx.name+' · '+period(at).title;
    form.querySelector('span').textContent=ctx.agentId?'评价所属代理商服务':'评价总部维护服务';
    const show=r=>{
      form.elements.score.value=r.good?'good':'bad';
      text.value=r.text|| (r.good?'点赞':'不满意');
      for(const el of form.querySelectorAll('input,textarea,button:first-of-type'))el.disabled=true;
      msg.textContent='已点评 · '+new Date(r.at).toLocaleString('zh-CN')+'，下次可评 '+r.until;
    };
    if(prior)show(prior);
    form.lastElementChild.onclick=()=>dial.close();
    form.onsubmit=e=>{
      e.preventDefault();
      try{
        const fresh=context();
        if(!fresh||!same(ctx,fresh)||ctx.agentId!==fresh.agentId)throw Error('账号已切换，请重新打开');
        show(submit(fresh,form.elements.score.value==='good',text.value));
      }catch(e){msg.textContent=e.message;}
    };
    dial.onclose=()=>dial.remove();
    document.body.appendChild(dial);dial.showModal();
  }
  root.ServiceFeedback={records,period,cycle,submit,open};
})(globalThis);
