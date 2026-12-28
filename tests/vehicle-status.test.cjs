const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('login/index.html');
for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(!/\bsrc\s*=|\btype\s*=\s*["']module/.test(match[1]))new vm.Script(match[2]);
}
const code=html.slice(html.indexOf(' const pendingVehicleSales='),html.indexOf(' async function loadVehicles(){'));
const detail={dataset:{reportVehicle:'v1'},style:{display:'block'}};
const button={disabled:false,addEventListener(){}};const saleButton={dataset:{id:'v1'},disabled:false};
let state='ativo',owner='me',signedIn=true,approved=true,fail=false,updates=[],alerts=[],refresh=0,details=0;
const context=vm.createContext({
  $:id=>id==='vehicleDetailPanel'?detail:button,
  document:{querySelectorAll:()=>[saleButton]},confirm:()=>approved,alert:x=>alerts.push(x),
  loadVehicles:async()=>{refresh++},openVehicleDetail:async()=>{details++},
  window:{zClient:{
    auth:{getUser:async()=>({data:{user:signedIn?{id:'me'}:null}})},
    from:table=>{assert.equal(table,'veiculos');return {update:payload=>{
      const filters={};updates.push({payload,filters});
      const chain={eq:(k,v)=>{filters[k]=v;return chain},select:fields=>{assert.equal(fields,'id,status');return chain},single:async()=>{
        if(fail||filters.id!=='v1'||filters.user_id!==owner||filters.status!==state)return {error:{message:'not updated'}};
        state=payload.status;return {data:{id:'v1',status:state}};
      }};return chain;
    }}}
  }}
});
vm.runInContext(code+'\nthis.api={setVehicleSaleStatus,saleActionButton,vehicleStatusBadge};',context);
const api=context.api;
(async()=>{
  assert.match(api.saleActionButton({id:'v1',user_id:'me',status:'ativo'},'me'),/Marcar vendido/);
  assert.equal(api.saleActionButton({id:'v1',user_id:'other',status:'ativo'},'me'),'');
  assert.equal(api.saleActionButton({id:'v1',user_id:'me',status:'indisponivel'},'me'),'');
  approved=false;await api.setVehicleSaleStatus('v1','vendido');assert.equal(updates.length,0);
  approved=true;await api.setVehicleSaleStatus('v1','invalid');assert.equal(updates.length,0);
  await api.setVehicleSaleStatus('v1','vendido');
  assert.equal(state,'vendido');assert.equal(JSON.stringify(updates[0]),JSON.stringify({payload:{status:'vendido'},filters:{id:'v1',user_id:'me',status:'ativo'}}));
  assert.match(api.vehicleStatusBadge({status:state}),/VENDIDO/);
  assert.match(api.saleActionButton({id:'v1',user_id:'me',status:state},'me'),/Reativar anúncio/);
  assert.equal(refresh,1);assert.equal(details,1);assert.equal(button.disabled,false);assert.equal(saleButton.disabled,false);
  await api.setVehicleSaleStatus('v1','ativo');assert.equal(state,'ativo');
  fail=true;await api.setVehicleSaleStatus('v1','vendido');assert.equal(state,'ativo');assert.equal(alerts.length,1);
  fail=false;owner='other';await api.setVehicleSaleStatus('v1','vendido');assert.equal(state,'ativo');assert.equal(alerts.length,2);
  signedIn=false;const n=updates.length;await api.setVehicleSaleStatus('v1','vendido');assert.equal(updates.length,n);
  assert.match(html,/const \{user_id,status,\.\.\.updateRow\}=row/);
  assert.match(html,/await loadCatalog\(rows,user.id\)/);
  assert.match(html,/const list=rows\|\|\[\]/);
  assert.match(html,/v.status==='ativo'\?'<button type="button" class="mini-btn publicBtn"/);
  assert.match(html,/\.eq\('id',publicId\)\.eq\('status','ativo'\)/);
  assert.match(read('index.html'),/&status=eq\.ativo/);
  assert.match(read('veiculo/index.html'),/&status=eq\.ativo/);
  assert.match(html,/privateButton.onclick=\(\)=>window.openCautelar\(String\(v.id\)\)/);
  console.log('PASS: owner-only reversible sale status, status survives edits, private records retained, public active-only queries, cancel and failure handling');
})().catch(e=>{console.error(e);process.exitCode=1});
