// Account removal is staged until the operator saves or confirms a full split.
openAccountManager=function(id,key,showResult=false){
  const member=members.find(m=>m.id===id);if(!member)return;
  if(accountSplitDraft&&accountSplitDraft.id!==id)accountSplitDraft=null;
  const sources=[key].filter(k=>identitySources[k]&&identityAccounts(member,k).length);
  if(!sources.length){toast('暂无可管理的账号');return}
  if(!sources.length)return;
  const list=identityAccounts(member,key),staged=accountSplitDraft?.items||[];
  const total=sources.reduce((n,k)=>n+identityAccounts(member,k).length,0);
  const rows=list.map((account,index)=>{
    if(staged.some(x=>x.key===key&&x.index===index))return '';
    const person=accountPersonInfo(member,key,account);
    const action=accountSplitDraft
      ?`<button class="mm-split-delete" type="button" onclick="stageAccountSplit('${esc(id)}','${key}',${index})">删除</button>`
      :index?`<button type="button" onclick="setPreferredAccount('${esc(id)}','${key}',${index})">设为首选</button>`:'';
    return `<article class="mm-account-item ${index===0?'is-primary':''}"><div class="mm-account-number-row">${accountNumberBadge(index)}</div><div class="mm-account-person">${personAvatarHTML(member,key,index)}<div class="mm-account-person-copy"><b>${esc(person.name)}</b><span class="mm-account-phone">${key==='wechat'?`微信 ID · ${esc(account.id)}${copyNumber(account.id)}`:person.phone?esc(person.phoneLabel)+' · '+esc(person.phone)+copyNumber(person.phone):'未记录联系电话'}</span></div><span class="mm-account-priority">${index===0?'首选':'次选 '+index}</span></div>${action?`<div class="mm-account-actions">${action}</div>`:''}</article>`;
  }).join('');
  const undo=staged.length?`<div class="mm-split-pending"><b>待拆分 · ${staged.length} 个</b>${staged.map((x,i)=>{
    const a=identityAccounts(member,x.key)[x.index];
    return `<div><span>${esc(identitySources[x.key].label)} · ${esc(a?.number||a?.id||'未记录')}</span><button type="button" onclick="restoreStagedAccount('${esc(id)}','${key}',${i})">撤销</button></div>`;
  }).join('')}</div>`:'';
  const foot=accountSplitDraft
    ?`<footer class="mm-modal-foot mm-split-foot"><button type="button" onclick="cancelAccountSplit('${esc(id)}','${key}')">取消</button><button class="mm-full-split" type="button" ${total<2?'disabled':''} onclick="requestFullAccountSplit('${esc(id)}','${key}')">彻底拆分</button><button class="primary" type="button" ${staged.length?'':'disabled'} onclick="applyAccountSplits('${esc(id)}','${key}')">确认保存</button></footer>`
    : `<footer class="mm-modal-foot mm-manager-actions"><button type="button" onclick="closeModal()">完成</button><button type="button" ${total<2?'disabled':''} onclick="beginAccountSplit('${esc(id)}','${key}')">拆分账号</button><button class="primary" type="button" onclick="openSourceMerge('${esc(id)}','${key}')">合并其他账号</button></footer>`;
  $('modalContent').innerHTML=`<header class="mm-modal-head"><div><b>${accountActionTitle(key)}</b><small>${esc(member.name)}</small></div><button class="mm-close" type="button" onclick="closeModal()" aria-label="关闭">×</button></header><div class="mm-modal-body"><p class="mm-note">${accountSplitDraft?'点击删除移出账号，确认保存后生效。':'发送消息或联系时默认使用首选账号。'}</p><strong class="mm-managed-count">${esc(identitySources[key].keyLabel)} · ${list.length-staged.filter(x=>x.key===key).length} 个</strong><div class="mm-account-list">${rows||'<p class="mm-note">本类账号已全部移出</p>'}</div>${undo}</div>${foot}`;
  showModal();
  if(showResult)$('modalContent').querySelector('.mm-modal-body').scrollTop=0;
};
restoreStagedAccount=function(id,key,index){
  if(accountSplitDraft?.id!==id)return;
  accountSplitDraft.items.splice(index,1);openAccountManager(id,key);
};
stageAccountSplit=function(id,key,index){
  const m=members.find(x=>x.id===id);if(!m||accountSplitDraft?.id!==id||!identityAccounts(m,key)[index])return;
  if(accountSplitDraft.items.length>=identityAccounts(m,key).length-1){toast('请至少保留一个当前类型的账号');return}
  if(!accountSplitDraft.items.some(x=>x.key===key&&x.index===index))accountSplitDraft.items.push({key,index});
  openAccountManager(id,key);
};
function fullSplitPlan(m,key,keepSelection){
  const staged=accountSplitDraft.items;
  if(keepSelection)return staged;
  const all=identityAccounts(m,key).map((_,index)=>({key,index}));
  const retained=all.find(item=>!staged.some(x=>x.index===item.index));
  return all.filter(item=>item!==retained);
}
function requestFullAccountSplit(id,key,keepSelection=false){
  const m=members.find(x=>x.id===id);if(!m)return;
  const back=`openAccountManager('${esc(id)}','${key}')`;
  const accounts=identityAccounts(m,key);
  if(accountSplitDraft?.id!==id)return;
  const items=fullSplitPlan(m,key,keepSelection);
  const moving=new Set(items.map(x=>x.index));
  const count=moving.size;
  const deleted=items.filter(x=>key==='phone'&&accounts[x.index].manual).length;
  const rows=split=>accounts.map((a,i)=>{
    if(moving.has(i)!==split)return '';
    const person=accountPersonInfo(m,key,a);
    const contact=key==='wechat'?a.id:person.phone;
    return `<div class="mm-split-review-row">${personAvatarHTML(m,key,i)}<div><b>${accountNumberBadge(i)} · ${esc(person.name)}${a.manual?' · 手动添加'+(split?'（删除）':''):''}</b>${contact?`<small>${esc(contact)}</small>`:''}</div></div>`;
  }).join('');
  $('modalLayer').classList.remove('mm-workspace-open');
  $('modalContent').innerHTML=`<header class="mm-modal-head"><div><b>确认拆分账号？</b><small>${esc(m.name)} · ${esc(identitySources[key].keyLabel)}</small></div><button class="mm-close" type="button" aria-label="返回修改" onclick="${back}">×</button></header>
    <div class="mm-modal-body mm-split-review"><section><strong>保留在原会员 · ${accounts.length-moving.size} 个</strong>${rows(false)}</section>
    <section><strong>拆为独立会员 · ${count-deleted} 个${deleted?'，删除手动号码 · '+deleted+' 个':''}</strong>${rows(true)}</section>
    <p>确认后立即生效，${deleted?'手动添加的号码将直接删除。':'每个拆出的账号将成为独立会员。'}</p></div>
    <footer class="mm-modal-foot"><button type="button" onclick="${back}">返回修改</button><button class="primary" type="button" onclick="executeFullAccountSplit('${esc(id)}','${key}',${keepSelection})">确认拆分（${count} 个）</button></footer>`;showModal();
}
function executeFullAccountSplit(id,key,keepSelection=false){
  const m=members.find(x=>x.id===id);if(!m)return;
  if(accountSplitDraft?.id!==id)return;
  const items=fullSplitPlan(m,key,keepSelection);
  executeStagedAccountSplit(id,key,items);
}
applyAccountSplits=function(id,key){
  const m=members.find(x=>x.id===id),items=accountSplitDraft?.id===id?accountSplitDraft.items:[];
  if(!m||accountSplitDraft?.id!==id)return;
  if(!items.length)return;
  const total=identityAccounts(m,key).length;
  if(total-items.length<=1){requestFullAccountSplit(id,key,total-items.length===1);return}
  executeStagedAccountSplit(id,key,items);
};
function executeStagedAccountSplit(id,key,items,onDone){
  const m=members.find(x=>x.id===id);if(!m)return;
  const total=identityAccounts(m,key).length;
  if(!items.length||items.length>=total)return;
  if(items.some(x=>x.key!==key||!identityAccounts(m,key)[x.index])){
    toast('账号已变更，请返回重新选择');return;
  }
  const ordered=[...items].sort((a,b)=>a.key.localeCompare(b.key)||b.index-a.index);
  const created=[];
  for(const item of ordered){
    const list=identityAccounts(m,item.key),account=list[item.index];if(!account)continue;
    const person=accountPersonInfo(m,item.key,account);
    list.splice(item.index,1);
    if(item.key==='phone'&&account.manual)continue;
    const accounts=Object.fromEntries(identityKeys.map(k=>[k,k===item.key?[{...account}]:[]]));
    created.push(newSplitMember(m,account,person,accounts));
  }
  finishSplit(m,key,created,onDone,items.length-created.length);
}
function newSplitMember(m,account,person,accounts){
    const split={...(account.originalProfile||accountProfile(m)),id:'M'+Date.now()+String(++newMemberSequence),name:person.name,accounts,
      level:'普通会员',normalLevel:'普通会员',memberKind:'正常会员',normalMemberStatus:'本地会员',normalStatusSince:'',
      mergedCount:1,mergeDisplayGroups:[],accountDisplayOrder:[],customTags:[],activityRecords:[],shareRecords:[],
      lastCashierPurchaseAt:'',lastMiniApprovedAt:'',lastCall:{mode:'人工',result:'暂无通话记录',at:'',duration:'—'},
      lastSms:{result:'暂无短信记录',at:''},lastWechatPush:{result:'暂无微信推送',at:''},pushHistory:[],
      points:'0',amount:'0.00',lastOrder:'—',lastPaidAmount:''};
    for(const a of Object.values(accounts).flat())delete a.originalProfile;
    syncIdentityFields(split);
    return split;
}
function finishSplit(m,key,created,returnToManager,deleted=0){
  const id=m.id;
  members.push(...created);
  const retained=new Set(identityKeys.flatMap(k=>identityAccounts(m,k).map(a=>mergeAccountSignature(k,a))));
  m.mergeDisplayGroups=(m.mergeDisplayGroups||[]).map(group=>group.filter(signature=>retained.has(signature))).filter(group=>group.length);
  m.accountDisplayOrder=m.mergeDisplayGroups.flat();
  m.mergedCount=Math.max(1,m.mergeDisplayGroups.length,...identityKeys.map(k=>identityAccounts(m,k).length));
  syncIdentityFields(m);accountSplitDraft=null;renderMembers();refreshDetailPage(id);
  if(returnToManager)returnToManager();else openAccountManager(id,key);
  toast([created.length&&'已拆分 '+created.length+' 个账号',deleted&&'已删除 '+deleted+' 个手动号码'].filter(Boolean).join('，'));
}

