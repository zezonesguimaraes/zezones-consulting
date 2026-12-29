(function(){
'use strict';
const states=new Map(), money=n=>n===null?'—':n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),pct=n=>n===null?'—':(n*100).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%';
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('style.css?v=2',document.currentScript.src);document.head.append(css);
const dialog=document.createElement('dialog');dialog.className='zc-inteligencia';dialog.setAttribute('aria-labelledby','zc-int-title');
dialog.innerHTML=`<div class="zc-int-wrap">
<header><div><p class="zc-kicker">ZÉZONES CONSULTING</p><h1 id="zc-int-title">Inteligência comercial</h1><p id="zc-vehicle"></p></div><button type="button" id="zc-close" class="zc-secondary">Fechar</button></header>
<p class="zc-note">Simulação interna · não altera o preço do anúncio nem registra uma venda. Dados e histórico ficam apenas nesta sessão; não são sincronizados.</p>
<section><h2>Referência FIPE</h2><p>Consulte por código FIPE ou selecione marca, versão e ano-modelo. A fonte externa FIPE API (Parallelum) não é a FIPE oficial; confira a identificação antes de importar.</p>
<div class="zc-fields zc-fipe-fields">
<div class="zc-picker"><span class="zc-picker-label">Marca</span><input type="hidden" id="zc-brand"><button type="button" id="zc-brand-open" class="zc-picker-trigger" aria-expanded="false" disabled>Carregando marcas…</button><div id="zc-brand-list" class="zc-picker-list" hidden></div></div>
<div class="zc-picker"><span class="zc-picker-label">Modelo / versão</span><input type="hidden" id="zc-model"><button type="button" id="zc-model-open" class="zc-picker-trigger" aria-expanded="false" disabled>Escolha a marca primeiro</button><div id="zc-model-list" class="zc-picker-list" hidden></div></div>
<div class="zc-picker"><span class="zc-picker-label">Ano-modelo e combustível</span><input type="hidden" id="zc-year"><button type="button" id="zc-year-open" class="zc-picker-trigger" aria-expanded="false" disabled>Escolha a versão primeiro</button><div id="zc-year-list" class="zc-picker-list" hidden></div></div>
<button type="button" id="zc-brands" class="zc-secondary">Atualizar marcas</button><button type="button" id="zc-code-search" class="zc-secondary">Buscar por código FIPE abaixo</button><button type="button" id="zc-lookup" disabled>Consultar FIPE</button>
</div><p id="zc-fipe-status" role="status" aria-live="polite"></p><button type="button" id="zc-import" hidden>Confirmar veículo e importar histórico</button>
<p class="zc-note">Ao importar, o histórico atual desta simulação será substituído pelos meses encontrados. Se a fonte não responder, use a entrada manual.</p>
<div class="zc-fields zc-history-fields"><label>Código FIPE (opcional)<input id="zc-code" type="text" maxlength="20" placeholder="Ex.: 000000-0"></label><label>Mês de referência<input id="zc-month" type="month"></label><label>Valor FIPE (R$)<input id="zc-fipe" type="number" min="0.01" step="0.01" inputmode="decimal"></label><button type="button" id="zc-add">Adicionar / atualizar</button></div>
<div id="zc-history" class="zc-history"></div><div class="zc-summary"><div><small>Última FIPE informada</small><strong id="zc-last">—</strong></div><div><small>Variação mensal histórica</small><strong id="zc-trend">—</strong></div></div></section>
<section><h2>Comparação de mercado</h2><p>Informe preços anunciados de pelo menos três veículos comparáveis (mesma versão, ano, km e região). A mediana não representa venda efetiva.</p><div class="zc-fields"><label>Anúncio 1 (R$)<input id="zc-ad1" type="number" min="0" step="0.01"></label><label>Anúncio 2 (R$)<input id="zc-ad2" type="number" min="0" step="0.01"></label><label>Anúncio 3 (R$)<input id="zc-ad3" type="number" min="0" step="0.01"></label><label>Anúncio 4 (opcional)<input id="zc-ad4" type="number" min="0" step="0.01"></label><label>Anúncio 5 (opcional)<input id="zc-ad5" type="number" min="0" step="0.01"></label><label>Desconto estimado para fechar (%)<input id="zc-market-discount" type="number" min="0" max="99.99" step="0.01" value="0"></label></div><p id="zc-market-result" aria-live="polite"></p><button type="button" id="zc-use-market" disabled>Usar estimativa de saída</button></section>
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
const $=id=>dialog.querySelector('#zc-'+id), ids=['code','sale','offer','fixed','monthly','capital','fees','margin','discount','rate','ad1','ad2','ad3','ad4','ad5','market-discount'];let key=null,rows=[],lookup=null,mode='model',generation=0;const fipe=window.ZCFipe.api();
const val=id=>$(id).value===''?null:Number($(id).value);
function save(){if(key!==null)states.set(key,{rows:rows.map(r=>({...r})),values:Object.fromEntries(ids.map(id=>[id,$(id).value]))});}
function render(){
 const api=window.InteligenciaCalculo; $('history').replaceChildren();
 for(const r of rows){const line=document.createElement('div'),label=document.createElement('span'),remove=document.createElement('button');label.textContent=r.month.split('-').reverse().join('/')+' · '+money(r.value)+(r.source?' · '+r.source:' · Manual');remove.type='button';remove.className='zc-secondary';remove.textContent='Remover';remove.setAttribute('aria-label','Remover FIPE '+r.month);remove.onclick=()=>{rows=rows.filter(x=>x.month!==r.month);save();render();};line.append(label,remove);$('history').append(line);}
 if(!rows.length)$('history').textContent='Nenhum valor informado.';
 const last=rows.at(-1),historical=api.trend(rows);$('last').textContent=last?money(last.value)+' · '+last.month.split('-').reverse().join('/'):'—';$('trend').textContent=pct(historical);
 const m=window.ZCFipe.market(['ad1','ad2','ad3','ad4','ad5'].map(val),val('market-discount')??0);$('market-result').textContent=m?m.count+' anúncios · faixa '+money(m.min)+' a '+money(m.max)+' · mediana '+money(m.median)+' · saída estimada '+money(m.estimate):'Adicione pelo menos três preços válidos para calcular.';$('use-market').disabled=!m;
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
$('use-market').onclick=()=>{const m=window.ZCFipe.market(['ad1','ad2','ad3','ad4','ad5'].map(val),val('market-discount')??0);if(m){$('sale').value=m.estimate.toFixed(2);save();render();}};
const pickerIds=['brand','model','year'],pickerData=new Map();
const normalizePicker=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function closePicker(id){const list=$(id+'-list'),trigger=$(id+'-open');list.hidden=true;trigger.setAttribute('aria-expanded','false');}
function fillSelect(id,items,prompt){
 const el=$(id),trigger=$(id+'-open'),list=$(id+'-list');el.value='';pickerData.set(id,items);trigger.textContent=items.length?prompt:({brand:'Aguardando marcas',model:'Escolha a marca primeiro',year:'Escolha a versão ou código FIPE'}[id]);trigger.disabled=!items.length;list.replaceChildren();closePicker(id);
}
function showPicker(id){
 const list=$(id+'-list'),trigger=$(id+'-open'),items=pickerData.get(id)||[];if(!items.length)return;
 if(!list.hidden){closePicker(id);return;}
 for(const other of pickerIds)if(other!==id)closePicker(other);
 const search=document.createElement('input');search.type='search';search.placeholder='Digite para buscar';search.setAttribute('aria-label','Filtrar '+({brand:'marcas',model:'modelos',year:'anos'}[id]));search.autocomplete='off';
 const options=document.createElement('div');options.className='zc-picker-options';
 function draw(){
  const q=normalizePicker(search.value.trim());const matches=items.filter(x=>normalizePicker(x.name).includes(q));options.replaceChildren();
  for(const item of matches){const b=document.createElement('button');b.type='button';b.className='zc-picker-option';b.textContent=item.name;b.onclick=()=>{$(id).value=item.code;trigger.textContent=item.name;closePicker(id);$(id).dispatchEvent(new Event('change',{bubbles:true}));};options.append(b);}
  if(!matches.length){const p=document.createElement('p');p.textContent='Nenhuma opção encontrada.';options.append(p);}
 }
 search.addEventListener('input',draw);list.replaceChildren(search,options);list.hidden=false;trigger.setAttribute('aria-expanded','true');draw();
}
for(const id of pickerIds)$(id+'-open').onclick=()=>showPicker(id);

function resetLookup(){generation++;lookup=null;$('import').hidden=true;$('lookup').disabled=!$('year').value;$('fipe-status').textContent='';}
async function runLookup(task,onDone){const g=++generation;lookup=null;$('import').hidden=true;$('fipe-status').textContent='Consultando fonte FIPE…';try{const result=await task();if(g!==generation||!dialog.open)return;onDone(result);$('fipe-status').textContent='Toque para escolher a opção correspondente.';}catch(e){if(g===generation&&dialog.open)$('fipe-status').textContent=e.message;}}
$('brands').onclick=()=>{mode='model';fillSelect('brand',[],'Selecione a marca');fillSelect('model',[],'Selecione a versão');fillSelect('year',[],'Selecione o ano');resetLookup();$('brand-open').textContent='Carregando marcas…';runLookup(()=>fipe.brands(),x=>fillSelect('brand',x,'Selecione a marca'));};
$('brand').onchange=()=>{mode='model';fillSelect('model',[],'Selecione a versão');fillSelect('year',[],'Selecione o ano');resetLookup();if($('brand').value)runLookup(()=>fipe.models($('brand').value),x=>fillSelect('model',x,'Selecione a versão'));};
$('model').onchange=()=>{fillSelect('year',[],'Selecione o ano');resetLookup();if($('model').value)runLookup(()=>fipe.modelYears($('brand').value,$('model').value),x=>fillSelect('year',x,'Selecione o ano e combustível'));};
$('code-search').onclick=()=>{mode='code';fillSelect('brand',[],'Selecione a marca');fillSelect('model',[],'Selecione a versão');fillSelect('year',[],'Selecione o ano');resetLookup();runLookup(()=>fipe.years($('code').value),x=>fillSelect('year',x,'Selecione o ano e combustível'));};
$('code').addEventListener('input',()=>{if(mode==='code'){fillSelect('year',[],'Selecione o ano');resetLookup();}});
$('year').onchange=resetLookup;
$('lookup').onclick=async()=>{const g=++generation;lookup=null;$('import').hidden=true;$('fipe-status').textContent='Buscando valor atual e até três meses anteriores…';$('lookup').disabled=true;try{const y=$('year').value;const d=mode==='code'?await fipe.detail($('code').value,y):await fipe.modelDetail($('brand').value,$('model').value,y);const data=await fipe.history(d.codeFipe,y);if(g!==generation||!dialog.open)return;lookup=data;const v=data.vehicle;$('fipe-status').textContent=[v.brand,v.model,v.modelYear,v.fuel,v.codeFipe,money(v.value),v.referenceMonth,data.rows.length+' mês(es)',data.warning].filter(Boolean).join(' · ');$('import').hidden=false;}catch(e){if(g===generation&&dialog.open)$('fipe-status').textContent=e.message;}finally{if(g===generation)$('lookup').disabled=!$('year').value;}};
$('import').onclick=()=>{if(!lookup)return;const data=lookup;rows=data.rows.slice().sort((a,b)=>a.month.localeCompare(b.month));$('code').value=data.vehicle.codeFipe;$('import').hidden=true;$('fipe-status').textContent='Histórico importado: '+data.vehicle.model+' · '+data.rows.length+' mês(es) · '+(data.warning?'Parcial: '+data.warning:'FIPE API');save();render();};
$('close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{resetLookup();save();key=null;rows=[];for(const id of ids)$(id).value='';$('history').replaceChildren();$('results').replaceChildren();$('vehicle').textContent='';});
function open(scope,vehicle){
 if(dialog.open)return;key=scope;const existing=states.get(key);rows=existing?.rows.map(r=>({...r}))||[];
 const defaults={code:'',sale:'',offer:'',fixed:'0',monthly:'0',capital:'0',fees:'0',margin:'10',discount:'0',rate:'',ad1:'',ad2:'',ad3:'',ad4:'',ad5:'','market-discount':'0'};
 for(const id of ids)$(id).value=existing?.values[id]??defaults[id];
 fillSelect('brand',[],'Selecione a marca');fillSelect('model',[],'Selecione a versão');fillSelect('year',[],'Selecione o ano');mode='model';resetLookup();
 $('month').value=new Date().toISOString().slice(0,7);$('fipe').value='';
 $('vehicle').textContent=vehicle?([vehicle.marca,vehicle.modelo,vehicle.versao,vehicle.ano_modelo].filter(Boolean).join(' · ')+(Number(vehicle.preco)>0?' | Anunciado: '+money(Number(vehicle.preco)):'')):'Simulação de uma nova negociação';
 dialog.showModal();dialog.scrollTop=0;render();$('brands').click();
}
window.openInteligencia=async function(vehicle=null){
 try{const result=await window.zClient?.auth.getUser();const user=result?.data?.user;if(!user)throw Error('Entre no sistema para abrir a ferramenta.');if(vehicle&&String(vehicle.user_id)!==String(user.id))throw Error('Veículo não pertence à sua conta.');open(user.id+':'+(vehicle?.id||'nova'),vehicle);}catch(e){alert(e.message);}
};
document.getElementById('sideInteligencia')?.addEventListener('click',()=>window.openInteligencia());
if(document.body.dataset.inteligenciaDemo==='true'){document.getElementById('demoOpen').onclick=()=>open('demo',null);open('demo',null);}
})();
