const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../login/cautelar/index.html'),'utf8');
const code=html.slice(html.indexOf('const normalizeQueryText'),html.indexOf('let queryCandidate'));
const c=vm.createContext({});vm.runInContext(code,c);
const base='DADOS DA CONSULTA TIPO DE CONSULTA VIP CAR PLACA: ABC1D23 DATA | HORA: 16/12/2026 11:00 QUADRO DE AVISOS ';
function parse(raw){c.raw=raw;return vm.runInContext('parseSysdesp(raw)',c)}
const negative=parse(base+'NAO EXISTE RESTRICAO RENAINF LEILAO: NADA CONSTA LEILAO BASE I: NADA CONSTA CPF: 000.000.000-00');
assert.equal(negative.rows.length,1);assert.equal(negative.rows[0].status,'Sem registro na fonte consultada');assert.equal(negative.plate,'ABC1D23');assert.ok(!JSON.stringify(negative).includes('000.000'));
const partial=parse(base+'CONSULTA INTERROMPIDA EXISTE RESTRICAO RENAINF LEILAO: NADA CONSTA LEILAO BASE I: NADA CONSTA');
assert.equal(partial.interrupted,true);assert.equal(partial.rows.find(r=>r.item==='Leilão').status,'Inconclusivo');assert.equal(partial.rows.find(r=>r.item==='Restrições administrativas').status,'Registro localizado');
assert.throws(()=>parse('UNRELATED DOCUMENT'),/Formato não reconhecido/);
assert.ok(html.includes('queryIdentity(q,current.payload)'));assert.ok(html.includes('if(demo||!dbReady)'));
console.log('PASS: SysDesp fixture, interruption, explicit negatives, private summary, unrecognized PDF and test gate');
