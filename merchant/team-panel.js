(() => {
  const T=window.TeamScore;
  const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  function open(tab='rules',personId='chen'){
    const manager=tab.startsWith('manager');
    if(manager)tab=tab==='manager'?'rules':'points';
    let role=manager?'manager':T.member(personId)?.role||'staff',v=T.read();
    const d=document.createElement('dialog');
    d.className='team-panel jp-screen';d.setAttribute('aria-label',({rules:'员工等级设置',roster:'考核人员',points:'升降级条件设置',history:'积分明细'})[tab]);document.body.append(d);
    const choices=(keys,chosen)=>Object.entries(keys).map(([k,l])=>'<option value="'+k+'" '+(chosen===k?'selected':'')+'>'+l+'</option>').join('');
    function render(){
      let html='';
      const r=v.rules[role];
      if(tab==='rules'||tab==='points'){
        html='<label class="team-row">考核职位<select name="role">'+choices(manager?{manager:'店长'}:{staff:'员工',admin:'管理员'},role)+'</select></label>'+
        (tab==='rules'?'<h4>等级分档 · 满分 120</h4><div class="team-columns">'+r.limits.map((n,i)=>'<label>'+T.levels[i+1]+T.titles[role]+'<input type="number" required min="1" max="120" name="limit'+i+'" value="'+n+'"></label>').join('')+'</div>'+
        '<small>达到分数即升级，低于合格线为待提升。调整门槛后按当前积分重新分级。</small>':
        '<nav><button type="button" data-score="plus" aria-pressed="true">奖励分</button><button type="button" data-score="minus" aria-pressed="false">扣分</button></nav><small>每次只填分值，奖励和扣减方向已标明。填 0 表示不计分。</small>'+
        Object.entries(T.events[role]).filter(([k])=>k!=='stalled').map(([k,[label,n]])=>'<label data-dir="'+(n<0?'minus':'plus')+'" class="team-row">'+label+'<span class="'+(n<0?'minus':'plus')+'">'+(n<0?'扣':'奖')+' <input required type="number" min="0" max="120" name="'+k+'" value="'+Math.abs(r.points[k])+'"> 分</span></label>').join(''));
      }else if(tab==='roster'){
        html='<h4>参与店员考核的人员</h4><small>可勾选兼做店员的店长。管理员不参与店员考核，店长的管理评分独立保留。</small>'+T.people.filter(p=>p.role!=='admin'&&!['xu','song'].includes(p.id)).map(p=>'<label class="team-row"><span>'+p.name+' · '+T.titles[p.role]+' '+T.badge(p.id,'staff',v)+'</span><input type="checkbox" name="'+p.id+'" '+(v.excluded.includes(p.id)?'':'checked')+'></label>').join('');
      }else{
        const person=T.member(personId);
        const list=T.people.filter(p=>!['xu','song'].includes(p.id));
        const history=v.ledger.filter(e=>e.id===personId&&(!['clerk','desk','staff'].includes(new URLSearchParams(location.search).get('demoRole'))||!['bad','critique','customerBad'].includes(e.action)));
        const sum=history.reduce((a,e)=>a+Number(e.cash||0),0);
        html='<label class="team-row">查看人员<select name="person">'+choices(Object.fromEntries(list.map(p=>[p.id,p.name+' · '+T.titles[p.role]])),personId)+'</select></label>'+
          '<div class="team-summary">'+T.badge(person.id,person.role,v)+'<br>本轮奖罚合计　¥'+sum.toFixed(2)+'</div>'+
          '<h4>积分与佣金明细</h4>'+(history.map(e=>'<div class="team-entry"><b>'+T.events[e.role][e.action][0]+'　'+(e.points>0?'+':'')+e.points+' 分</b><span>¥'+Number(e.cash||0).toFixed(2)+'</span><small>'+esc(e.why)+' · '+e.before+' → '+e.after+' · '+e.score+'分</small></div>').join('')||'<small>暂无变动</small>');
      }
      d.innerHTML='<form><header><b>'+({rules:manager?'店长等级设置':'员工等级设置',points:manager?'店长升降级条件':'员工升降级条件',roster:'考核人员',history:'积分明细'})[tab]+'</b><button type="button" data-close aria-label="关闭">×</button></header><main>'+html+'</main><footer><small role="status"></small><button type="submit">'+(tab==='history'?'关闭':'保存设置')+'</button></footer></form>';
      if(tab==='points'){
        const switchSide=side=>{
          d.querySelectorAll('[data-dir]').forEach(row=>row.hidden=row.dataset.dir!==side);
          d.querySelectorAll('[data-score]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.score===side));
        };
        if(role==='manager')d.querySelector('main').insertAdjacentHTML('beforeend','<div data-dir="minus"><small>员工满三个月未升级时，按店长当前等级扣分。填 0 可免扣。</small>'+T.levels.map((l,i)=>'<label class="team-row">'+l+'店长<input type="number" min="0" max="120" required name="stalled'+i+'" value="'+(r.stagnation?.[i]??[2,1,0,0][i])+'"></label>').join('')+'</div>');
        d.querySelectorAll('[data-score]').forEach(b=>b.onclick=()=>switchSide(b.dataset.score));switchSide('plus');
      }
      const form=d.querySelector('form'),msg=d.querySelector('[role=status]');
      const value=n=>form.elements[n].value;
      form.onchange=e=>{
        if(e.target.name==='role'){role=value('role');render()}
        if(e.target.name==='person'){personId=value('person');role=T.member(personId).role;render()}
      };
      form.onsubmit=e=>{
        e.preventDefault();
        const data=T.read();
        if(tab==='rules'||tab==='points'){
          const limits=tab==='points'?r.limits:[0,1,2].map(i=>Number(value('limit'+i)));
          if(limits[0]>=limits[1]||limits[1]>=limits[2]){msg.textContent='请按合格、优秀、卓越递增填写';return}
          const points=tab==='rules'?r.points:Object.fromEntries(Object.entries(T.events[role]).map(([k,[,n]])=>[k,k==='stalled'?r.points[k]:Number(value(k))*Math.sign(n)]));
          data.rules[role]={...r,points,limits};
          if(role==='manager'&&tab==='points')data.rules.manager.stagnation=[0,1,2,3].map(i=>Number(value('stalled'+i)));
        }else if(tab==='roster'){
          data.excluded=[...form.querySelectorAll('input:not(:checked)')].map(el=>el.name);
        }else{
          d.close();return;
        }
        if(!T.save(data)){msg.textContent='保存失败，请检查存储';return}
        v=data;
        if(tab==='history')render();
        d.querySelector('[role=status]').textContent=tab==='history'?'已关闭':'设置已保存';
      };
    }
    d.onclick=e=>{
      if(e.target===d||e.target.closest('[data-close]'))d.close();
      if(e.target.dataset.tab){tab=e.target.dataset.tab;v=T.read();render()}
    };
    d.onclose=()=>{d.remove();document.dispatchEvent(new Event('team-refresh'))};
    render();d.showModal();
  }
  window.TeamPanel={open};
  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-team-open]');
    if(target){e.preventDefault();e.stopPropagation();open(target.dataset.teamOpen||'rules',target.dataset.personId||'chen')}
  },true);
})();
window.editRewards=function rewardStudio(catalog){
  const T=window.TeamScore,D=window.MemberPointsData,s=T.policy();
  const key='store.demo.catalog.v2';
  const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const project=x=>['tech','service'].includes(x.kind);
  const photo=x=>x.image||'../member/assets/draw/real/'+(x.img||(!project(x)?x.id:'giftbox'))+'.png';
  const d=document.createElement('dialog');
  d.className='team-panel jp-screen';
  document.body.append(d);
  let rows=structuredClone(catalog?D.GIFTS:s.gifts),filter='all',draft=null,busy=false;
  const q=selector=>d.querySelector(selector);
  const field=(label,key,value,min=0)=>`<label>${label}<input name="${key}" required type="number" step="1" min="${min}" max="999999" value="${esc(value)}"></label>`;
  const options=(values,current)=>values.map(([k,l])=>`<option value="${k}" ${k==current?'selected':''}>${l}</option>`).join('');
  const used=x=>catalog?D.read(localStorage).redemptions.filter(r=>r.giftId===x.id).length:Object.values(T.read().reviews).filter(r=>r.reward?.giftId===x.id).length;
  const save=()=>{
    try{
      if(catalog){const now=new Date(Date.now()+28800000);
        const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,0)).toISOString().slice(0,10);
        localStorage.setItem(key,JSON.stringify(rows));
        localStorage.setItem('jp.points.period',JSON.stringify({start:end.slice(0,8)+'01',end}));D.GIFTS.splice(0,D.GIFTS.length,...rows);D.CATALOG.splice(0,D.CATALOG.length,...rows.filter(g=>!g.replacement))}
      else{
        const v=T.read();v.service={...s,gifts:rows};
        if(!T.save(v))throw Error();
      }
      return true;
    }catch{q('[role=status]').textContent='保存失败，存储空间不足，请减少图片';return false}
  };
  function render(note=''){
    const title=draft?(project(draft)?'项目设置':'产品设置'):catalog?'积分设置':'评价设置';
    const body=draft?editor():`
      ${catalog?'<section><h4>积分兑换活动</h4><small>保存后本月生效。产品按库存兑换，项目按服务次数预约。</small></section>':`<section><h4>店员服务评价</h4>
        <div class="jp-grid">${field('评价间隔（天）','days',s.days,1)}<label>评价范围<small>同一会员每个周期仅可点评一位店员</small></label></div>
        <small>活动服务按已审核记录单独评价，不受间隔限制。</small>
        <div class="jp-grid"><label>奖励方案<select name="type">${options([['points','奖励积分'],['gift','随机礼品']],s.type)}</select></label>${field('奖励积分','points',s.points,1)}</div>
        <label>礼品领取时间<select name="delay">${options([1,2,3].map(n=>[n,'评价成功 '+n+' 个月后']),s.delay)}</select></label>
        <small>好评、差评奖励相同。礼品发完后改发所设积分。</small></section>`}
      <div class="jp-between"><strong>${catalog?'兑换内容':'奖励产品'} · ${rows.filter(g=>!g.replacement).length}</strong><button data-add>＋ 添加${catalog?'内容':'产品'}</button></div>
      ${catalog?'<nav>'+[['all','全部'],['goods','产品'],['service','项目']].map(([k,l])=>`<button type="button" data-filter="${k}" aria-pressed="${filter===k}">${l}</button>`).join('')+'</nav>':''}
      ${rows.map((g,i)=>g.replacement||filter!=='all'&&project(g)!==(filter==='service')?'':`<section class="jp-product"><img src="${esc(photo(g))}" alt=""><div><b>${esc(g.name)}</b><small>${esc(g.spec)}</small><strong>${catalog?g.cost+' 积分 · ':''}${project(g)?'预约项目':'剩余 '+Math.max(0,g.stock-(catalog?used(g):0))+' 件'}</strong></div><button type="button" data-edit="${i}">编辑 ›</button></section>`).join('')||'<section>点击添加，上传第一件产品</section>'}`;
    d.innerHTML=`<form><header><button type="button" data-back>‹ 返回</button><b>${title}</b><span>商家端</span></header><main>${body}</main><footer><small role="status">${esc(note)}</small><button type="submit">${draft?'保存并返回':'保存设置'}</button></footer></form>`;
    if(q('[data-add]'))q('[data-add]').type='button';
    q('form').onsubmit=e=>{
      e.preventDefault();if(busy)return;
      const data=Object.fromEntries(new FormData(e.target));
      if(!draft){
        if(!catalog)Object.assign(s,{type:data.type,days:+data.days,delay:+data.delay,points:+data.points,perStaff:false});
        if(save())q('[role=status]').textContent='设置已保存';
        return;
      }
      if(!data.name.trim()){q('[role=status]').textContent='请填写名称';return}
      if(draft._new&&!draft.image&&!project(draft)){q('[role=status]').textContent='请先上传主图';return}
      const values={name:data.name.trim(),spec:data.spec.trim(),limit:Number(data.limit||1)};
      if(catalog)values.cost=+data.cost;
      if(project(draft)){values.minutes=+data.minutes;values.times=+data.times}
      else{
        if(+data.stock<used(draft)||+data.warning>+data.stock){q('[role=status]').textContent='总库存不能低于已出货量或预警值';return}
        values.stock=+data.stock-(catalog?0:used(draft));values.warning=+data.warning;
      }
      const old=rows;
      const g={...draft,...values};delete g._new;
      rows=old.some(x=>x.id===g.id)?old.map(x=>x.id===g.id?g:x):[...old,g];
      if(!save()){rows=old;return}
      draft=null;filter='all';render('已保存');
    };
    q('form').oninput=e=>{
      if(!draft){if(e.target.name)s[e.target.name]=e.target.name==='type'?e.target.value:e.target.name==='perStaff'?!!+e.target.value:+e.target.value;return}
      if(e.target.name==='warning')e.target.dataset.manual='1';
      if(e.target.name==='stock'){
        const n=+e.target.value;
        q('[data-left]').value=Math.max(0,n-used(draft));
        if(!q('[name=warning]').dataset.manual)q('[name=warning]').value=Math.floor(n/2);
      }
    };
  }
  function editor(){
    const g=draft,u=used(g),total=Number(g.stock||0)+(catalog?0:u);
    return `${catalog&&g._new?`<nav><button type="button" data-kind="goods" aria-pressed="${!project(g)}">产品</button><button type="button" data-kind="service" aria-pressed="${project(g)}">项目</button></nav>`:''}
      <section><h4>主图与详情图</h4><label class="jp-upload"><img alt="" src="${esc(photo(g))}"><div>＋ 上传主图<small>JPG、PNG、WebP</small></div><input type="file" data-picture hidden accept="image/*"></label>
      <div class="jp-images">${(g.details||[]).map((src,i)=>`<button type="button" data-del="${i}"><img src="${esc(src)}" alt="详情图">×</button>`).join('')}<label>＋ 详情图<input type="file" data-extra hidden multiple accept="image/*"></label></div></section>
      <section><label>${project(g)?'项目':'产品'}名称<input name="name" required maxlength="36" value="${esc(g.name)}"></label>
      <label>规格与说明<input name="spec" maxlength="100" value="${esc(g.spec)}"></label>
      ${catalog?`<div class="jp-grid">${field('兑换积分','cost',g.cost,1)}${field('每人限兑','limit',g.limit,1)}</div>`:''}</section>
      ${project(g)?`<section class="jp-grid">${field('服务次数','times',g.times||1,1)}${field('时长（分钟）','minutes',g.minutes||60,1)}</section>`:`<section><h4>库存设置</h4><div class="jp-grid">${field('总库存（件）','stock',total)}${field('库存预警值','warning',g.warning??Math.floor(total/2))}<label>已出货<input readonly value="${u}"></label><label>剩余库存<input readonly data-left value="${Math.max(0,total-u)}"></label></div></section>`}`;
  }
  function capture(){
    if(!draft)return;
    for(const [key,value] of new FormData(q('form')))if(['name','spec','minutes','times','stock','warning','limit','cost'].includes(key))draft[key]=['name','spec'].includes(key)?value:+value-(key==='stock'&&!catalog?used(draft):0);
  }
  d.onclick=e=>{
    const b=e.target.closest('button');if(!b||busy||b.type==='submit')return;
    const a=b.dataset;capture();
    if('back'in a){if(!draft){d.close();return}draft=null}
    if('filter'in a)filter=a.filter;
    if('add'in a)draft={id:'item'+Date.now(),name:'',spec:'',stock:10,limit:1,cost:100,worth:0,cash:0,img:'giftbox',tone:'rose',_new:true};
    if('edit'in a)draft=structuredClone(rows[+a.edit]);
    if('kind'in a){draft.kind=a.kind;if(a.kind==='service')draft.draw='bowl';else delete draft.draw}
    if('del'in a)draft.details.splice(+a.del,1);
    render();
  };
  d.onchange=async e=>{
    if(e.target.type!=='file')return;
    const input=e.target;capture();busy=true;
    try{
      for(const file of input.files){
        if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('图片类型不支持');
        const img=await createImageBitmap(file),c=document.createElement('canvas'),ratio=Math.min(1,600/Math.max(img.width,img.height));
        c.width=img.width*ratio;c.height=img.height*ratio;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
        const url=c.toDataURL('image/jpeg',.79);
        if('picture'in input.dataset)draft.image=url;else (draft.details??=[]).push(url);
      }
      render('图片已添加，保存后生效');
    }catch{q('[role=status]').textContent='图片读取失败'}finally{busy=false}
  };
  d.onclose=()=>d.remove();render();d.showModal();
};
