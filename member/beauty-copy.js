/* 项目活动模板由商户端编辑，会员端按同一份规范展示。 */
(() => {
'use strict';
// 各位置围绕默认文案上下浮动两字，标点计入字数。
const template={
  cut2:'活动价',last:'别犹豫了，现在只要',samePrice:'活动价，现在只要',
  invite:'心动不如行动',freeInvite:'零首付即可获得名额',
  encore:'你以为优惠到底了？',giftLine:'不，我们将优惠到底',
  more:'变美项目一网打尽',moreLine:'更多项目静候您的选择',
  readyLine:'名额有限，不是每个人都能抢到哦。',readyAction:'试试你的手气'
};
const validCopy=(text,min,max=min)=>typeof text==='string' && !/[<>&\u0000-\u001f\u2028\u2029]/.test(text) &&
  [...text.trim()].length>=min && [...text.trim()].length<=max;
function limits(key){
  const length=[...template[key]].length;
  return {min:Math.max(1,length-2),max:length+2};
}
function copyOf(source){
  const copy=Object.fromEntries(Object.entries(template).map(([key,base])=>[key,
    accepts(key,source?.[key])?source[key].trim():base]));
  // 兼容此前按字数范围填写的门店预览。新模板逐项校验，同一行出错不影响其他位置。
  if(source && source.version!==2){
    for(const [key,min,max] of [['cut2',3,8],['last',6,9],['invite',6,8],['encore',6,9],['giftLine',6,10],['more',6,8],['moreLine',6,10]]){
      if(validCopy(source[key],min,max))copy[key]=source[key].trim();
    }
    if(validCopy(source.ready,6,11)){
      copy.readyLine='';
      copy.readyAction=source.ready.trim();
    }
    if(validCopy(source.last,6,9))copy.samePrice=copy.last;
  }
  return copy;
}
function accepts(key,value){
  if(!Object.hasOwn(template,key))return false;
  const {min,max}=limits(key);
  return validCopy(value,min,max);
}
window.BeautyCopy={template:Object.freeze(template),limits,copyOf,accepts};
})();
