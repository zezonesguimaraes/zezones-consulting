(function(){
'use strict';
const states=new Map(), money=n=>n===null?'—':n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),pct=n=>n===null?'—':(n*100).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%';
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('style.css',document.currentScript.src);document.head.append(css);
const dialog=document.createElement('dialog');dialog.className='zc-inteligencia';dialog.setAttribute('aria-labelledby','zc-int-title');
dialog.innerHTML=`<div class="zc-int-wrap">
<header><div><p class="zc-kicker">ZÉZONES CONSULTING</p><h1 id="zc-int-title">Inteligência comercial</h1><p id="zc-int-vehicle"></p></div><button type="button" id="zc-int-close" class="zc-secondary">Fechar</button></header>
<p class="zc-note">Simulação interna · não altera o preço do anúncio nem registra uma venda. Dados e histórico ficam apenas nesta sessão; não são sincronizados.</p>
<section><h2>Referência FIPE</h2><p>Informe os valores da versão e ano-modelo corretos, mês a mês. Os dados são manuais, não consultados automaticamente.</p>
<div class="zc-fields zc-history-fields"><label>Código FIPE (opcional)<input id="zc-code" type="text" maxlength="20" placeholder="Ex.: 000000-0"></label><label>Mês de referência<input id="zc-month" type="month"></label><label>Valor FIPE (R$)<input id="zc-fipe" type="number" min="0.01" step="0.01" inputmode="decimal"></label><button type="button" id="zc-add">Adicionar / atualizar</button></div>
<div id="zc-history" class="zc-history"></div><div class="zc-summary"><div><small>Última FIPE informada</small><strong id="zc-last">—</strong></div><div><small>Variação mensal histórica</small><strong id="zc-trend">—</strong></div></div></section>
<section><h2>Premissas da negociação</h2><p>O valor provável de saída é o valor que você acredita conseguir na venda, não necessariamente a FIPE nem o preço anunciado.</p>
<div class="zc-fields">
<label>Preço provável de venda hoje (R$)<input id="zc-sale" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Informe sua estimativa"></label>
<label>Oferta de compra (R$) — opcional<input id="zc-offer" type="number" min="0" step="0.01" inputmode="decimal"></label>
<label>Preparação e despesas únicas (R$)<input id="zc-fixed" type="number" min="0" step="0.01" inputmode="decimal" value="0"></label>
<label>Custo mensal de estoque (R$)<input id="zc-monthly" type="number" min="0" step="0.01" inputmode="decimal" value="0"></label>
<label>Custo mensal do capital (%)<input id="zc-capital" type="number" min="0" step="0.01" value="0"></label>
<label>Impostos / comissões sobre venda (%)<input id="zc-fees" type="number" min="0" max="99.99" step="0.01" value="0"></label>
<label>Margem desejada sobre venda (%)<input id="zc-margin" type="number" min="0" max="99.99" step="0.01" value="10"></label>
<label>Desconto de negociação previsto (%)<input id="zc-discount" type="number" min="0" max="99.99" step="0.01" value="0"></label>
<label>Variação mensal estimada (%)<input id="zc-rate" type="number" min="-99.99" step="0.01" placeholder="Usar histórico FIPE"></label>
</div><p class="zc-note">Os custos começam em zero e a margem em 10%; ajuste-os à sua operação. Preencha a variação manualmente para simular um cenário, inclusive 0% para estabilidade. O custo do capital usa juros simples sobre a compra.</p>
</section>
<section><h2>Projeções de saída</h2><p id="zc-assumption"></p><p class="zc-error" id="zc-error" role="status"></p><div class="zc-results" id="zc-results"></div><p class="zc-note">Preço máximo de compra = saída líquida menos margem-alvo e despesas, incluindo capital parado. Preço sugerido de anúncio considera o desconto informado. Tendências são cenários matemáticos, não garantias de mercado.</p></section>
</div>`;
document.body.append(dialog);
const $=id=>dialog.querySelector('#zc-'+id), ids=['code','sale','offer','fixed','monthly','capital','fees','margin','discount','rate'];let key=null,rows=[];
const val=id=>$(id).value===''?null:Number($(id).value);
function save(){if(key!==null)states.set(key,{rows:rows.map(r=>({...r})),values:Object.fromEntries(ids.map(id=>[id,$(id).value]))});}
function render(){
 const api=window.InteligenciaCalculo; $('history').replaceChildren();
 for(const r of rows){const line=document.createElement('div'),label=document.createElement('span'),remove=document.createElement('button');label.textContent=r.month.split('-').reverse().join('/')+' · '+money(r.value);remove.type='button';remove.className='zc-secondary';remove.textContent='Remover';remove.setAttribute('aria-label','Remover FIPE '+r.month);remove.onclick=()=>{rows=rows.filter(x=>x.month!==r.month);save();render();};line.append(label,remove);$('history').append(line);}
 if(!rows.length)$('history').textContent='Nenhum valor informado.';
 const last=rows.at(-1),historical=api.trend(rows);$('last').textContent=last?money(last.value)+' · '+last.month.split('-').reverse().join('/'):'—';$('trend').textContent=pct(historical);
 const manual=val('rate'),rate=manual===null?historical:manual/100;
 $('assumption').textContent=rate===null?'Informe pelo menos dois meses FIPE ou uma variação mensal estimada.':(manual===null?'Cenário baseado na variação histórica informada: ':'Cenário manual: ')+pct(rate)+' ao mês.';
 $('error').textContent='';$('results').replaceChildren();
 if(val('sale')===null){$('error').textContent='Informe o preço provável de venda para calcular.';return;}
 try{
 const scenarios=api.calculate({sale:val('sale'),offer:val('offer'),fixed:val('fixed')??0,monthly:val('monthly')??0,capital:(val('capital')??0)/100,fees:(val('fees')??0)/100,margin:(val('margin')??0)/100,discount:(val('discount')??0)/100,rate});
 for(const s of scenarios){const card=document.createElement('article'),title=document.createElement('h3');title.textContent=s.days+' dias';card.append(title);
 if(s.unknown){const p=document.createElement('p');p.textContent='Aguardando variação mensal.';card.append(p);}
 else{const metrics=[['Venda provável',money(s.exit)],['Máximo de compra',s.viable?money(s.max):'Sem margem viável'],['Anúncio sugerido',money(s.ask)],['Custo de estoque',money(s.stockCost)],['Lucro estimado',money(s.profit)],['Margem estimada',pct(s.marginActual)]];for(const [label,value] of metrics){const item=document.createElement('div'),a=document.createElement('small'),b=document.createElement('strong');a.textContent=label;b.textContent=value;item.append(a,b);card.append(item);}if(s.withinTarget!==null){const p=document.createElement('p');p.className=s.withinTarget?'zc-good':'zc-bad';p.textContent=s.withinTarget?'Oferta dentro da margem desejada':'Oferta acima do limite de compra';card.append(p);}}
 $('results').append(card);}
 }catch(e){$('error').textContent=e.message;}
}
$('add').onclick=()=>{try{const month=$('month').value,value=val('fipe');rows=window.InteligenciaCalculo.history([...rows.filter(r=>r.month!==month),{month,value}]);$('fipe').value='';save();render();}catch(e){$('error').textContent=e.message;}};
for(const id of ids)$(id).addEventListener('input',()=>{save();render();});
$('close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{save();key=null;rows=[];for(const id of ids)$(id).value='';$('history').replaceChildren();$('results').replaceChildren();$('vehicle').textContent='';});
function open(scope,vehicle){
 if(dialog.open)return;key=scope;const existing=states.get(key);rows=existing?.rows.map(r=>({...r}))||[];
 const defaults={code:'',sale:'',offer:'',fixed:'0',monthly:'0',capital:'0',fees:'0',margin:'10',discount:'0',rate:''};
 for(const id of ids)$(id).value=existing?.values[id]??defaults[id];
 $('month').value=new Date().toISOString().slice(0,7);$('fipe').value='';
 $('vehicle').textContent=vehicle?([vehicle.marca,vehicle.modelo,vehicle.versao,vehicle.ano_modelo].filter(Boolean).join(' · ')+(Number(vehicle.preco)>0?' | Anunciado: '+money(Number(vehicle.preco)):'')):'Simulação de uma nova negociação';
 dialog.showModal();render();
}
window.openInteligencia=async function(vehicle=null){
 try{const result=await window.zClient?.auth.getUser();const user=result?.data?.user;if(!user)throw Error('Entre no sistema para abrir a ferramenta.');if(vehicle&&String(vehicle.user_id)!==String(user.id))throw Error('Veículo não pertence à sua conta.');open(user.id+':'+(vehicle?.id||'nova'),vehicle);}catch(e){alert(e.message);}
};
document.getElementById('sideInteligencia')?.addEventListener('click',()=>window.openInteligencia());
if(document.body.dataset.inteligenciaDemo==='true'){document.getElementById('demoOpen').onclick=()=>open('demo',null);open('demo',null);}
})();
