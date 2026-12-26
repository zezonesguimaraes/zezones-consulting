const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../login/cautelar/index.html'),'utf8');
const script=source.match(/<script>([\s\S]*?)<\/script>/)[1];
let elements={};const el=id=>elements[id]??=( {id,innerHTML:'',textContent:'',hidden:false,value:'',style:{},querySelectorAll:()=>[],querySelector:()=>({}),addEventListener(){}} );
const context=vm.createContext({document:{getElementById:el,querySelectorAll:()=>[]},location:{search:'?demo=1'},URLSearchParams,window:{addEventListener(){},scrollTo(){},print(){}},crypto:require('node:crypto').webcrypto,structuredClone,Intl,Date,confirm:()=>true,console});
for(const name of ['hatch','sedan','suv','double','single','coupe'])vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../login/cautelar/render-'+name+'.js'),'utf8'),context);
for(const name of ['car','double','single'])vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../login/cautelar/structure-'+name+'.js'),'utf8'),context);
vm.runInContext(script,context);
const result=code=>vm.runInContext(code,context);
assert.equal(result('steps.length'),7);
assert.ok(result('photoLabels.length')>70);
assert.equal(result('structureItems().length'),35);
assert.equal(result('structureItems().every(x=>Array.isArray(structureCoords[x[1]]))'),true);
assert.equal(result('new Set(photoLabels).size===photoLabels.length'),true);
assert.equal(result('basePhotoLabels.every(x=>Object.values(photoGroups).flat().includes(x))'),true);
assert.equal(result('parts.length'),13);
assert.equal(result('fresh().fields.data.match(/^\\d{4}-\\d{2}-\\d{2}$/)!=null'),true);
result("current={id:uuid(),status:'rascunho',payload:fresh()};current.payload.fields.marca='Teste';current.payload.fields.modelo='SUV fictício';current.payload.fields.cliente='<script>';current.payload.painting.hood={status:'Repintura',microns:'285',note:'Exemplo'};current.payload.checks['identificação veicular|Gravação do chassi']={status:'Conforme',note:'Conferido'}");
assert.equal(result("getPaint('hood').status"),'Repintura');
assert.equal(result("getCheck('histórico','Leilão').status"),'Não consultado');
assert.equal(result("mapSvg().includes('data-status=\"Repintura\"')"),true);
assert.equal(result("esc('<script>')"),'&lt;script&gt;');
assert.equal(result("technicalSummary()[0][1].ok"),1);
assert.equal(result("technicalSummary()[0][1].pending"),19);
assert.equal(result("technicalSummary()[1][1].pending"),35);
assert.equal(result("technicalSummary()[2][1].flag"),1);
const summaryMarkup=result('summaryTable()');
assert.ok(summaryMarkup.includes('class="technical-summary-table"')&&summaryMarkup.includes('class="summary-category-col"'));
assert.ok(summaryMarkup.includes('<th scope="row">Identificação e segurança</th>'));
assert.ok(summaryMarkup.includes('>Pend.</th>')&&summaryMarkup.includes('Pendente / inacessível'));
assert.ok(summaryMarkup.includes('<td>1</td><td>0</td><td>19</td><td>0</td>'));
assert.ok(!summaryMarkup.includes('<th>Pendente / inacessível</th>'));

result("current.payload.plateValidation={front:'Validação indisponível',rear:'Dados correspondentes à fonte',source:'Consulta fictícia',date:'2026-12-14',note:'Teste'}");
assert.equal(result("cautionFlags().length"),2);
assert.ok(result("structureSvg().includes('data-index=\"34\"')"));
assert.ok(result("plateReport().includes('Validação indisponível')"));
assert.ok(result("plateForm().includes('plateSource')"));
result('reportPreset(false);renderReport()');
assert.ok(elements.report.innerHTML.includes('Resumo técnico'));
assert.ok(elements.report.innerHTML.includes('Mapa estrutural'));
assert.ok(elements.report.innerHTML.includes('Validação indisponível'));
assert.ok(elements.report.innerHTML.includes('Proteção'));
assert.ok(elements.report.innerHTML.includes('Conferência eletrônica das placas'));
assert.equal(elements.report.innerHTML.includes('PRÉVIA · NÃO EMITIDO'),true);
assert.equal(elements.report.innerHTML.includes('285'),true);
assert.equal(elements.report.innerHTML.includes('&lt;script&gt;'),true);
assert.equal(elements.report.innerHTML.includes('SUV fictício'),true);

