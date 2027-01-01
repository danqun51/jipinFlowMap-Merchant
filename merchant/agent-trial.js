(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantAgentTrial=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value));
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const text=(value,max)=>typeof value==='string'&&value===value.trim()&&!!value&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const id=value=>typeof value==='string'&&/^[A-Za-z0-9:_-]{1,128}$/.test(value);
  const at=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const modes=['demo','live'],modules=['stores','partners'];
  const actorValid=actor=>actor&&actor.organizationId==='headquarters'&&['总部','总管','业务'].includes(actor.role)&&text(actor.accountId,128)&&text(actor.name,60);
  const policyValid=policy=>policy?.schemaVersion===1&&modes.includes(policy.mode)&&Number.isInteger(policy.version)&&policy.version>0&&typeof policy.enabled==='boolean'&&Number.isInteger(policy.days)&&policy.days>=1&&policy.days<=365&&typeof policy.requiresReview==='boolean'&&text(policy.note,300)&&Array.isArray(policy.modules)&&policy.modules.length>0&&new Set(policy.modules).size===policy.modules.length&&policy.modules.every(item=>modules.includes(item))&&at(policy.updatedAt)&&actorValid(policy.actor)&&policy.actor.role==='总部';
  function savePolicy(before,fields,actor,now){
    if(!actorValid(actor)||actor.role!=='总部')throw Error('体验条件仅限总部负责人设置');
    if(before&&!policyValid(before))throw Error('原体验条件待核对');
    const policy={schemaVersion:1,mode:fields.mode,version:(before?.version||0)+1,enabled:fields.enabled,days:fields.days,requiresReview:fields.requiresReview,modules:[...fields.modules],note:fields.note.trim(),actor:copy(actor),updatedAt:now};
    if(before&&before.mode!==policy.mode||!policyValid(policy))throw Error('请设置1–365天的体验时长、体验内容和条件说明');
    return policy;
  }
  const invitationValid=value=>value&&id(value.id)&&modes.includes(value.mode)&&policyValid(value.policy)&&value.policy.mode===value.mode&&value.policy.enabled&&actorValid(value.developer)&&at(value.createdAt)&&Date.parse(value.createdAt)>=Date.parse(value.policy.updatedAt);
  function invitation(policy,developer,invitationId,now){
    const result={id:invitationId,mode:policy?.mode,policy:copy(policy),developer:copy(developer),createdAt:now};
    if(!invitationValid(result))throw Error('请先由总部设置并开启代理商体验条件');return result;
  }
  const applicantValid=person=>person&&text(person.company,60)&&text(person.contact,30)&&/^1\d{10}$/.test(person.phone)&&text(person.region,100);
  function applicationValid(value){
    if(!value||!id(value.id)||!id(value.inviteId)||!id(value.requestId)||!applicantValid(value)||!invitationValid(value.invitation)||value.inviteId!==value.invitation.id||value.mode!==value.invitation.mode||!at(value.createdAt)||Date.parse(value.createdAt)<Date.parse(value.invitation.createdAt)||!['pending','approved','rejected'].includes(value.status)||!Number.isInteger(value.version)||value.version<0)return false;
    if(value.status==='pending')return value.grant===null&&value.review===null&&value.version===0;
    if(value.status==='rejected')return value.grant===null&&value.review&&value.review.decision==='rejected'&&actorValid(value.review.actor)&&['总部','总管'].includes(value.review.actor.role)&&text(value.review.note,200)&&at(value.review.at)&&Date.parse(value.review.at)>=Date.parse(value.createdAt)&&value.version===1;
    const grant=value.grant,review=value.review;
    return !!grant&&at(grant.startsAt)&&at(grant.endsAt)&&Date.parse(grant.startsAt)>=Date.parse(value.createdAt)&&Date.parse(grant.endsAt)-Date.parse(grant.startsAt)===value.invitation.policy.days*86400000&&same(grant.modules,value.invitation.policy.modules)&&(value.invitation.policy.requiresReview?value.version===1&&review?.decision==='approved'&&typeof review.note==='string'&&review.note.length<=200&&actorValid(review.actor)&&['总部','总管'].includes(review.actor.role)&&review.at===grant.startsAt:!review&&value.version===0&&grant.startsAt===value.createdAt);
  }
  function register(invite,fields,applicationId,requestId,now){
    if(!invitationValid(invite))throw Error('体验邀请无效');
    const application={...copy(fields),id:applicationId,requestId,inviteId:invite.id,mode:invite.mode,invitation:copy(invite),createdAt:now,status:invite.policy.requiresReview?'pending':'approved',version:0,review:null,grant:invite.policy.requiresReview?null:{startsAt:now,endsAt:new Date(Date.parse(now)+invite.policy.days*86400000).toISOString(),modules:[...invite.policy.modules]}};
    if(!applicationValid(application))throw Error('请完整填写公司名称、联系人、手机号和服务地区');return application;
  }
  function review(before,decision,actor,note,now){
    if(!applicationValid(before)||before.status!=='pending')throw Error('体验申请状态已变化，请重新查询');
    if(!actorValid(actor)||!['总部','总管'].includes(actor.role)||!['approved','rejected'].includes(decision))throw Error('体验申请仅限总部审核');
    if(typeof note!=='string'||note.length>200||decision==='rejected'&&!note.trim())throw Error('拒绝体验申请时请填写原因');
    const next={...copy(before),status:decision,version:1,review:{decision,actor:copy(actor),note:note.trim(),at:now},grant:decision==='approved'?{startsAt:now,endsAt:new Date(Date.parse(now)+before.invitation.policy.days*86400000).toISOString(),modules:[...before.invitation.policy.modules]}:null};
    if(!applicationValid(next))throw Error('体验审核结果不完整');return next;
  }
  function access(application,now){
    if(!applicationValid(application)||!at(now))return {state:'unverified',modules:[]};
    if(application.status!=='approved')return {state:application.status,modules:[]};
    const current=Date.parse(now),grant=application.grant;
    return current<Date.parse(grant.startsAt)?{state:'unverified',modules:[]}:current>=Date.parse(grant.endsAt)?{state:'expired',modules:[]}:{state:'active',modules:[...grant.modules],endsAt:grant.endsAt};
  }
  const empty=()=>({schemaVersion:1,invitations:[],applications:[]});
  function stateValid(state,mode){
    if(state?.schemaVersion!==1||!modes.includes(mode)||!Array.isArray(state.invitations)||!Array.isArray(state.applications)||!state.invitations.every(item=>invitationValid(item)&&item.mode===mode)||new Set(state.invitations.map(item=>item.id)).size!==state.invitations.length||!state.applications.every(item=>applicationValid(item)&&item.mode===mode&&state.invitations.some(invite=>invite.id===item.inviteId&&same(invite,item.invitation))))return false;
    return ['id','requestId','phone'].every(key=>new Set(state.applications.map(item=>item[key])).size===state.applications.length);
  }
  function merge(state,item,mode){
    if(!stateValid(state,mode))throw Error('体验记录读取失败，未更改原资料');
    const next=copy(state);
    if(invitationValid(item)){
      if(item.mode!==mode)throw Error('体验邀请模式不匹配');const prior=next.invitations.find(row=>row.id===item.id);if(prior&&!same(prior,item))throw Error('已生成二维码的体验条件不能更改');if(!prior)next.invitations.push(copy(item));
    }else if(applicationValid(item)){
      const index=next.applications.findIndex(row=>row.id===item.id),before=next.applications[index];
      if(before){
        if(same(before,item))return next;
        if(before.status!=='pending'||item.version!==before.version+1||!['approved','rejected'].includes(item.status)||['id','requestId','inviteId','mode','createdAt','company','contact','phone','region'].some(key=>before[key]!==item[key])||!same(before.invitation,item.invitation))throw Error('原体验申请及审核记录不能覆盖');
        next.applications[index]=copy(item);
      }else next.applications.push(copy(item));
    }else throw Error('体验记录不完整');
    if(!stateValid(next,mode))throw Error('体验邀请或申请存在重复及归属错误');return next;
  }
  return {modules,actorValid,policyValid,savePolicy,invitationValid,invitation,applicantValid,applicationValid,register,review,access,empty,stateValid,merge};
});
