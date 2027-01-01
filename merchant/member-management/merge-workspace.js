// The merge draft stays separate from member data until the final confirmation.
let mergeWorkspace=null;
let mergeMemberSelection=null;
const originalCloseMemberModal=closeModal;
closeModal=function(){
  mergeWorkspace=null;mergeMemberSelection=null;
  $('modalLayer').classList.remove('mm-workspace-open');
  originalCloseMemberModal();
};
function mergeAccountSignature(source,account){
  return JSON.stringify([source,account.id||account.number||'']);
}
function mergePageHeader(context,title,backAction){
  return `<header class="mm-detail-hero mm-merge-page-hero"><div class="mm-detail-topbar"><button class="mm-detail-back" type="button" onclick="${backAction}" aria-label="返回"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg><span>返回</span></button><div class="mm-detail-title"><small>${esc(context)}</small><strong>${esc(title)}</strong></div><span aria-hidden="true"></span></div></header>`;
}
function mergeEntryData(entry){
  const member=members.find(m=>m.id===entry.memberId);
  const account=entry.manualAccount||member&&identityAccounts(member,entry.source)[entry.index];
  return account?{member,account,person:accountPersonInfo(member,entry.source,account)}:null;
}
function mergePersonMarkup(entry,onlySource=false){
  const data=mergeEntryData(entry);if(!data)return '';
  const {member,account,person}=data;
  const wechat=entry.source==='wechat';
  const sources=onlySource?[entry.source]:entry.group?[...new Set(entry.group.map(signature=>JSON.parse(signature)[0]))]:identityKeys.filter(k=>identityAccounts(member,k).length);
  return `<div class="mm-merge-person">${personAvatarHTML(member,entry.source,entry.index)}<div class="mm-merge-person-copy"><b>${esc(person.name)}</b><small>${wechat?`微信 ID · ${esc(account.id)}${copyNumber(account.id)}`:person.phone?esc(person.phoneLabel)+' · '+esc(person.phone)+copyNumber(person.phone) :''}</small><span class="mm-merge-work-source">${esc(sources.filter(k=>k!=='phone'||!sources.some(v=>v==='mini'||v==='cashier')).map(k=>identitySources[k].label).join(' · '))}</span></div></div>`;
}
function showMergeWorkspace(){
  if(!mergeWorkspace)return;
  mergeMemberSelection=null;
  if(mergeWorkspace.inline)return renderInlineAccounts();
  $('modalLayer').classList.add('mm-workspace-open');
  const draft=mergeWorkspace;
  const rows=draft.entries.map((entry,i)=>`<article class="mm-merge-work-card ${i===0?'is-first':''}"><div class="mm-merge-work-head"><b>${accountNumberBadge(i)}</b><span>${i===0?'优先显示':''}</span></div>${mergePersonMarkup(entry,true)}<div class="mm-merge-work-actions"><button type="button" ${i===0?'disabled':''} onclick="moveMergeWorkspaceEntry(${i},-1)">上移</button><button type="button" ${i===draft.entries.length-1?'disabled':''} onclick="moveMergeWorkspaceEntry(${i},1)">下移</button>${entry.memberId!==draft.id?`<button type="button" onclick="removeMergeWorkspaceEntry(${i})">移出该会员</button>`:''}</div></article>`).join('');
  const hasNew=draft.entries.some(x=>x.memberId!==draft.id),changed=JSON.stringify(draft.entries)!==draft.initialEntries;
  $('modalContent').innerHTML=`${mergePageHeader('会员管理','合并账号','cancelMergeWorkspace()')}<div class="mm-modal-body"><p class="mm-merge-work-hint">顶部为账号一，向下依次编号。可多次添加会员，确认后才会合并。</p><div class="mm-merge-work-list">${rows}</div><button type="button" class="mm-merge-work-add" onclick="openMergeMemberList()">＋ 添加账号</button></div><footer class="mm-modal-foot"><button type="button" onclick="cancelMergeWorkspace()">取消</button><button type="button" class="primary" onclick="${hasNew||changed?'commitMergeWorkspace()':'cancelMergeWorkspace()'}">${hasNew?'确认合并':changed?'保存排序':'完成'}</button></footer>`;
  showModal();
}
function moveMergeWorkspaceEntry(index,direction){
  if(!mergeWorkspace)return;
  const list=mergeWorkspace.entries,to=index+direction;
  if(to<0||to>=list.length)return;
  [list[index],list[to]]=[list[to],list[index]];showMergeWorkspace();
}
function removeMergeWorkspaceEntry(index){
  if(!mergeWorkspace||mergeWorkspace.entries[index]?.memberId===mergeWorkspace.id)return;
  const removed=mergeWorkspace.entries[index].memberId;
  mergeWorkspace.entries=mergeWorkspace.entries.filter(e=>e.memberId!==removed);showMergeWorkspace();
}
function cancelMergeWorkspace(){
  const draft=mergeWorkspace;mergeWorkspace=null;mergeMemberSelection=null;
  $('modalLayer').classList.remove('mm-workspace-open');
  if(draft?.origin==='manager')openAccountManager(draft.id,draft.key);else closeModal();
}
// Both the member menu and the account manager enter the same draft.
openSourceMerge=function(id,key,origin='manager'){
  const member=members.find(m=>m.id===id);if(!member)return;
  if(!hasMergeRole(member,key)){toast('当前会员没有可合并的账号');return}
  const entries=mergeRows(member,key);
  mergeWorkspace={id,key,origin,entries,initialEntries:JSON.stringify(entries)};showMergeWorkspace();
};
function mergeRows(member,key){
  return identityAccounts(member,key).map((account,index)=>({memberId:member.id,source:key,index}));
}
openAddAccount=function(id,key){
  openSourceMerge(id,key,'manager');if(mergeWorkspace)openMergeMemberList();
};
function hasMergeRole(member,key){
  return !!member&&!!identitySources[key]&&memberRoleLabels(member).includes(identitySources[key].label);
}
function validMergeCandidate(entry,draft){
  return entry.source===draft.key&&entry.memberId!==draft.id&&hasMergeRole(mergeEntryData(entry)?.member,draft.key);
}
function openMergeMemberList(){
  if(!mergeWorkspace)return;
  $('modalLayer').classList.add('mm-workspace-open');
  mergeMemberSelection={query:'',selected:new Map()};
  renderMergeMemberList();
  $('mergeWorkspaceSearch')?.focus();
}
function renderMergeMemberList(){
  if(!mergeWorkspace||!mergeMemberSelection)return;
  const state=mergeMemberSelection;
  $('modalContent').innerHTML=`${mergePageHeader('合并账号','选择会员','showMergeWorkspace()')}<div class="mm-modal-body">${memberTypeStrip(mergeWorkspace.key,"仅可合并"+identitySources[mergeWorkspace.key].label+"，支持多选")}<input class="mm-merge-picker-search mm-merge-work-search" id="mergeWorkspaceSearch" type="search" placeholder="${mergeWorkspace.key==='wechat'?'输入姓名 / 微信 ID':'输入姓名 / 手机号 / 编号'}" oninput="searchMergeMembers(this.value)"><section id="selectedMergeMembers" class="mm-selected-merge" aria-label="已选会员" hidden></section><div class="mm-merge-work-list" id="mergeMemberResults"></div></div><footer class="mm-modal-foot"><button type="button" onclick="showMergeWorkspace()">取消添加</button><button class="primary" id="confirmMergeMember" type="button" onclick="confirmMergeMemberSelection()" disabled>确定添加</button></footer>`;
  $('mergeWorkspaceSearch').value=state.query;
  renderMergeMemberResults();showModal();
}
function searchMergeMembers(query){
  if(!mergeMemberSelection)return;
  mergeMemberSelection.query=query;renderMergeMemberResults();
}
let mergeMemberResults=[];
function renderMergeMemberResults(){
  const state=mergeMemberSelection,draft=mergeWorkspace;if(!state||!draft)return;
  const query=state.query.trim().toLowerCase();
  const excluded=new Set(draft.entries.map(e=>e.memberId));
  mergeMemberResults=members.filter(member=>!excluded.has(member.id)).flatMap(member=>{
    if(!hasMergeRole(member,draft.key))return [];
    if(draft.key==='wechat'){
      const index=identityAccounts(member,'wechat').findIndex(a=>[a.id,a.name,a.remark].some(v=>String(v||'').toLowerCase().includes(query)));
      if(index<0&&!String(member.name||'').toLowerCase().includes(query))return [];
      return [{memberId:member.id,source:'wechat',index:Math.max(0,index)}];
    }
    const sources=[draft.key];
    const accounts=sources.flatMap(source=>identityAccounts(member,source).map(account=>[
      account.id,account.number,account.phone,account.name,account.remark,identitySources[source].label
    ]).flat());
    if(query&&![member.id,member.name,member.phone,...accounts].some(v=>String(v||'').toLowerCase().includes(query)))return [];
    const eligible=sources;
    const match=query?eligible.flatMap(source=>identityAccounts(member,source).map((account,index)=>({source,index,account})))
      .find(({account})=>[account.id,account.number,account.phone].some(v=>String(v||'').toLowerCase().includes(query))):null;
    return [{memberId:member.id,source:match?.source||eligible[0],index:match?.index||0}];
  });
  $('mergeMemberResults').innerHTML=mergeMemberResults.map((entry,i)=>{
    const selected=state.selected.has(entry.memberId);
    return `<div role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}" class="mm-merge-work-card mm-merge-select ${selected?'is-selected':''}" aria-pressed="${selected}" onclick="selectMergeMember(${i})">${mergePersonMarkup(entry,true)}</div>`;
  }).join('')||'<p class="mm-merge-work-hint">没有符合条件的会员账号。</p>';
  renderSelectedMergeMembers();
}
function selectMergeMember(index){
  if(!mergeMemberSelection||!mergeMemberResults[index])return;
  const entry=mergeMemberResults[index],selected=mergeMemberSelection.selected;
  if(!validMergeCandidate(entry,mergeWorkspace))return;
  if(selected.has(entry.memberId))selected.delete(entry.memberId);else selected.set(entry.memberId,{...entry});
  renderMergeMemberResults();
}
function renderSelectedMergeMembers(){
  const selected=mergeMemberSelection?.selected,box=$('selectedMergeMembers'),button=$('confirmMergeMember');
  if(!selected||!box||!button)return;
  box.hidden=!selected.size;
  box.innerHTML=`<div class="mm-selected-merge-head">已选会员 · ${selected.size} 位</div><div class="mm-selected-merge-list">${[...selected.values()].map((entry,i)=>`<span class="mm-selected-merge-chip"><span>${esc(entry.source==='wechat'?mergeEntryData(entry).account.id:mergeEntryData(entry)?.person.name||'未命名会员')}</span><button type="button" onclick="removeSelectedMergeMember(${i})" aria-label="移除此会员">×</button></span>`).join('')}</div>`;
  button.disabled=!selected.size;button.textContent=selected.size?'确定添加（'+selected.size+'）':'确定添加';
}
function removeSelectedMergeMember(index){
  const selected=mergeMemberSelection?.selected;if(!selected)return;
  const entry=[...selected.values()][index];if(entry)selected.delete(entry.memberId);
  renderMergeMemberResults();
}
function confirmMergeMemberSelection(){
  const selected=mergeMemberSelection?.selected;if(!mergeWorkspace||!selected?.size)return;
  const entries=[...selected.values()];
  if(entries.some(entry=>!validMergeCandidate(entry,mergeWorkspace))){toast('会员数据已变化，请重新选择');return}
  mergeWorkspace.entries.push(...entries);showMergeWorkspace();
}
function accountProfile(member){
  const fields=['gender','birthday','address','workUnit','store','registeredAt','avatarUrl','location','locationPlace','locationDistanceKm','wechatFriendStatus','officialAccountStatus','phoneStatus','allPushEnabled'];
  return Object.fromEntries(fields.map(k=>[k,member[k]]));
}
function commitMergeWorkspace(){
  const draft=mergeWorkspace,origin=draft&&members.find(m=>m.id===draft.id);if(!origin)return;
  const entries=draft.inline?[...draft.entries].sort((a,b)=>Number(!!a.removed)-Number(!!b.removed)):draft.entries;
  const snapshots=entries.map(entry=>({...entry,data:mergeEntryData(entry)}));
  if(snapshots.some(x=>!x.data)){toast('会员数据已变化，请重新选择');return}
  const participants=[...new Set(snapshots.map(x=>x.data.member))];
  if(!hasMergeRole(origin,draft.key)||draft.entries.some(e=>e.memberId!==draft.id&&!validMergeCandidate(e,draft))){
    toast('仅可合并同类型会员');return;
  }
  const primary=origin;
  const others=participants.filter(m=>m!==primary);
  // A selection represents the displayed account only.
  const partial=new Map();
  for(const member of others){
    const selected=snapshots.find(e=>e.data.member===member).data.account;
    if(identityKeys.some(k=>identityAccounts(member,k).some(a=>a!==selected)))partial.set(member,selected);
  }
  if(!others.length&&JSON.stringify(draft.entries)===draft.initialEntries)return closeModal();
  // Keep each visible account independent of other roles belonging to the same member.
  const groups=snapshots.map(entry=>[mergeAccountSignature(entry.source,entry.data.account)]);
  for(const member of participants){
    if(partial.has(member))continue;
    const linked=identityKeys.filter(k=>k!==draft.key).flatMap(k=>identityAccounts(member,k).map(a=>mergeAccountSignature(k,a)));
    if(linked.length)groups[snapshots.findIndex(e=>e.data.member===member)].push(...linked);
  }
  const order=groups.flat();
  // Preserve each member's identifying details when their accounts move.
  for(const member of [primary,...others])for(const source of identityKeys){
    identityAccounts(member,source).forEach((account,index)=>{
      if(partial.has(member)&&partial.get(member)!==account)return;
      const person=accountPersonInfo(member,source,account);
      if(member!==primary)account.originalProfile??=accountProfile(member);
      if(!account.name)account.name=person.name;
      if(source==='wechat'&&!account.remark)account.remark=person.name;
      if(source!=='wechat'&&!account.phone&&person.phone)account.phone=person.phone;
      if(!account.avatarUrl){
        const image=identityAccounts(member,source)[index]?.headimgurl||member.avatarUrl;
        if(safeAvatarUrl(image))account.avatarUrl=image;
      }
    });
  }
  for(const other of others){
    const selected=partial.get(other);
    if(!selected){mergePhoneLinkedMember(primary,other);continue}
    const list=identityAccounts(other,draft.key);
    list.splice(list.indexOf(selected),1);
    addIdentityAccount(primary,draft.key,selected);
    const signature=mergeAccountSignature(draft.key,selected);
    if(other.mergeDisplayGroups)other.mergeDisplayGroups=other.mergeDisplayGroups.map(group=>group.filter(s=>s!==signature)).filter(group=>group.length);
    if(other.accountDisplayOrder)other.accountDisplayOrder=other.accountDisplayOrder.filter(s=>s!==signature);
    other.mergedCount=Math.max(1,other.mergeDisplayGroups?.length||0,...identityKeys.map(k=>identityAccounts(other,k).length));
    syncIdentityFields(other);
  }
  for(const entry of entries)if(entry.manualAccount)addIdentityAccount(primary,'phone',entry.manualAccount);
  primary.mergeDisplayGroups=groups;
  primary.accountDisplayOrder=[...new Set(order)];
  for(const source of identityKeys){
    if(source!==draft.key)continue;
    const list=identityAccounts(primary,source);
    const rank=account=>{const n=order.indexOf(mergeAccountSignature(source,account));return n<0?Number.MAX_SAFE_INTEGER:n};
    list.sort((a,b)=>rank(a)-rank(b));
  }
  syncIdentityFields(primary);
  const id=primary.id;
  if(activeDetailId===draft.id)activeDetailId=id;
  const key=memberRoleLabels(primary).includes(identitySources[draft.key].label)?draft.key:identityKeyForLabel(primary.types[0]);
  if(draft.key!==key)identityTab=identitySources[key].label;
  mergeWorkspace=null;mergeMemberSelection=null;$('modalLayer').classList.remove('mm-workspace-open');
  if(draft.inline){
    const removed=new Set(snapshots.filter(e=>e.removed).map(e=>mergeAccountSignature(key,e.data.account)));
    const items=identityAccounts(primary,key).flatMap((a,index)=>index&&removed.has(mergeAccountSignature(key,a))?[{key,index}]:[]);
    if(items.length)executeStagedAccountSplit(id,key,items,closeModal);
    else {renderMembers();refreshDetailPage(id);closeModal();toast('账号已保存')}
    return;
  }
  renderMembers();refreshDetailPage(id);openAccountManager(id,key,true);toast(others.length?'账号已合并，顺序已保存':'账号顺序已保存');
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('manualPhoneDialog')?.open&&mergeWorkspace&&$('modalLayer').classList.contains('is-open')){
    event.stopImmediatePropagation();event.preventDefault();
    if(mergeMemberSelection)showMergeWorkspace();else if(mergeWorkspace.inline)closeModal();else cancelMergeWorkspace();
  }
},true);
