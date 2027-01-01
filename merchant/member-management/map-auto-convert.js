// Location observations must come from genuine, store-centered positioning events.
function validMapAutoConvertRules(rule){
  if(!rule||typeof rule.enabled!=='boolean'||!Number.isInteger(rule.requiredCount)||rule.requiredCount<1||rule.requiredCount>100)return false;
  const {localMaxKm,nearMinKm,nearMaxKm,outsideMinKm}=rule;
  return [localMaxKm,nearMinKm,nearMaxKm,outsideMinKm].every(Number.isFinite)&&localMaxKm>=0&&localMaxKm<nearMinKm&&nearMinKm<=nearMaxKm&&nearMaxKm<outsideMinKm&&outsideMinKm<=1000000;
}
function syncMapAutoConvertSettings(){
  const r=mapAutoConvertRules,button=$('mapAutoEnabled');
  button.classList.toggle('is-on',r.enabled);button.setAttribute('aria-checked',String(r.enabled));
  for(const [id,value] of Object.entries({mapAutoCount:r.requiredCount,mapAutoLocal:r.localMaxKm,mapAutoNearMin:r.nearMinKm,mapAutoNearMax:r.nearMaxKm,mapAutoOutside:r.outsideMinKm}))$(id).value=String(value);
}
function toggleMapAutoConvertSetting(button){
  const enabled=button.classList.toggle('is-on');button.setAttribute('aria-checked',String(enabled));
}
function saveMapAutoConvertRules(){
  const read=id=>$(id).value.trim()===''?NaN:Number($(id).value);
  const rule={enabled:$('mapAutoEnabled').getAttribute('aria-checked')==='true',requiredCount:read('mapAutoCount'),localMaxKm:read('mapAutoLocal'),nearMinKm:read('mapAutoNearMin'),nearMaxKm:read('mapAutoNearMax'),outsideMinKm:read('mapAutoOutside')};
  if(!validMapAutoConvertRules(rule)){toast('请检查次数和距离范围，距离区间须依次递增');return false}
  const changed=Object.entries(rule).some(([key,value])=>mapAutoConvertRules[key]!==value);
  if(changed){const revision=Number.isSafeInteger(mapAutoConvertRules.revision)?mapAutoConvertRules.revision:1;Object.assign(mapAutoConvertRules,rule,{revision:revision+1})}
  persistPrototypeState();toast('自动转换规则已保存');return true;
}
function mapAutoDistanceKind(distance,rule=mapAutoConvertRules){
  if(!Number.isFinite(distance)||distance<0)return '';
  if(distance<=rule.localMaxKm)return 'local';
  if(distance>=rule.nearMinKm&&distance<=rule.nearMaxKm)return 'near';
  if(distance>=rule.outsideMinKm)return 'outside';
  return '';
}
// Invoke once per genuine positioning event. Duplicate IDs never count twice.
function recordMapLocationObservation(memberId,observation){
  const member=members.find(m=>m.id===memberId),r=mapAutoConvertRules;
  if(!member||member.memberKind!=='地图会员'||!observation)return false;
  const id=String(observation.id||''),storeId=String(observation.storeId||''),at=String(observation.at||'');
  const distance=observation.distanceKm;
  if(!id||!storeId||!Number.isFinite(Date.parse(at.replace(' ','T')))||!Number.isFinite(distance)||distance<0)return false;
  const history=member.mapLocationObservations||=[];
  if(history.some(item=>item.id===id))return false;
  const signature=JSON.stringify([r,member.mapAutoSession||'']);
  history.push({id,storeId,at,distanceKm:distance,ruleSignature:signature});
  history.sort((a,b)=>Date.parse(a.at.replace(' ','T'))-Date.parse(b.at.replace(' ','T')));
  if(history.at(-1).id===id){
    member.locationDistanceKm=distance;member.location=classifyMapDistance(distance)||member.location;
    if(r.enabled){
      let count=0;
      for(let i=history.length-1;i>=0;i--){
        const entry=history[i];if(entry.storeId!==storeId||entry.ruleSignature!==signature)break;
        const kind=mapAutoDistanceKind(entry.distanceKm,r);if(kind!=='near'&&kind!=='outside')break;
        count++;if(count>=r.requiredCount)break;
      }
      if(count>=r.requiredCount){
        member.memberKind='正常会员';member.level=member.normalLevel||member.level;
        member.normalMemberStatus=mapAutoDistanceKind(distance,r)==='outside'?'外地会员':'周边会员';
        member.normalStatusSince=member.normalMemberStatus==='外地会员'?at.slice(0,10):'';
      }
    }
  }
  renderMembers();if(activeDetailId===memberId)refreshDetailPage(memberId);return true;
}
