/* 交互稿的活动报价。定金计入总价，选择不写回商户配置。 */
(function(root){
  'use strict';
  const fen = n => Math.round(Number(n)*100);
  function validate(rule, sale) {
    if (!rule) return '';
    const price = n => /^\d+(\.\d{1,2})?$/.test(String(n)) && fen(n)>0 && Number.isSafeInteger(fen(n));
    if (!Array.isArray(rule.tiers)||rule.tiers.length>3) return '最多可设置三档定金';
    if (rule.depositOnly) {
      if (rule.tiers.length<2) return '多定金须设置两至三档';
      let previous=0;
      for (const tier of rule.tiers) {
        if (!price(tier.amount)||fen(tier.amount)<=previous||fen(tier.amount)>fen(sale)) return '定金须逐档增加且不超过活动价';
        if (fen(tier.total)!==fen(sale)) return '普通定金档的总价须与活动价一致';
        previous=fen(tier.amount);
      }
      return '';
    }
    const tiersOnly=rule.tiersOnly===true && rule.tiers.length;
    if (!tiersOnly && (!price(rule.online) || fen(rule.online)>=fen(sale))) return '线上直付价须大于 0 且低于会员付款价';
    let previous = fen(sale)+1, amount = 0;
    for (const t of rule.tiers) {
      if (!price(t.amount) || !price(t.total) || fen(t.amount)<=amount || fen(t.amount)>=fen(t.total)) return '定金须逐档增加并低于成交价';
      if (fen(t.total)>fen(sale)) return '成交价不能高于会员付款价';
      if (fen(t.total)>=previous) return '各档成交价须逐档降低';
      if (!tiersOnly && fen(t.total)<=fen(rule.online)) return '成交价须高于线上直付价';
      if (fen(t.amount)*5>fen(t.total)) return '请将定金设在本档成交价的 20% 以内';
      previous=fen(t.total); amount=fen(t.amount);
    }
    return '';
  }
  function quote(rule, sale, plan, mode, selected) {
    const canDeposit=plan==='zero'||(plan==='installment'&&rule.required);
    const tier=canDeposit && (rule.tiers.find(t=>fen(t.amount)===fen(selected)) || (rule.required && rule.tiers[0]));
    return {
      sale: tier ? Number(tier.total) : !rule.depositOnly && !rule.tiersOnly && mode==='online' && plan==='once' ? Number(rule.online) : Number(sale),
      deposit:tier ? Number(tier.amount) : 0,
      gift: !rule.giftOnly || !!tier,
      notice: !tier ? '' : (rule.refundable ? (rule.limited ? '参与活动后定金不可退' : '定金可申请退还') : '定金不可退') + ' · 定金已含在最终优惠价内'
    };
  }
  const api={validate,quote};
  if(typeof module!=='undefined')module.exports=api;else root.BeautyOffer=api;
})(globalThis);
