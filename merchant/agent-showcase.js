(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantAgentShowcase=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const text=(value,max)=>typeof value==='string'&&value===value.trim()&&!!value&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value),id=value=>typeof value==='string'&&/^[A-Za-z0-9:_-]{1,128}$/.test(value),at=value=>typeof value==='string'&&Number.isFinite(Date.parse(value)),keys=(value,allowed)=>value&&Object.keys(value).every(key=>allowed.includes(key));
  const actorValid=actor=>actor&&actor.organizationId==='headquarters'&&['总部','总管','业务'].includes(actor.role)&&text(actor.accountId,128)&&text(actor.name,60),manager=actor=>actorValid(actor)&&['总部','总管'].includes(actor.role);
  const inviterValid=actor=>actorValid(actor)||actor&&actor.role==='代理商'&&id(actor.organizationId)&&actor.organizationId!=='headquarters'&&text(actor.accountId,128)&&text(actor.name,60);
  const invitationValid=invite=>keys(invite,['schemaVersion','id','mode','developer','target','createdAt'])&&invite.schemaVersion===1&&id(invite.id)&&['demo','live'].includes(invite.mode)&&inviterValid(invite.developer)&&at(invite.createdAt)&&(invite.target===null||keys(invite.target,['agentId','company','phone'])&&id(invite.target.agentId)&&text(invite.target.company,60)&&(invite.target.phone===''||/^1\d{10}$/.test(invite.target.phone)))&&(invite.developer.role!=='代理商'||invite.target?.agentId===invite.developer.organizationId);
  function invitation(developer,target,inviteId,mode,now){const result={schemaVersion:1,id:inviteId,mode,developer:copy(developer),target:copy(target),createdAt:now};if(!invitationValid(result))throw Error('当前账号不能生成此代理商的示范店邀请');return result;}
  const targetValid=target=>keys(target,['agentId','company','contact','phone'])&&(target.agentId===''||id(target.agentId))&&text(target.company,60)&&text(target.contact,30)&&/^1\d{10}$/.test(target.phone);
  const grantValid=grant=>keys(grant,['accountId','storeId','token','issuedAt'])&&id(grant.accountId)&&id(grant.storeId)&&typeof grant.token==='string'&&/^[A-Za-z0-9_-]{24,160}$/.test(grant.token)&&at(grant.issuedAt);
  const eventValid=event=>keys(event,['action','actor','note','at'])&&['approved','rejected','disabled'].includes(event.action)&&manager(event.actor)&&typeof event.note==='string'&&event.note===event.note.trim()&&event.note.length<=200&&(!['rejected','disabled'].includes(event.action)||text(event.note,200))&&at(event.at);
  function applicationValid(item){
    if(!keys(item,['schemaVersion','id','requestId','mode','target','storeName','developer','createdAt','status','version','grant','history','inviteId','invitation'])||item.schemaVersion!==1||!id(item.id)||!id(item.requestId)||!['demo','live'].includes(item.mode)||!targetValid(item.target)||!text(item.storeName,60)||!(item.inviteId?inviterValid(item.developer):actorValid(item.developer))||!at(item.createdAt)||!['pending','approved','rejected','disabled'].includes(item.status)||!Array.isArray(item.history)||!item.history.every(eventValid))return false;
    if(item.inviteId){const invite=item.invitation;if(!invitationValid(invite)||item.inviteId!==invite.id||item.mode!==invite.mode||!same(item.developer,invite.developer)||Date.parse(item.createdAt)<Date.parse(invite.createdAt)||invite.target&&(item.target.agentId!==invite.target.agentId||item.target.company!==invite.target.company||invite.target.phone&&item.target.phone!==invite.target.phone))return false;}else if(Object.hasOwn(item,'invitation'))return false;
    if(item.status==='pending')return item.version===0&&item.grant===null&&item.history.length===0;
    const [first,second]=item.history;if(!first||Date.parse(first.at)<Date.parse(item.createdAt))return false;
    if(item.status==='rejected')return item.version===1&&item.grant===null&&item.history.length===1&&first.action==='rejected';
    if(!grantValid(item.grant)||item.grant.issuedAt!==first.at||first.action!=='approved')return false;
    return item.status==='approved'?item.version===1&&item.history.length===1:item.version===2&&item.history.length===2&&second.action==='disabled'&&Date.parse(second.at)>=Date.parse(first.at);
  }
  function apply(fields,developer,applicationId,requestId,mode,now){
    if(!actorValid(developer))throw Error('请使用示范店邀请二维码申请');
    const target={agentId:fields.agentId||'',company:fields.company?.trim(),contact:fields.contact?.trim(),phone:fields.phone?.trim()},result={schemaVersion:1,id:applicationId,requestId,mode,target,storeName:fields.storeName?.trim(),developer:copy(developer),createdAt:now,status:'pending',version:0,grant:null,history:[]};
    if(!applicationValid(result))throw Error('请填写代理商名称、联系人、手机号和示范店名称');return result;
  }
  function review(before,action,actor,note,now,grant=null){
    if(!applicationValid(before)||!manager(actor)||!['approved','rejected','disabled'].includes(action)||action==='disabled'&&before.status!=='approved'||action!=='disabled'&&before.status!=='pending')throw Error('仅总部可审核或停用当前示范店申请');
    const result={...copy(before),status:action,version:before.version+1,grant:action==='approved'?copy(grant):before.grant,history:[...copy(before.history),{action,actor:copy(actor),note:typeof note==='string'?note.trim():note,at:now}]};
    if(!applicationValid(result))throw Error('审核资料不完整，拒绝或停用时请填写说明');return result;
  }
  const headquartersAccountValid=account=>keys(account,['accountId','organizationId','accountType','name','phone'])&&text(account.accountId,128)&&account.organizationId==='headquarters'&&account.accountType==='main'&&text(account.name,60)&&/^1\d{10}$/.test(account.phone);
  const headquartersRegistrationValid=record=>keys(record,['schemaVersion','id','mode','kind','account','actor','registeredAt'])&&record.schemaVersion===1&&id(record.id)&&['demo','live'].includes(record.mode)&&record.kind==='headquarters-existing'&&headquartersAccountValid(record.account)&&actorValid(record.actor)&&record.actor.role==='总部'&&record.actor.accountId===record.account.accountId&&record.actor.name===record.account.name&&at(record.registeredAt);
  const empty=()=>({schemaVersion:1,applications:[],invitations:[],headquartersRegistrations:[]}),targetKey=item=>item.target.agentId?'agent:'+item.target.agentId:'phone:'+item.target.phone;
  function stateValid(state,mode){
    if(!keys(state,['schemaVersion','applications','invitations','headquartersRegistrations'])||state.schemaVersion!==1||!['demo','live'].includes(mode)||!Array.isArray(state.applications)||!state.applications.every(item=>applicationValid(item)&&item.mode===mode))return false;
    const registrations=state.headquartersRegistrations||[];if(!Array.isArray(registrations)||!registrations.every(record=>headquartersRegistrationValid(record)&&record.mode===mode)||new Set(registrations.map(record=>record.id)).size!==registrations.length||new Set(registrations.map(record=>record.account.accountId)).size!==registrations.length)return false;
    const invitations=state.invitations||[];if(!Array.isArray(invitations)||!invitations.every(item=>invitationValid(item)&&item.mode===mode)||new Set(invitations.map(item=>item.id)).size!==invitations.length||state.applications.some(item=>item.inviteId&&!invitations.some(invite=>invite.id===item.inviteId&&same(invite,item.invitation))))return false;const consumed=state.applications.filter(item=>item.inviteId);if(new Set(consumed.map(item=>item.inviteId)).size!==consumed.length)return false;
    const rows=state.applications,open=rows.filter(item=>['pending','approved'].includes(item.status)),grants=rows.filter(item=>item.grant);
    return ['id','requestId'].every(key=>new Set(rows.map(item=>item[key])).size===rows.length)&&new Set(open.map(targetKey)).size===open.length&&new Set(open.map(item=>item.target.phone)).size===open.length&&['accountId','storeId','token'].every(key=>new Set(grants.map(item=>item.grant[key])).size===grants.length);
  }
  const sameTarget=(a,b)=>!!(a.agentId&&b.agentId&&a.agentId===b.agentId)||a.phone===b.phone;
  const openedFor=(state,target)=>state.applications.some(item=>item.grant&&sameTarget(item.target,target));
  function merge(state,item,mode){
    if(!stateValid(state,mode)||!(applicationValid(item)||invitationValid(item)||headquartersRegistrationValid(item))||item.mode!==mode)throw Error('示范店资料待核对，未修改原记录');
    const next=copy(state);next.invitations=next.invitations||[];
    if(headquartersRegistrationValid(item)){const rows=next.headquartersRegistrations||[],before=rows.find(record=>record.account.accountId===item.account.accountId||record.id===item.id);if(before&&!same(before,item))throw Error('总部已有示范注册记录，不能覆盖原账号');if(!before&&rows.length)throw Error('总部示范账号仅可登记一次，请查看现有账号');if(!before)rows.push(copy(item));next.headquartersRegistrations=rows;if(!stateValid(next,mode))throw Error('总部示范注册资料待核对');return next;}
    const addInvite=invite=>{const old=next.invitations.find(row=>row.id===invite.id);if(old&&!same(old,invite))throw Error('示范店二维码归属不能更改');if(!old)next.invitations.push(copy(invite));};
    if(invitationValid(item)){addInvite(item);if(!stateValid(next,mode))throw Error('示范店邀请待核对');return next;}if(item.inviteId)addInvite(item.invitation);
    const index=next.applications.findIndex(row=>row.id===item.id),before=next.applications[index];
    if(before){
      if(same(before,item))return next;
      if(item.version!==before.version+1||!(['pending'].includes(before.status)&&['approved','rejected'].includes(item.status)||before.status==='approved'&&item.status==='disabled')||['schemaVersion','id','requestId','mode','target','storeName','developer','createdAt','inviteId','invitation'].some(key=>!same(before[key],item[key]))||!same(item.history.slice(0,before.history.length),before.history)||before.grant&&!same(before.grant,item.grant))throw Error('示范店申请或开通记录已变化，请刷新');
      next.applications[index]=copy(item);
    }else{if(openedFor(state,item.target))throw Error('本代理商示范店仅可开通一次，停用后不能重新开通，请查看原记录');next.applications.push(copy(item));}
    if(item.grant&&!before?.grant&&state.applications.some(row=>row.id!==item.id&&row.grant&&sameTarget(row.target,item.target)))throw Error('本代理商示范店已开通过，不能重复开通');
    if(!stateValid(next,mode))throw Error('该代理商已有待审核申请或可用示范店，请查看原记录');return next;
  }
  function registerHeadquartersAccount(state,account,actor,recordId,mode,now){
    if(!stateValid(state,mode)||!headquartersAccountValid(account)||!actorValid(actor)||actor.role!=='总部'||actor.accountId!==account.accountId||actor.name!==account.name)throw Error('仅总部负责人可登记自己的现有账号');const existing=(state.headquartersRegistrations||[]).find(record=>record.account.accountId===account.accountId);if(existing)return {registration:copy(existing),state:copy(state)};if((state.headquartersRegistrations||[]).length)throw Error('总部示范账号仅可登记一次，请查看现有账号');
    const registration={schemaVersion:1,id:recordId,mode,kind:'headquarters-existing',account:copy(account),actor:copy(actor),registeredAt:now};if(!headquartersRegistrationValid(registration))throw Error('总部示范注册资料不完整');return {registration,state:merge(state,registration,mode)};
  }
  function applyInvitation(state,inviteId,fields,applicationId,requestId,now,mode){
    if(!stateValid(state,mode))throw Error('示范店邀请记录待核对');const invite=(state.invitations||[]).find(item=>item.id===inviteId);if(!invite)throw Error('示范店二维码无效');if(state.applications.some(item=>item.inviteId===inviteId))throw Error('该一次性二维码已使用，请联系邀请人');
    const target={agentId:invite.target?.agentId||'',company:fields.company?.trim(),contact:fields.contact?.trim(),phone:fields.phone?.trim()},application={schemaVersion:1,id:applicationId,requestId,mode,target,storeName:fields.storeName?.trim()||target.company+'示范店',developer:copy(invite.developer),createdAt:now,status:'pending',version:0,grant:null,history:[],inviteId,invitation:copy(invite)};
    if(!applicationValid(application))throw Error('请核对二维码归属并填写代理商资料');return {application,state:merge(state,application,mode)};
  }
  const access=(item,accountId,token)=>applicationValid(item)&&item.grant?.accountId===accountId&&item.grant.token===token?{state:item.status==='approved'?'active':item.status==='disabled'?'disabled':'unverified',storeName:item.storeName}:{state:'unverified'};
  return {headquartersAccountValid,headquartersRegistrationValid,registerHeadquartersAccount,actorValid,inviterValid,invitationValid,invitation,applyInvitation,manager,targetValid,grantValid,applicationValid,apply,review,empty,stateValid,merge,access,targetKey,openedFor};
});
