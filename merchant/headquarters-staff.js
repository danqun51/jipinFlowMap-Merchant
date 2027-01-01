// 总部及独立代理商的人员申请、审核和停用记录；各单位独立校验，正式操作权限由服务端核验。
(function(root){
  'use strict';
  function forOrganization(organizationId='headquarters'){
    if(typeof organizationId!=='string'||!/^[A-Za-z0-9:_-]{1,128}$/.test(organizationId))throw Error('人员所属单位无效');
    const ownerRole=organizationId==='headquarters'?'总部':'代理商';
  const roles=Object.freeze({'总管':'职业经理人','业务':'业务员','员工':'内勤员工'});
  const registration=Object.freeze({role:'员工',position:'员工'});
  const states=Object.freeze({pending:'待审核',active:'已开通',rejected:'已拒绝',disabled:'已停用'});
  const copy=value=>JSON.parse(JSON.stringify(value));
  const text=(value,max=100)=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const at=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  const fields=['id','accountId','organizationId','name','phone','submittedAt','mode','remark','requestId'];
  const actorValid=actor=>actor&&text(actor.accountId,128)&&text(actor.name,60)&&actor.organizationId===organizationId&&[ownerRole,'申请人'].includes(actor.role);
  function validAccount(item,mode){
    if(!['demo','live'].includes(mode))return false;
    if(!item||!text(item.id,160)||!text(item.accountId,128)||item.organizationId!==organizationId||!text(item.name,60)||!/^1\d{10}$/.test(item.phone)||!Object.hasOwn(roles,item.role)||!text(item.position,60)||item.mode!==mode||!at(item.submittedAt)||!Object.hasOwn(states,item.status)||!Number.isSafeInteger(item.version)||item.version<0||typeof item.remark!=='string'||item.remark.length>200||!text(item.requestId,160)||!Array.isArray(item.history)||item.history.length!==item.version+1)return false;
    const firstPosition=item.history.find(event=>event?.action==='position');
    let status='',currentRole=firstPosition?.fromRole||item.role,currentPosition=firstPosition?.fromPosition||item.position,previous=Date.parse(item.submittedAt);
    if(!Object.hasOwn(roles,currentRole)||!text(currentPosition,60))return false;
    for(const event of item.history){
      if(!event||!at(event.at)||Date.parse(event.at)<previous||!actorValid(event.actor)||typeof event.reason!=='string'||event.reason.length>200||/[\u0000-\u001f\u007f]/.test(event.reason))return false;
      if(event.action==='apply'&&!status)status='pending';
      else if(event.action==='approve'&&status==='pending'&&event.actor.role===ownerRole)status='active';
      else if(event.action==='position'&&status==='active'&&event.actor.role===ownerRole&&text(event.reason,200)&&event.fromRole===currentRole&&event.fromPosition===currentPosition&&Object.hasOwn(roles,event.toRole)&&text(event.toPosition,60)&&(event.toRole!==currentRole||event.toPosition!==currentPosition)){currentRole=event.toRole;currentPosition=event.toPosition;}
      else if(event.action==='reject'&&status==='pending'&&event.actor.role===ownerRole&&text(event.reason,200))status='rejected';
      else if(event.action==='disable'&&status==='active'&&event.actor.role===ownerRole&&event.actor.accountId!==item.accountId&&text(event.reason,200))status='disabled';
      else if(event.action==='reactivate'&&status==='disabled'&&event.actor.role===ownerRole&&event.actor.accountId!==item.accountId&&text(event.reason,200))status='active';
      else return false;
      previous=Date.parse(event.at);
    }
    return status===item.status&&currentRole===item.role&&currentPosition===item.position;
  }
  function valid(state,mode){
    if(!['demo','live'].includes(mode))return false;
    if(!state||state.schemaVersion!==1||state.mode!==mode||organizationId!=='headquarters'&&state.organizationId!==organizationId||!Array.isArray(state.accounts)||state.accounts.length>5000)return false;
    const ids=new Set(),phones=new Set(),accounts=new Set();
    return state.accounts.every(item=>validAccount(item,mode)&&!ids.has(item.id)&&!phones.has(item.phone)&&!accounts.has(item.accountId)&&(ids.add(item.id),phones.add(item.phone),accounts.add(item.accountId),true));
  }
  function seed(mode='demo',members=[]){
    const state={schemaVersion:1,mode,...(organizationId==='headquarters'?{}:{organizationId}),accounts:[]};if(mode!=='demo')return state;
    if(organizationId!=='headquarters'){const operator={accountId:'demo-owner:'+organizationId,name:'代理商负责人',role:ownerRole,organizationId},date='2026-10-18T00:00:00.000Z';state.accounts=members.filter(item=>item.organizationId===organizationId).map(person=>({id:'staff:'+person.accountId,accountId:person.accountId,organizationId,name:person.name,phone:person.phone,role:'业务',position:'业务员',mode,submittedAt:date,status:'active',version:1,remark:'本代理商已开通的示例业务员',requestId:'seed:'+person.accountId,history:[{action:'apply',at:date,actor:operator,reason:'示例人员登记'},{action:'approve',at:date,actor:operator,reason:'示例审核开通'}]}));if(!valid(state,mode))throw Error('本单位示例人员资料无效');return state;}
    const operator={accountId:'demo-headquarters-owner',name:'总部负责人',role:ownerRole,organizationId:organizationId},date='2026-10-18T00:00:00.000Z';
    state.accounts=[['demo-headquarters-manager-01','示例职业经理人','13900001041','总管'],['demo-headquarters-business-01','示例总部业务员','13900001035','业务']].map(([accountId,name,phone,role])=>({id:'staff:'+accountId,accountId,organizationId:organizationId,name,phone,role,position:roles[role],mode,submittedAt:date,status:'active',version:1,remark:'已开通的示例账号',requestId:'seed:'+accountId,history:[{action:'apply',at:date,actor:operator,reason:'示例人员登记'},{action:'approve',at:date,actor:operator,reason:'示例审核开通'}]}));
    return state;
  }
  function submit(state,input,actor,now,protectedPhone){
    if(!valid(state,'demo'))throw Error('人员账号记录读取失败');
    if(input&&(input.role!==registration.role||input.position!==registration.position))throw Error('新注册人员默认为员工，审核通过后再更改职位');
    if(!input||!text(input.name,60)||!/^1\d{10}$/.test(input.phone)||input.phone===protectedPhone||!Object.hasOwn(roles,input.role)||!text(input.position,60)||typeof input.remark!=='string'||input.remark.length>200||/[\u0000-\u001f\u007f]/.test(input.remark)||!text(input.requestId,160)||!actorValid(actor)||!at(now))throw Error('请填写有效的姓名、手机号、职位及申请角色');
    const existing=state.accounts.find(item=>item.requestId===input.requestId);
    if(existing){if(['name','phone','role','position','remark'].some(key=>existing[key]!==input[key]))throw Error('申请内容已变化，请重新提交');return{state:copy(state),account:copy(existing)};}
    if(state.accounts.some(item=>item.phone===input.phone))throw Error('该手机号已有人员记录，请先查询审核或停用状态');
    const account={id:'staff:'+input.requestId,accountId:(organizationId==='headquarters'?'hq-staff:':organizationId+':staff:')+input.requestId,organizationId:organizationId,mode:'demo',name:input.name,phone:input.phone,role:input.role,position:input.position,remark:input.remark,requestId:input.requestId,status:'pending',version:0,submittedAt:now,history:[{action:'apply',at:now,actor:copy(actor),reason:input.remark}]};
    const next=copy(state);next.accounts.push(account);if(!valid(next,'demo'))throw Error('申请内容无效，未开通账号');return{state:next,account:copy(account)};
  }
  function change(state,id,version,action,actor,reason,now){
    if(!valid(state,'demo')||!actorValid(actor)||actor.role!==ownerRole)throw Error('仅本单位负责人可审核或停用人员账号');
    const next=copy(state),item=next.accounts.find(value=>value.id===id);
    if(!item||item.version!==version)throw Error('人员记录已更新，请刷新后核对');
    const allowed={approve:['pending','active'],reject:['pending','rejected'],disable:['active','disabled'],reactivate:['disabled','active']}[action];
    if(!allowed||item.status!==allowed[0]||item.accountId===actor.accountId)throw Error('当前账号状态不能办理此操作');
    if(typeof reason!=='string'||reason.length>200||/[\u0000-\u001f\u007f]/.test(reason)||action!=='approve'&&!text(reason,200)||!at(now))throw Error('请填写审核或离职停用原因');
    const when=new Date(Math.max(Date.parse(now),Date.parse(item.history.at(-1).at))).toISOString();
    item.status=allowed[1];item.version++;item.history.push({action,actor:copy(actor),reason,at:when});if(!valid(next,'demo'))throw Error('人员状态变更无效');return{state:next,account:copy(item)};
  }
  function assign(state,id,version,input,actor,now){
    if(!valid(state,'demo')||!actorValid(actor)||actor.role!==ownerRole)throw Error('仅本单位负责人可调整员工职位');
    const next=copy(state),item=next.accounts.find(value=>value.id===id);
    if(!item||item.version!==version)throw Error('人员记录已更新，请刷新后核对');
    if(item.status!=='active')throw Error('只有在职员工可以调整职位');
    if(!input||!Object.hasOwn(roles,input.role)||!text(input.position,60)||!text(input.reason,200)||!at(now))throw Error('请选择员工角色并填写职位和调整说明');
    if(input.role===item.role&&input.position===item.position)throw Error('职位和角色没有变化');
    const when=new Date(Math.max(Date.parse(now),Date.parse(item.history.at(-1).at))).toISOString(),event={action:'position',actor:copy(actor),reason:input.reason,at:when,fromRole:item.role,fromPosition:item.position,toRole:input.role,toPosition:input.position};
    item.role=input.role;item.position=input.position;item.version++;item.history.push(event);if(!valid(next,'demo'))throw Error('职位调整内容无效');return{state:next,account:copy(item)};
  }
  function merge(state,items,mode){
    if(!valid(state,mode)||!Array.isArray(items))throw Error('人员账号数据无效');
    const next=copy(state),seen=new Set();
    for(const item of items){
      if(!validAccount(item,mode)||seen.has(item.id))throw Error('人员账号回执不完整');seen.add(item.id);
      const old=next.accounts.find(value=>value.id===item.id);
      if(old){
        const appendedPosition=item.history.slice(old.history.length).some(event=>event.action==='position');
        if(item.version<old.version||fields.some(key=>canonical(item[key])!==canonical(old[key]))||(!appendedPosition&&(item.role!==old.role||item.position!==old.position))||old.history.some((event,index)=>canonical(event)!==canonical(item.history[index])))throw Error('不能改写人员身份或历史审核记录');
        if(item.version===old.version&&canonical(item)!==canonical(old))throw Error('人员版本未更新，请核对后台状态');
        Object.assign(old,copy(item));
      }else next.accounts.push(copy(item));
    }
    if(!valid(next,mode))throw Error('人员账号或手机号重复');return next;
  }
  function profile(item){return {accountId:item.accountId,name:item.name,phone:item.phone,position:item.position,role:item.role,organizationId:organizationId,accountType:item.role==='总管'?'main':'business',mode:item.mode,staffAccountId:item.id};}
  function access(state,person,role){
    if(!valid(state,person.mode)||person.role&&person.role!==role)return false;
    const item=state.accounts.find(value=>value.id===person.staffAccountId||value.accountId===person.accountId||value.phone===person.phone);
    if(item)return item.status==='active'&&item.role===role&&item.accountId===person.accountId&&person.accountType===(role==='总管'?'main':'business');
    return role!=='员工'&&!(role==='总管'&&organizationId!=='headquarters')&&!person.staffAccountId&&(role===ownerRole||person.mode==='live')&&(!person.role||person.role===role);
  }
  const api=Object.freeze({roles,states,registration,seed,valid,validAccount,submit,change,assign,merge,profile,access,canonical,forOrganization});return api;
  }
  const api=forOrganization();
  if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.MerchantHeadquartersStaff=api;
})(typeof window==='object'?window:null);