// Split editing uses the same full-page header and layout as the merge workspace.
const accountManagerDialog=openAccountManager;
openAccountManager=function(id,key,showResult=false){
  const layer=$('modalLayer');
  if(accountSplitDraft?.id===id){
    layer.classList.add('mm-workspace-open');
    showSplitWorkspace(id,key);
  }else{
    layer.classList.remove('mm-workspace-open');
    if(!identitySources[key])return accountManagerDialog(id,key,showResult);
    const member=members.find(m=>m.id===id);
    if(!member)return;
    const entries=mergeRows(member,key);
    if(!entries.length)return toast('暂无可管理的账号');
    mergeWorkspace={id,key,entries,inline:true,initialEntries:JSON.stringify(entries)};
    showMergeWorkspace();
  }
};
function showSplitWorkspace(id,key){
  const member=members.find(m=>m.id===id);if(!member)return;
  const sources=[key].filter(k=>identitySources[k]&&identityAccounts(member,k).length);
  if(!sources.length)return;
  const staged=accountSplitDraft.items;
  const remaining=identityAccounts(member,key).length-staged.length;
  const rows=identityAccounts(member,key).map((account,index)=>{
    if(staged.some(x=>x.key===key&&x.index===index))return '';
    const person=accountPersonInfo(member,key,account);
    return `<article class="mm-merge-work-card"><div class="mm-merge-work-head"><b>${accountNumberBadge(index)}</b><span>${index===0?'首选':''}</span></div><div class="mm-merge-person">${personAvatarHTML(member,key,index)}<div class="mm-merge-person-copy"><b>${esc(person.name)}${account.manual?' · 手动添加':''}</b><small>${key==='wechat'?`微信 ID · ${esc(account.id)}${copyNumber(account.id)}`:person.phone?esc(person.phoneLabel)+' · '+esc(person.phone)+copyNumber(person.phone):'未记录联系电话'}</small></div></div>${remaining>1?`<div class="mm-merge-work-actions"><button class="mm-split-delete" type="button" onclick="stageAccountSplit('${esc(id)}','${key}',${index})">删除</button></div>`:''}</article>`;
  }).join('');
  const count=staged.length;
  const undo=count?`<div class="mm-split-pending"><b>待拆分 · ${count} 个</b>${staged.map((x,i)=>{
    const account=identityAccounts(member,x.key)[x.index];
    return `<div><span>${esc(identitySources[x.key].label)} · ${accountNumberBadge(x.index)} · ${esc(accountPersonInfo(member,x.key,account).name)}</span><button type="button" onclick="restoreStagedAccount('${esc(id)}','${key}',${i})">撤销</button></div>`;
  }).join('')}</div>`:'';
  const back=`cancelAccountSplit('${esc(id)}','${key}')`;
  const total=sources.reduce((n,k)=>n+identityAccounts(member,k).length,0);
  $('modalContent').innerHTML=`${mergePageHeader(accountActionTitle(key),'拆分账号',back)}<div class="mm-modal-body"><p class="mm-merge-work-hint">可连续点击“删除”选择多个账号，保存后拆为独立会员。${key==='phone'?'手动添加的号码将直接删除。':''}</p><div class="mm-merge-work-head mm-split-heading"><strong>${esc(identitySources[key].keyLabel)} · ${remaining} 个</strong><button class="mm-split-all-action" type="button" ${total<2?'disabled':''} onclick="requestFullAccountSplit('${esc(id)}','${key}')">彻底拆分</button></div><div class="mm-merge-work-list">${rows||'<p class="mm-merge-work-hint">本类账号已全部移出</p>'}</div>${undo}</div><footer class="mm-modal-foot"><button class="primary" style="grid-column:1/-1;width:100%" type="button" ${count?'':'disabled'} onclick="applyAccountSplits('${esc(id)}','${key}')">保存${count?`（${count}）`:''}</button></footer>`;
  showModal();
}

