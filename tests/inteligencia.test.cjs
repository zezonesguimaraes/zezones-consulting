const {calculate,history,trend}=require('../login/inteligencia/calculo.js');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const h=history([{month:'2026-12',value:81000},{month:'2026-10',value:100000}]);close(trend(h),-.1);
assert.equal(trend([h[0]]),null);assert.throws(()=>history([h[0],h[0]]));assert.throws(()=>history([{month:'2026-13',value:100}]));
const base={sale:100000,offer:80000,fixed:2000,monthly:500,capital:.01,fees:.05,margin:.10,discount:.02,rate:0};
const a=calculate(base);assert.deepEqual(a.map(x=>x.days),[30,60,90]);
close(a[0].max,82500/1.01);close(a[0].stockCost,1300);close(a[0].profit,11700);close(a[0].ask,100000/.98);
close(a[2].max,81500/1.03);assert.equal(a[2].withinTarget,false);
for(const s of calculate({...base,offer:null})){assert.equal(s.profit,null);assert.equal(s.stockCost,null);}
assert.ok(calculate({...base,rate:null}).every(s=>s.unknown));
close(calculate({...base,rate:-.02})[1].exit,96040);
assert.equal(calculate({...base,fixed:100000})[0].viable,false);
assert.throws(()=>calculate({...base,fees:.95}));assert.throws(()=>calculate({...base,rate:-1}));assert.throws(()=>calculate({...base,discount:1}));
const html=fs.readFileSync(path.join(__dirname,'../login/index.html'),'utf8');
assert.match(html,/id="sideInteligencia"/);assert.match(html,/id="detailInteligenciaBtn"/);assert.match(html,/String\(v.user_id\)===String\(user.id\)/);
assert.match(html,/window.openInteligencia\(v\)/);
const ui=fs.readFileSync(path.join(__dirname,'../login/inteligencia/interface.js'),'utf8');
assert.match(ui,/auth.getUser\(\)/);assert.match(ui,/String\(vehicle.user_id\)!==String\(user.id\)/);
assert.doesNotMatch(ui,/localStorage|sessionStorage|\.from\(|fetch\(/);
// Each dialog control used by the ID helper must exist in its template.
for(const match of ui.matchAll(/\$\('([a-z-]+)'\)/g))assert.ok(ui.includes('id="zc-'+match[1]+'"'), 'Missing dialog control: '+match[1]);
console.log('PASS: FIPE history compound trend, three projections, purchase ceilings, costs, margin, invalid input and private entry');
