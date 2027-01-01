/* 独立预览的同标签页提现演示。只存时间和金额，不存身份、号码或实际账户。 */
(function (root) {
  'use strict';
  const prefix='sign-preview.07ca905.withdraw.';
  function read(role){
    try{
      const list=JSON.parse(sessionStorage.getItem(prefix+role));
      if(Array.isArray(list))return list.filter(item=>item&&Number.isSafeInteger(item.cents)&&item.cents>0&&
        Number.isSafeInteger(item.time)&&item.time>0&&item.time<=8640000000000000);
    }catch{}
    return [];
  }
  function append(role, cents, time){
    try{sessionStorage.setItem(prefix+role, JSON.stringify([...read(role),{cents,time}]))}catch{}
  }
  function memberWallet(){
    const model=root.MemberWalletData;
    const w=model.clone(model.INITIAL);
    let seq=19;
    for(const row of read('member')){
      const amount=row.cents/100;
      if(amount>=model.MIN&&amount<=w.balance)model.withdraw(w,amount,new Date(row.time),seq++,'manual');
    }
    return {w,seq};
  }
  root.DemoWalletSession={read,append,memberWallet};
})(window);