function editInlineAccount(index,action){
  const draft=mergeWorkspace;
  if(!draft?.inline||index<=0||!draft.entries[index])return;
  const rows=draft.entries,entry=rows[index];
  if(action==='prefer'&&!entry.removed)rows.unshift(rows.splice(index,1)[0]);
  if(action==='remove'){
    if(entry.manualAccount)rows.splice(index,1);
    else if(entry.memberId!==draft.id&&rows.filter(e=>e.memberId===entry.memberId&&!e.removed).length===1){
      draft.entries=rows.filter(e=>e.memberId!==entry.memberId);
    }else entry.removed=true;
  }

  renderInlineAccounts();
}

function renderInlineAccounts(){
  const {id,key,entries}=mergeWorkspace;
  const member=members.find(m=>m.id===id);
  $('modalLayer').classList.remove('mm-workspace-open');
  let n=0;
  const rows=entries.map((entry,i)=>{
    const {member:owner,person,account}=mergeEntryData(entry);
    if(entry.removed)return '';
    const index=n++;
    const action=i?`<button onclick="editInlineAccount(${i},'prefer')">设为首选</button><button class="mm-split-delete" style="margin-left:auto;color:#c73737;border-color:#ffd2d2" onclick="editInlineAccount(${i},'remove')">删除</button>`:'';
    return `<article class="mm-account-item ${index===0?'is-primary':''}"><div class="mm-account-number-row">${accountNumberBadge(index)}</div><div class="mm-account-person">${personAvatarHTML(owner,key,entry.index)}<div class="mm-account-person-copy"><b>${esc(person.name)}${account.manual?'<span class="mm-manual-tag">手动添加</span>':''}</b><span class="mm-account-phone">${key==='wechat'?`微信 ID · ${esc(account.id)}${copyNumber(account.id)}`:person.phone?esc(person.phoneLabel)+' · '+esc(person.phone)+copyNumber(person.phone):'未记录联系电话'}</span></div><span class="mm-account-priority">${index===0?'首选':'次选 '+index}</span></div>${action?`<div class="mm-account-actions">${action}</div>`:''}</article>`;
  }).join('');
  $('modalContent').innerHTML=`<header class="mm-modal-head"><div><b>${accountActionTitle(key)}</b><small>${esc(member.name)}</small></div><button class="mm-close" onclick="closeModal()" aria-label="关闭">×</button></header>
    <div class="mm-modal-body"><p class="mm-note">发送消息或联系时默认使用首选账号。${key==='phone'?'移出后，手动添加的号码将直接删除，列表添加的号码将返回会员列表。':''}</p><strong class="mm-managed-count">${key==='cashier'?'收银账号':identitySources[key].keyLabel} · ${n} 个</strong><div class="mm-account-list">${rows}</div>
    ${inlineAddControls(key)}</div>
    <footer class="mm-modal-foot"><button class="primary" style="width:100%;grid-column:1/-1" onclick="commitMergeWorkspace()">保存</button></footer>`;
  showModal();
}
function inlineAddControls(key){
  const phone=key==='phone';
  return `<div style="display:flex;gap:8px;margin-top:10px">
    <button class="mm-remark-button" style="flex:1;min-height:36px;border-style:dashed" onclick="openMergeMemberList()">${phone?'从列表添加':'添加'}</button>
    ${phone?`<button class="mm-remark-button" style="flex:1;min-height:36px" onclick="openManualPhoneDialog(stageManualPhone,renderInlineAccounts)">手动添加</button>`:''}</div>`;
}
function openManualPhoneDialog(add,redraw){
  const dialog=document.createElement('dialog');
  dialog.id='manualPhoneDialog';
  dialog.setAttribute('aria-labelledby','manualPhoneTitle');
  dialog.innerHTML=`<form>
    <header class="mm-modal-head"><b id="manualPhoneTitle">手动添加手机号</b><button class="mm-close" type="button" aria-label="关闭">×</button></header>
    <div class="mm-modal-body"><div class="mm-field"><label for="manualMergePhone">手机号</label>
      <input id="manualMergePhone" type="tel" inputmode="numeric" autocomplete="off" maxlength="11" placeholder="请输入 11 位手机号" autofocus aria-describedby="manualPhoneHint"></div>
      <small id="manualPhoneHint" role="status">添加后，请在合并列表点击“保存”生效。</small></div>
    <footer class="mm-modal-foot"><button type="button">取消</button><button type="submit" class="primary">添加</button></footer></form>`;
  $('modalLayer').append(dialog);
  const input=$('manualMergePhone'),hint=$('manualPhoneHint');
  let added=false;
  input.oninput=()=>{limitWechatPhone(input);hint.classList.remove('invalid');hint.textContent='添加后，请在合并列表点击“保存”生效。'};
  dialog.querySelectorAll('button[type=button]').forEach(button=>button.onclick=()=>dialog.close());
  dialog.onclose=()=>{
    dialog.remove();
    if(added){
      redraw();
      $('modalContent').querySelector('.mm-account-list')?.lastElementChild?.scrollIntoView({block:'nearest'});
    }
  };
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const v=input.value;
    const error=!/^1[3-9]\d{9}$/.test(v)?'请输入有效的 11 位手机号':hasPhoneOpenId(v)?'该手机号已绑定 OpenID，无法添加':add(v);
    hint.classList.toggle('invalid',!!error);
    if(error){
      hint.textContent=error;
      input.focus();
      return;
    }
    added=true;
    dialog.close();
  };
  dialog.showModal();
}
function stageManualPhone(v){
  const draft=mergeWorkspace;
  if(draft.entries.some(e=>mergeEntryData(e)?.person.phone===v))return '该号码已在列表中';
  if(members.some(m=>identityAccounts(m,'phone').length&&memberNumbers(m,'phone').includes(v)))return '号码已关联会员，请从列表添加';
  draft.entries.push({memberId:draft.id,source:'phone',index:0,manualAccount:{id:v,phone:v,manual:true,status:'正常'}});
}
