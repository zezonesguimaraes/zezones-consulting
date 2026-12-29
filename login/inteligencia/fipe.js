(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZCFipe=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const BASE='https://fipe.parallelum.com.br/api/v2';
const months=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const normalize=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function monthId(name){const m=normalize(name).match(/^([a-z]+)(?:\s+(?:de\s+)?|\s*\x2f\s*)(\d{4})$/);if(!m||!months.includes(m[1]))throw Error('Mês de referência inválido na resposta.');return m[2]+'-'+String(months.indexOf(m[1])+1).padStart(2,'0');}
function price(raw){if(typeof raw!=='string'||!/^R\$\s*[\d.]+,\d{2}$/.test(raw.trim()))throw Error('Preço FIPE inválido na resposta.');const n=Number(raw.replace(/[^\d,]/g,'').replace(',','.'));if(!Number.isFinite(n)||n<=0)throw Error('Preço FIPE inválido na resposta.');return n;}
function code(raw){const c=String(raw).trim();if(!/^\d{6}-\d$/.test(c))throw Error('Informe o código FIPE no formato 000000-0.');return c;}
function year(raw){if(!/^(?:\d{4}|32000)-[1-6]$/.test(String(raw)))throw Error('Selecione um ano-modelo e combustível.');return String(raw);}
function numeric(raw){if(!/^\d+$/.test(String(raw)))throw Error('Código inválido.');return String(raw);}
function api(fetcher=fetch){
const cache=new Map();
async function get(path){if(cache.has(path))return cache.get(path);let p=(async()=>{let res;try{res=await fetcher(BASE+path,{method:'GET',credentials:'omit',signal:AbortSignal.timeout(15000)});}catch{throw Error('Não foi possível conectar à fonte FIPE. Use o preenchimento manual.');}if(res.status===429)throw Error('Limite de consultas da fonte FIPE atingido. Tente mais tarde.');if(res.status===404)throw Error('Veículo ou referência não encontrado na fonte FIPE.');if(!res.ok)throw Error('Fonte FIPE indisponível (HTTP '+res.status+').');return res.json();})();cache.set(path,p);try{return await p;}catch(e){cache.delete(path);throw e;}}
const list=async path=>{let v=await get(path);if(!Array.isArray(v))throw Error('Resposta FIPE inválida.');return v.filter(x=>typeof x.name==='string'&&typeof x.code==='string');};
async function details(path){const d=await get(path);if(!d||typeof d.model!=='string'||typeof d.brand!=='string')throw Error('Resposta FIPE inválida.');return {...d,codeFipe:code(d.codeFipe),month:monthId(d.referenceMonth),value:price(d.price)};}
return {brands:()=>list('/cars/brands'),models:b=>list('/cars/brands/'+numeric(b)+'/models'),modelYears:(b,m)=>list('/cars/brands/'+numeric(b)+'/models/'+numeric(m)+'/years'),years:c=>list('/cars/'+code(c)+'/years'),modelDetail:(b,m,y)=>details('/cars/brands/'+numeric(b)+'/models/'+numeric(m)+'/years/'+year(y)),detail:(c,y)=>details('/cars/'+code(c)+'/years/'+year(y)),
async history(c,y){c=code(c);y=year(y);const current=await details('/cars/'+c+'/years/'+y);const refs=await get('/references');if(!Array.isArray(refs))throw Error('Referências FIPE inválidas.');const sorted=refs.map(r=>({code:numeric(r.code),month:monthId(r.month)})).filter(r=>r.month<current.month).sort((a,b)=>b.month.localeCompare(a.month));const chosen=[...new Map(sorted.map(r=>[r.month,r])).values()].slice(0,3);const past=[];let warning=null;for(const ref of chosen){try{const d=await details('/cars/'+c+'/years/'+y+'?reference='+ref.code);if(d.month!==ref.month||d.codeFipe!==c||d.modelYear!==current.modelYear)throw Error('Resposta histórica divergente.');past.push({month:d.month,value:d.value,source:'FIPE API'});}catch(e){warning=e.message;break;}}return {vehicle:current,rows:[{month:current.month,value:current.value,source:'FIPE API'},...past],warning};}};
}
function market(values,discount){const n=values.filter(x=>Number.isFinite(x)&&x>0).sort((a,b)=>a-b);if(n.length<3||!Number.isFinite(discount)||discount<0||discount>=100)return null;const mid=Math.floor(n.length/2),median=n.length%2?n[mid]:(n[mid-1]+n[mid])/2;return {median,min:n[0],max:n.at(-1),count:n.length,estimate:median*(1-discount/100)};}
return {api,monthId,price,code,year,market};
});
