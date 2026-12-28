(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports) module.exports=api;else root.ResearchModel=api;})(globalThis,()=>{
"use strict";
function valid(v, label, min=-Infinity, max=Infinity){if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max) throw Error(label+" 입력 범위를 확인하세요.");return v;}
function calculate(x,scenario){
 const {segments,shares,netDebt,other,price,tax}=x;
 valid(shares,"주식 수",0.000001);valid(price,"현재가",0.000001);valid(netDebt,"순차입금");valid(other,"기타 지분가치");valid(tax,"세율",0,100);
 if(!Array.isArray(segments)||segments.length<1||segments.length>20)throw Error("사업부는 1~20개로 입력하세요.");
 const rows=segments.map(s=>{
  const q=valid(s.volume,"판매량",0),p=valid(s.unitPrice,"판매단가",0),margin=valid(s.margin,"영업이익률",-100,100),da=valid(s.da,"감가상각비",0);
  const growth=valid(s[scenario],"시나리오 판매량 변화율",-100,1000),multiple=valid(s.ev,"EV/EBITDA",0,200);
  // quantity uses million units, price uses currency/unit; all other totals million currency units.
  const sales=q*(1+growth/100)*p, op=sales*margin/100, ebitda=op+da;
  return {name:s.name,sales,op,ebitda,ev:ebitda*multiple};
 });
 const total=k=>rows.reduce((a,r)=>a+r[k],0),sales=total("sales"),op=total("op"),ebitda=total("ebitda");
 const interest=valid(x.interest,"이자·기타비용");
 const pretax=op-interest,net=pretax>0?pretax*(1-tax/100):pretax; // conservative: no tax credit on losses
 const per=valid(x.per,"PER",0,200), eps=net/shares;
 const perPrice=net>0?eps*per:null;
 const enterprise=total("ev"),equity=enterprise-netDebt+other;
 const sotpPrice=rows.every(r=>r.ebitda>0)&&equity>=0?equity/shares:null;
 const returns=v=>v===null?null:(v/price-1)*100;
 if(![sales,op,ebitda,net,eps,enterprise,equity,...rows.flatMap(r=>[r.sales,r.op,r.ebitda,r.ev]),...(perPrice===null?[]:[perPrice,returns(perPrice)]),...(sotpPrice===null?[]:[sotpPrice,returns(sotpPrice)])].every(Number.isFinite))throw Error("계산 범위를 초과했습니다.");
 return {scenario,rows,sales,op,ebitda,net,eps,perPrice,sotpPrice,enterprise,equity,perUpside:returns(perPrice),sotpUpside:returns(sotpPrice)};
}
return {calculate};
});