// Customer export must suppress unrecorded rows and personal data without modifying the record.
result("const originalCustomerRecord=structuredClone(current);current.payload.fields.cliente='CLIENTE TESTE SIGILOSO';current.payload.fields.renavam='12345678901';current.payload.notes='CLIENTE TESTE SIGILOSO / CPF 123.456.789-00 / RENAVAM 12345678901';current.payload.checks['estrutura dianteira|Painel frontal']={status:'Sem acesso',note:'Limitação registrada'};current.payload.checks['vidros|Para-brisa']={status:'Não avaliado',note:'Observação preenchida'};current.payload.painting.roof={status:'Não avaliado',microns:'0',note:'Medição registrada'};current.payload.photos['Frente 45° direita']='data:image/jpeg;base64,AAAA';current.payload.photos['Frontal']='data:image/jpeg;base64,BBBB';const privateSnapshot=JSON.stringify(current);reportPreset(true);reportOptions.excludedPhotos.add('Frente 45° direita');renderReport()");
let customerHtml=elements.report.innerHTML;
assert.ok(!customerHtml.includes('CLIENTE TESTE SIGILOSO')&&!customerHtml.includes('12345678901')&&!customerHtml.includes('123.456.789-00'));
assert.ok(!customerHtml.includes('<td>Renavam</td>')&&!customerHtml.includes('Cliente / solicitante'));
assert.ok(!customerHtml.includes('Roubo / furto')&&!customerHtml.includes('Lateral traseira direita'));
assert.ok(!customerHtml.includes('data-index="34"')&&!customerHtml.includes('data-part="quarterR"'));
assert.ok(customerHtml.includes('Painel frontal')&&customerHtml.includes('Sem acesso')&&customerHtml.includes('Limitação registrada'));
assert.ok(customerHtml.includes('Para-brisa')&&customerHtml.includes('Observação preenchida'));
assert.ok(customerHtml.includes('Medição registrada')&&customerHtml.includes('<td>0</td>'));
assert.ok(customerHtml.includes('itens não preenchidos foram omitidos')&&customerHtml.includes('Pendente / inacessível'));
assert.ok(!customerHtml.includes('data:image/jpeg;base64,AAAA')&&customerHtml.includes('data:image/jpeg;base64,BBBB'));
assert.equal(result('JSON.stringify(current)===privateSnapshot'),true);
result('reportPreset(false);renderReport()');
assert.ok(elements.report.innerHTML.includes('CLIENTE TESTE SIGILOSO')&&elements.report.innerHTML.includes('12345678901')&&elements.report.innerHTML.includes('Roubo / furto'));
assert.equal(result('JSON.stringify(current)===privateSnapshot'),true);
result('current=originalCustomerRecord;reportOptions=customerReportDefaults();reportPreset(false)');
// Individual photo notes: old records, input markup, report and privacy.
result("delete current.payload.photoNotes;current.payload.photos.Frontal='data:image/jpeg;base64,CCCC';current.payload.photos.Traseira='data:image/jpeg;base64,DDDD';current.payload.fields.cliente='CLIENTE SIGILOSO';setPhotoNote('Frontal','Risco superficial <teste> CPF 123.456.789-00 CLIENTE SIGILOSO');setPhotoNote('Traseira','Observação exclusiva traseira');setPhotoNote('Capô','Não anexada');photoFilter='Todas';renderPhotos()");
assert.ok(elements.photos.innerHTML.includes('Observação da foto (opcional)')&&elements.photos.innerHTML.includes('Risco superficial &lt;teste&gt;'));
assert.equal(result("getPhotoNote(current.payload,'Capô')"),'');
result("reportPreset(true);renderReport()");
assert.ok(elements.report.innerHTML.includes('Risco superficial &lt;teste&gt;')&&elements.report.innerHTML.includes('Observação exclusiva traseira'));
assert.ok(!elements.report.innerHTML.includes('123.456.789-00')&&!elements.report.innerHTML.includes('CLIENTE SIGILOSO'));
result("reportOptions.excludedPhotos.add('Frontal');renderReport()");
assert.ok(!elements.report.innerHTML.includes('Risco superficial')&&!elements.report.innerHTML.includes('base64,CCCC'));
assert.ok(elements.report.innerHTML.includes('Observação exclusiva traseira'));
result("reportPreset(false);reportOptions.excludedPhotos.clear();renderReport()");
assert.ok(elements.report.innerHTML.includes('123.456.789-00')&&elements.report.innerHTML.includes('CLIENTE SIGILOSO'));
result("setPhotoNote('Frontal','   ');removePhoto('Traseira');renderReport()");
assert.equal(result("getPhotoNote(current.payload,'Frontal')"),'');
assert.equal(result("getPhotoNote(current.payload,'Traseira')"),'');
assert.ok(!elements.report.innerHTML.includes('photo-caption-text'));
result("setPhotoNote('Frontal','Observação persistida no rascunho')");
// Structural render variants keep the original checklist keys and number mapping.
for(const [type,key,count] of [['Sedã','car',35],['Hatch','car',35],['SUV','car',35],['Coupé','car',33],['Picape cabine dupla (4 portas)','double',35],['Picape cabine simples (2 portas)','single',31]]){
  result('current.payload.fields.body_type='+JSON.stringify(type));
  const diagram=result('structureSvg()');
  assert.ok(diagram.includes('data-structure="'+key+'"')&&diagram.includes('data:image/webp;base64,'));
  assert.equal((diagram.match(/data-index="/g)||[]).length,count);
  assert.ok(diagram.includes('data-index="0"')&&diagram.includes('data-index="34"'));
  if(count<35)assert.ok(!diagram.includes('data-index="22"')&&!diagram.includes('data-index="23"'));
  assert.equal(result('structureItems().length'),35);
  result('step=2;renderStep()');
  assert.ok(elements.stepContent.innerHTML.includes('structureBodyType'));
  assert.ok(elements.structureMap.innerHTML.includes('data-structure="'+key+'"'));
  result('reportPreset(false);renderReport()');
  assert.ok(elements.report.innerHTML.includes('data-structure="'+key+'"'));
  if(key!=='car')assert.ok(elements.report.innerHTML.includes('Assoalho da caçamba'));
}
result("current.payload.fields.body_type='Sedã';reportPreset(false)");
// Evidence grids are grouped into intact rows and preserve all included photos and notes.
result("const alignRecord=structuredClone(current);current.payload.photos={};current.payload.photoNotes={};for(const [n,l] of photoGroups['Visão geral'].slice(0,7).entries()){current.payload.photos[l]='data:image/jpeg;base64,'+'A'.repeat(n+1);current.payload.photoNotes[l]='Nota '+n};reportOptions=customerReportDefaults();");
const gridThree=result("reportPhotos(current.payload)");
assert.ok(gridThree.includes('photo-evidence-grid cols-3')&&gridThree.includes('photo-frame'));
assert.equal((gridThree.match(/class="photo-row"/g)||[]).length,3);
assert.equal((gridThree.match(/<figure>/g)||[]).length,7);
assert.ok(gridThree.includes('Nota 6')&&gridThree.includes('Visão geral'));
result("reportOptions.photoColumns=2;reportOptions.excludedPhotos.add('Frontal');reportPreset(false);");
assert.equal(result('reportOptions.photoColumns'),2);
assert.ok(elements.reportPhotoColumns.value==='2');
const gridTwo=result("reportPhotos(current.payload)");
assert.ok(gridTwo.includes('photo-evidence-grid cols-2'));
assert.equal((gridTwo.match(/class="photo-row"/g)||[]).length,3);
assert.equal((gridTwo.match(/<figure>/g)||[]).length,6);
assert.ok(!gridTwo.includes('>Frontal</strong>')&&!gridTwo.includes('Nota 0'));
assert.equal(result("Object.keys(current.payload.photos).length"),7);
result("current.payload.photos={'Frontal':'data:image/jpeg;base64,ABCD'};reportOptions=customerReportDefaults();renderReport()");
assert.ok(elements.report.innerHTML.includes('cover-pics single-cover'));
result("current=alignRecord;reportOptions=customerReportDefaults();reportPreset(false)");
// Each real report photo sheet has its own header/footer and fits no more than nine (or four large) photos.
result("const paginatedOriginal=structuredClone(current);current.payload.photos={};current.payload.photoNotes={};for(const [n,l] of photoGroups['Estrutura'].slice(0,19).entries()){current.payload.photos[l]='data:image/jpeg;base64,'+'A'.repeat(n+1)};reportOptions=customerReportDefaults();");
assert.deepEqual(Array.from(result("photoSheetChunks(current.payload,photoGroups['Estrutura'].slice(0,19)).map(s=>s.length)")),[9,9,1]);
result('renderReport()');
const paginated=elements.report.innerHTML;
assert.equal((paginated.match(/class="report-page report-photo-sheet"/g)||[]).length,3);
assert.ok(paginated.includes('Registro fotográfico · Estrutura — 1/3')&&paginated.includes('Registro fotográfico · Estrutura — 3/3'));
const pageCount=(paginated.match(/class="report-page /g)||[]).length;
assert.equal((paginated.match(/class="report-page-header"/g)||[]).length,pageCount);
assert.equal((paginated.match(/class="report-page-footer"/g)||[]).length,pageCount);
assert.ok(paginated.includes('Página '+pageCount+' de '+pageCount));
result("reportOptions.photoColumns=2");
assert.deepEqual(Array.from(result("photoSheetChunks(current.payload,photoGroups['Estrutura'].slice(0,9)).map(s=>s.length)")),[4,4,1]);
result("reportOptions.photoColumns=3;current.payload.photoNotes[photoGroups['Estrutura'][0]]='Observação extensa. '.repeat(25);current.payload.photoNotes[photoGroups['Estrutura'][3]]='Observação extensa. '.repeat(25);current.payload.photoNotes[photoGroups['Estrutura'][6]]='Observação extensa. '.repeat(25)");
assert.ok(result("photoSheetChunks(current.payload,photoGroups['Estrutura'].slice(0,9)).length")>1);
assert.equal(result("noteChunks('Texto técnico '.repeat(500)).join('')==='Texto técnico '.repeat(500)"),true);
result("current=paginatedOriginal;reportOptions=customerReportDefaults();reportPreset(false)");
// Modern guided inspection: distinct measured readings, optional visual checks, evidence filters, and consolidated findings.
result("const marketOriginal=structuredClone(current);current.payload.fields.body_type='Sedã';current.payload.painting.hood={status:'Repintura',microns:'100',microns2:'140',microns3:'120',note:'Registro fictício'};");
assert.deepEqual(Array.from(result("paintReadings('hood')")),[100,140,120]);
assert.equal(result("paintReadingSummary('hood')"),'100 / 140 / 120 | Média 120 | Mín. 100 | Máx. 140');
result("current.payload.painting.roof={microns2:'0'}");
assert.equal(result("paintRecorded('roof')"),true);
assert.equal(result("paintReadingSummary('roof')"),'0');
result("current.payload.checks['verificações visuais complementares|Estado visual dos pneus e rodas']={status:'Apontamento',note:'Exemplo visual'};");
assert.ok(result("technicalSummary().some(([name,c])=>name==='Verificações complementares'&&c.flag===1)"));
assert.ok(result("reviewFindings().some(x=>x.item==='Estado visual dos pneus e rodas'&&x.status==='Apontamento')"));
assert.ok(result("reviewFindings().some(x=>x.step===3&&x.part==='hood')"));
assert.equal(result("checkPhotoLabel('verificações visuais complementares','Estado visual dos pneus e rodas')"),'Complementar — Estado visual dos pneus e rodas');
result("current.payload.photos={'Frontal':'data:image/jpeg;base64,AAAA'};photoFilter='Visão geral';photoMode='Registradas';");
assert.deepEqual(Array.from(result('visiblePhotoLabels()')),['Frontal']);
assert.equal(result('nextPhotoLabel()'),'Traseira');
result("photoMode='Pendentes';");
assert.ok(!result('visiblePhotoLabels()').includes('Frontal'));
result("step=3;renderStep()");
assert.ok(elements.partForm.innerHTML.includes('microns2')&&elements.partForm.innerHTML.includes('microns3')&&elements.partForm.innerHTML.includes('paintEvidence'));
result("step=6;renderStep()");
assert.ok(elements.stepContent.innerHTML.includes('Revisar apontamentos e limitações'));
result('reportPreset(true);renderReport()');
assert.ok(elements.report.innerHTML.includes('Apontamentos e limitações registrados')&&elements.report.innerHTML.includes('Média 120'));
assert.ok(elements.report.innerHTML.includes('Estado visual dos pneus e rodas'));
assert.ok(!elements.report.innerHTML.includes('Indícios visuais de incêndio'));
result("current=marketOriginal;photoFilter='Visão geral';photoMode='Todas';reportOptions=customerReportDefaults();reportPreset(false)");
assert.equal(result('BODY_TYPES.length'),6);
for (const type of result('BODY_TYPES')) {
  result('current.payload.fields.body_type='+JSON.stringify(type));
  const applicable=result('paintParts().map(x=>x[0])');
  const html=result("vehicleMesh('left',false)+vehicleMesh('right',false)");
  assert.ok(!/NaN|undefined/.test(html.replace(/href="data:[^"]+"/g,'')));
  assert.ok(html.includes('data:image/webp;base64,')&&html.includes('clipPath')&&html.includes('feColorMatrix'));
  for (const id of applicable) assert.ok(html.includes('data-part="'+id+'"'),type+': '+id);
  if (type.includes('2 portas')||type==='Coupé') assert.ok(!html.includes('data-part="doorRL"')&&!html.includes('data-part="doorRR"'));
  if(type.startsWith('Picape')) assert.ok(applicable.includes('bed'));
}
result("current.payload.fields.body_type='Picape cabine simples (2 portas)'");
result('renderReport()');
assert.ok(elements.report.innerHTML.includes('Tampa da caçamba'));
assert.ok(elements.report.innerHTML.includes('Frente e lateral esquerda'));
assert.ok(elements.report.innerHTML.includes('Traseira e lateral direita'));
result("current.payload.fields.body_type='Sedã'");
// A vehicle folder is scoped by the immutable stock ID, not a plate or name.
const folderEls={};
const folderEl=id=>folderEls[id]??=({id,innerHTML:'',textContent:'',hidden:false,value:'',style:{},querySelectorAll:()=>[],querySelector:()=>({}),addEventListener(){}});
const folderCtx=vm.createContext({document:{getElementById:folderEl,querySelectorAll:()=>[]},location:{search:'?demo=1&pasta=1'},URLSearchParams,window:{addEventListener(){},scrollTo(){},print(){}},crypto:require('node:crypto').webcrypto,structuredClone,Intl,Date,confirm:()=>true,console});
for(const name of ['hatch','sedan','suv','double','single','coupe'])vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../login/cautelar/render-'+name+'.js'),'utf8'),folderCtx);
for(const name of ['car','double','single'])vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../login/cautelar/structure-'+name+'.js'),'utf8'),folderCtx);
vm.runInContext(script,folderCtx);
const folderResult=code=>vm.runInContext(code,folderCtx);
assert.equal(folderResult('scopedRecords().length'),1);
assert.equal(folderEls.total.textContent,1);
assert.ok(folderEls.list.innerHTML.includes('Toyota Hilux')&&!folderEls.list.innerHTML.includes('Outro exemplo'));
folderResult("openRecord(records.find(r=>linkedVehicleId(r)==='demo-other'))");
assert.equal(folderResult('current'),null);
folderResult('startNewRecord()');
assert.equal(folderResult('current.payload.vehicle_id'),'demo-vehicle');
assert.equal(folderResult('current.payload.fields.marca'),'Toyota');
assert.equal(folderResult("(()=>{const p=fresh();p.fields.marca='Marca registrada';importStockVehicle(p,vehicles[0],true);return p.fields.marca})()"),'Marca registrada');
assert.ok(folderEls.stepContent.innerHTML.includes('Laudo vinculado à pasta privada')&&!folderEls.stepContent.innerHTML.includes('id="importVehicle"'));
folderResult("current.payload.fields.placa='ALTERADA';renderReport()");
assert.ok(!folderEls.report.innerHTML.includes('demo-vehicle'));
const dashboardSource=fs.readFileSync(require('node:path').join(__dirname,'../login/index.html'),'utf8');
assert.ok(dashboardSource.includes('detailPrivateReports')&&dashboardSource.includes('privateReportBtn')&&dashboardSource.includes("String(v.user_id)===String(user.id)"));
const publicMarkup=dashboardSource.split('<div id="publicPage"')[1].split('<script>')[0];
assert.ok(!publicMarkup.includes('detailPrivateReports')&&!publicMarkup.includes('privateReportBtn'));
(async()=>{assert.equal(await folderResult("saveRecord('prévia')"),true);assert.equal(folderResult('scopedRecords().length'),2);folderResult("current.payload.vehicle_id='demo-other'");assert.equal(await folderResult("saveRecord()"),false);assert.equal(folderResult('scopedRecords().length'),2);
assert.equal(await result("saveRecord('prévia')"),true);assert.equal(result('records.length'),1);assert.equal(result("getPhotoNote(records[0].payload,'Frontal')"),'Observação persistida no rascunho');assert.equal(result('records[0].status'),'prévia');result('change()');assert.equal(result('dirty'),true);assert.equal(result("current.status"),'rascunho');assert.equal(result("records[0].status"),'prévia');console.log('PASS: script initialization, checklist defaults, interactive 3D body maps, HTML escaping, report rendering, demo save, draft isolation');})().catch(e=>{console.error(e);process.exitCode=1});









// Compact report: preserve registered statuses/readings while suppressing empty optional columns.
result('reportOptions=customerReportDefaults()');
assert.ok(!result("reportTable(['Item','Condição','Observação'],[['Chassi','Conforme','—'],['Vidro','Conforme','']])").includes('Observação'));
assert.ok(result("reportTable(['Item','Condição','Observação'],[['Chassi','Conforme','—'],['Vidro','Apontamento','Risco']])").includes('Risco'));
assert.ok(result("reportTable(['Peça','Espessura (µm)'],[['Capô','0']])").includes('<td>0</td>'));
assert.ok(!result("reportTable(['Peça','Condição','Proteção'],[['Capô','Original','Não informado']])").includes('Proteção'));
// Exercise the section packing with a synthetic layout measurement.
const packSource=script.slice(script.indexOf('function packReportPages('),script.indexOf('function renderReport('));
let mounted=false,removed=false;
const sheetProbe={setAttribute(){},remove(){removed=true},set innerHTML(s){this.html=s},get firstElementChild(){return {getBoundingClientRect:()=>({height:(this.html.match(/class="report-page-section"/g)||[]).length*310})}}};
const packCtx=vm.createContext({document:{createElement:()=>sheetProbe,body:{appendChild(){mounted=true}}},esc:String,reportPageMarkup:p=>p.body});
vm.runInContext(packSource,packCtx);
const packed=vm.runInContext("packReportPages([{title:'A',body:'alpha'},{title:'B',body:'beta'},{title:'C',body:'gamma'},{title:'D',body:'delta'},{title:'Fotos',body:'image',kind:'report-photo-sheet'}],{},'id')",packCtx);
assert.equal(packed.length,3);
assert.ok(packed[0].body.includes('alpha')&&packed[0].body.includes('beta'));
assert.ok(packed[1].body.includes('gamma')&&packed[1].body.includes('delta'));
assert.ok(packed[2].body.includes('image'));
assert.ok(mounted&&removed);
assert.ok(source.includes('min-height:0!important;height:auto!important')&&source.includes('break-before:page;page-break-before:always'));
console.log('PASS: compact report sections, optional columns and print pagination safeguards');
