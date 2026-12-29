(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.InteligenciaCalculo=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  function monthIndex(month){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Mês inválido.');const [y,m]=month.split('-').map(Number);return y*12+m-1;}
  function history(rows){
    const seen=new Set();
    return rows.map(r=>{monthIndex(r.month);if(seen.has(r.month)||!Number.isFinite(r.value)||r.value<=0)throw Error('Informe meses únicos e valores FIPE positivos.');seen.add(r.month);return {month:r.month,value:r.value,...(r.source?{source:r.source}:{})};}).sort((a,b)=>a.month.localeCompare(b.month));
  }
  function trend(rows){const h=history(rows);if(h.length<2)return null;const first=h[0],last=h[h.length-1];return Math.expm1(Math.log(last.value/first.value)/(monthIndex(last.month)-monthIndex(first.month)));}
  function calculate(input){
    const {sale,offer,fixed,monthly,capital,fees,margin,discount,rate}=input;
    if(!Number.isFinite(sale)||sale<=0)throw Error('Informe o preço provável de venda hoje.');
    for(const n of [fixed,monthly,capital,fees,margin,discount])if(!Number.isFinite(n)||n<0)throw Error('Custos e percentuais devem ser não negativos.');
    if(fees+margin>=1||discount>=1)throw Error('Taxas + margem e desconto devem ser inferiores a 100%.');
    if(rate!==null&&(!Number.isFinite(rate)||rate<=-1))throw Error('A variação mensal precisa ser maior que -100%.');
    if(offer!==null&&(!Number.isFinite(offer)||offer<0))throw Error('Oferta inválida.');
    return [30,60,90].map(days=>{
      if(rate===null)return {days,unknown:true};
      const months=days/30,exit=sale*Math.pow(1+rate,months),carrying=fixed+monthly*months;
      const rawMax=(exit*(1-fees-margin)-carrying)/(1+capital*months);
      const max=Math.max(0,rawMax);
      const stockCost=offer===null?null:monthly*months+offer*capital*months;
      const profit=offer===null?null:exit*(1-fees)-fixed-stockCost-offer;
      const ask=exit/(1-discount);
      if(![exit,max,ask,...(profit===null?[]:[profit,stockCost])].every(Number.isFinite))throw Error('Valores fora do limite de cálculo.');
      return {days,exit,max,ask,stockCost,profit,marginActual:profit===null?null:profit/exit,viable:rawMax>0,withinTarget:offer===null?null:rawMax>=0&&offer<=rawMax};
    });
  }
  return {monthIndex,history,trend,calculate};
});
