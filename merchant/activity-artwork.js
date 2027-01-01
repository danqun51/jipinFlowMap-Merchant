// 交互演示使用本地素材。确认后通过原上传控件回填，沿用各页面的压缩、限额和保存逻辑。
(function(){
  'use strict';
  const modes={
    share:['分享图','[data-share-image],[data-activity-share-image],#share-image','#activity-name,[data-field="title"],#activity-title,#share-title'],
    cover:['主图','[data-item-main-image],[data-editor-image],[data-gift-file],[data-gift-image-file],#gallery-product-image','[data-item-field="name"],[data-product-field="name"],[data-gift-field="name"],[data-draft="name"],#gallery-product-name'],
    event:['活动图','[data-activity-editor-image]','[data-activity-image-field="name"]'],
    details:['详情图','[data-item-detail-images],[data-product-detail-images],[data-gift-details]','[data-item-field="name"],[data-product-field="name"],[data-draft="name"],[data-gift-field="name"]']
  };
  function draw(image,title,caption,i,store,address,reward,prompt){
    const canvas=document.createElement('canvas');
    canvas.width=800;canvas.height=640;
    const ctx=canvas.getContext('2d');
    const scale=Math.max(800/image.width,640/image.height)*[1,1.45,1.12][i];
    const w=image.width*scale,h=image.height*scale;
    ctx.drawImage(image,(800-w)*[.5,.65,.25][i],(640-h)*.5,w,h);
    if(/暖色|暖调|冷色|冷调/.test(prompt)){
      ctx.fillStyle=/冷色|冷调/.test(prompt)?'rgba(65,139,196,.15)':'rgba(244,157,88,.15)';
      ctx.fillRect(0,0,800,640);
    }
    const top=i===2, gradient=ctx.createLinearGradient(0,top?0:640,0,top?360:250);
    gradient.addColorStop(0,'rgba(32,17,10,.92)');gradient.addColorStop(1,'rgba(32,17,10,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,800,640);
    ctx.fillStyle='#fff';ctx.font='bold 42px sans-serif';
    ctx.fillText(title,42,top?84:526,716);
    ctx.font='26px sans-serif';ctx.fillStyle='#ffe6bb';
    ctx.fillText(caption||['会员精选','细节展示','使用场景'][i],42,top?136:582,716);
    if(reward){
      ctx.fillStyle='#ffe6bb';ctx.font='bold 26px sans-serif';
      ctx.fillText('转发奖励 '+reward,42,461,716);
    }
    if(store||address){
      ctx.fillStyle='#143044be';ctx.fillRect(0,0,800,66);
      ctx.fillStyle='white';ctx.fillText([store,address].filter(Boolean).join('  ·  '),42,43,716);
    }
    return canvas;
  }
  function fitPosterDialog(dialog){
    // 内嵌设置页的 visualViewport 通常保持原高，键盘只会缩小最外层的可视区域。
    const host=window.frameElement;
    host?.setAttribute('data-poster-open','');
    const windows=[window];
    let current=window;
    while(current.frameElement){
      current=current.parent;
      windows.push(current);
    }
    function fit(){
      const outer=windows.at(-1);
      let top=outer.visualViewport?.offsetTop||0;
      let bottom=top+(outer.visualViewport?.height||outer.innerHeight);
      for(let i=windows.length-2;i>=0;i--){
        const frame=windows[i].frameElement;
        if(!frame)return;
        const rect=frame.getBoundingClientRect();
        const scale=rect.height/frame.offsetHeight||1;
        top=Math.max(0,(top-rect.top)/scale-frame.clientTop);
        bottom=Math.min(frame.clientHeight,(bottom-rect.top)/scale-frame.clientTop);
      }
      const height=Math.floor(bottom-top);
      if(height<=0)return;
      dialog.style.setProperty('--poster-height',height+'px');
      dialog.style.setProperty('--poster-top',top+'px');
      dialog.classList.toggle('is-compact',height<600);
      dialog.classList.toggle('is-short',height<390);
    }
    fit();
    const targets=new Set(windows.flatMap(w=>[w,w.visualViewport]).filter(Boolean));
    for(const target of targets){
      target.addEventListener('resize',fit);
      target.addEventListener('scroll',fit);
    }
    function cleanup(){
      host?.removeAttribute('data-poster-open');
      window.removeEventListener('pagehide',cleanup);
      for(const target of targets){
        target.removeEventListener('resize',fit);
        target.removeEventListener('scroll',fit);
      }
    }
    window.addEventListener('pagehide',cleanup);
    dialog.addEventListener('close',cleanup,{once:true});
  }
  function open(button){
    const key=button.dataset.poster;
    const [label,selector,nameSelector]=modes[key];
    const input=document.querySelector(selector);
    const share=key==='share',detail=key==='details',count=detail?3:1;
    const dialog=document.createElement('dialog');
    dialog.className='poster-dialog';dialog.setAttribute('aria-label','AI 生成'+label);
    if(share)dialog.classList.add('share-poster');
    dialog.innerHTML=`<header><div><b>AI 生成${label}</b><small>填写${share?'活动':'商品或项目'}信息和提示词，预览后回填</small></div><button type="button" data-close aria-label="关闭">×</button></header>
      <main>
        <div class="poster-hint"><b>填写生成内容</b><span>${detail?'3 张详情图':'固定场景'} · 5∶4</span></div>
        ${share?`<label>店铺名称<input name="shop" maxlength="22" placeholder="例如：集道美颜中心"></label>
        <label>转发奖励<input name="reward" maxlength="18" placeholder="例如：2 元"></label>
        <label>活动地址<input name="address" maxlength="36" placeholder="例如：上海市静安区南京西路 88 号"></label>`:''}
        <label>${share?'活动名称':'图片内容'}<input name="subject" maxlength="40" placeholder="填写名称或图片主题"></label>
        <label>${share?'分享文案':detail?'文字描述':'自定义文字'}<input name="caption" maxlength="26" placeholder="选填，显示在图片上"></label>
        <label>生图提示词<textarea name="prompt" maxlength="500" rows="4" placeholder="描述画面、色调和风格，最多 500 字"></textarea></label>
        <small class="poster-guide">本地模板演示 · ${detail?'依次展示主题、细节和使用场景。':'填写的名称和文案将排入图片。'}</small>
        <div class="poster-images"></div><small role="status"></small>
      </main>
      <footer><button type="button" data-close>取消</button><button type="button" data-generate>生成${count}张预览</button></footer>`;
    const q=s=>dialog.querySelector(s),subject=q('[name=subject]'),submit=q('[data-generate]'),images=q('.poster-images'),status=q('[role=status]');
    subject.value=document.querySelector(nameSelector)?.value?.trim().slice(0,40)||'';
    q('[name=prompt]').value=share?'生成一张适合微信分享的活动宣传图。以门店为背景，柔和暖色，突出活动名称。店铺、地址和奖励文字清晰易读，横向比例 5∶4。':detail?'围绕商品或项目名称生成三张详情图，依次展示主题、细节和使用场景。画面简洁，色调统一，保留文字空间。':'以商品或项目为主体，背景简洁，光线自然，突出名称和主要特点，横向比例 5∶4。';
    if(share&&subject.value){
      const marker=document.createElement('span');
      marker.className='poster-auto';
      marker.textContent='自动读取';
      subject.after(marker);
      subject.addEventListener('input',()=>marker.remove(),{once:true});
    }
    const initial=submit.textContent;
    dialog.oninput=()=>{images.replaceChildren();submit.textContent=initial;status.textContent=''};
    const cancel=q('footer [data-close]');
    dialog.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{
      if(b===cancel && images.children.length){
        dialog.classList.remove('is-preview');
        images.replaceChildren();
        status.textContent='';
        submit.textContent=initial;
        cancel.textContent='取消';
        return;
      }
      dialog.close();
    });
    dialog.onclose=()=>dialog.remove();
    submit.onclick=async()=>{
      const title=subject.value.trim();
      if(!title){subject.focus();status.textContent=share?'请填写活动名称':'请填写图片内容';return}
      if(detail&&(!input||parseInt(input.closest('.product-detail-panel').querySelector('.product-detail-count').textContent,10)>0)){
        status.textContent='最多 3 张，请先为三张详情图留出位置。';return;
      }
      submit.disabled=true;
      const fields=dialog.querySelectorAll('input,textarea');
      fields.forEach(el=>el.disabled=true);
      try{
        if(images.children.length){
          const transfer=new DataTransfer();
          for(const canvas of images.children){
            const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.86));
            if(!blob)throw Error();
            transfer.items.add(new File([blob],key+'-'+(transfer.items.length+1)+'.jpg',{type:blob.type}));
          }
          if(!dialog.open||!input.isConnected)return;
          input.files=transfer.files;
          dialog.close();
          input.dispatchEvent(new Event('change',{bubbles:true}));return;
        }
        const image=new Image();
        const prompt=q('[name=prompt]').value.trim();
        const template=text=>/门店/.test(text)?'shop':/霜|膏/.test(text)?'cream':/洗|洁面/.test(text)?'cleanser':'';
        const asset=template(prompt)||(share||key==='event'?'shop':template(title)||'mist');
        image.src='../member/assets/gift/'+asset+'.jpg';await image.decode();
        if(!dialog.open)return;
        images.replaceChildren(...Array.from({length:count},(_,i)=>draw(image,title,q('[name=caption]').value.trim(),i,q('[name=shop]')?.value.trim(),q('[name=address]')?.value.trim(),q('[name=reward]')?.value.trim(),prompt)));
        submit.textContent='采用'+count+'张图片';status.textContent='请核对图片与实际内容是否相符。';
        dialog.classList.add('is-preview');
        cancel.textContent='返回修改';
      }catch{status.textContent='预览或回填失败，请重试或手动上传。'}
      finally{fields.forEach(el=>el.disabled=false);submit.disabled=false}
    };
    fitPosterDialog(dialog);
    document.body.append(dialog);dialog.showModal();
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-poster]');
    if(button)open(button);
  });
})();
