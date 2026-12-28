const assert=require('node:assert/strict');
const fs=require('node:fs');
const {crop,paint,artDetails,overlay}=require('../login/story-collage.js');
const html=fs.readFileSync(require('node:path').join(__dirname,'../login/index.html'),'utf8');
const wide=crop(1920,600,1080,640);
assert.equal(wide.sh,600);assert.ok(wide.sx>0);assert.equal(wide.sw/wide.sh,1080/640);
const tall=crop(1000,2000,1080,640,50,100);
assert.ok(Math.abs(tall.sy+tall.sh-2000)<0.001);assert.ok(Math.abs(tall.sx)<.001);
assert.equal(crop(1920,600,1080,640,0,50).sx,0);
assert.throws(()=>crop(0,600,1080,640));
const calls=[];const canvas={getContext:()=>({drawImage:(...args)=>calls.push(args)})};
const fakeImages=[{naturalWidth:1920,naturalHeight:1080},{naturalWidth:900,naturalHeight:1600},{naturalWidth:1440,naturalHeight:900}];
const slots=fakeImages.map(image=>({image,x:50,y:50}));
paint(canvas,slots);
assert.equal(canvas.width,1080);assert.equal(canvas.height,1920);assert.equal(calls.length,3);
for(let i=0;i<3;i++){const [image,sx,sy,sw,sh,dx,dy,dw,dh]=calls[i];assert.equal(image,fakeImages[i]);assert.deepEqual([dx,dy,dw,dh],[0,i*640,1080,640]);assert.ok(sx>=0&&sy>=0&&sx+sw<=image.naturalWidth+.001&&sy+sh<=image.naturalHeight+.001);assert.ok(Math.abs(sw/sh-1080/640)<.001);}
assert.throws(()=>paint(canvas,slots.slice(0,2)),/três/);
assert.throws(()=>paint(canvas,[slots[0],slots[1],{}]),/três/);
assert.match(html,/value="square"/);assert.match(html,/value="story"/);assert.match(html,/value="story-collage"/);
assert.match(html,/src="\.\/story-collage.js\?v=4"/);
assert.match(html,/if\(epoch!==artRenderEpoch\)return/);
const js=fs.readFileSync(require('node:path').join(__dirname,'../login/story-collage.js'),'utf8');
assert.doesNotMatch(js,/\.upload\(|instagram-publicar|\.insert\(|\.update\(/);
assert.match(js,/canvas\.toDataURL\('image\/png'\)/);
console.log('PASS: 1080x1920, three contiguous 640px bands, exact cover crop, optional alignment, missing-photo validation, local-only export and legacy formats');

const data=artDetails({marca:'Toyota',modelo:'Corolla',versao:'Altis Hybrid',ano_fabricacao:2023,ano_modelo:2024,quilometragem:35600,preco:149900,whatsapp:'5534998779808'});
assert.equal(data.year,'2023/2024');assert.equal(data.km,'35.600 km');assert.match(data.price,/149.900,00/);assert.equal(data.contact,'(34) 99877-9808');
const texts=[],rects=[],fonts=[];
const ctx={createLinearGradient:()=>({addColorStop(){}}),fillRect:(...a)=>rects.push(a),measureText:t=>({width:t.length*35}),fillText:(...a)=>{texts.push(a);fonts.push(ctx.font);}};
overlay(ctx,data);
assert.deepEqual(texts.slice(0,3).map(t=>t[0]),['TOYOTA','COROLLA','ALTIS HYBRID']);
assert.match(fonts[0],/36px/);assert.match(fonts[1],/60px/);assert.match(fonts[4],/49px/);
assert.ok(texts.some(t=>t[0].includes('149.900,00')));assert.ok(texts.every(t=>t[1]===72&&t[2]>=1280&&t[2]<1850));
assert.ok(rects[0][1]>=1280);
assert.ok(texts[0][2]>=1510);assert.ok(texts.at(-1)[2]>=1800);
texts.length=0;overlay(ctx,{...data,showPrice:false,showVersion:false,showKm:false,showYear:false});
assert.ok(!texts.some(t=>/149.900|ALTIS|35.600|2023/.test(t[0])));
texts.length=0;overlay(ctx,{...data,enabled:false});assert.equal(texts.length,0);
assert.match(html,/id="storyGallery"/);assert.match(html,/id="storyPosition"/);assert.match(html,/id="storyShowInfo"/);
assert.match(js,/btn.addEventListener\('click',\(\)=>\{/);
assert.match(js,/paint\(canvas,slots,currentInfo\(\)\)/);
console.log('PASS: selected-vehicle field formatting, typography and gradient, hidden price and other toggles, gallery and preview binding');

// Exercise the browser module with a minimal DOM and mocked read-only Supabase client.
(async()=>{
  const vm=require('node:vm');
  class El{
    constructor(tag='div'){this.tag=tag;this.children=[];this.events={};this.value='';this.checked=true;this.hidden=false;this.style={};this.classList={toggle(){}};}
    set innerHTML(v){this.children=[];if(v.startsWith('<button'))for(const _ of v.matchAll(/<button/g))this.children.push(new El('button'));}
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    querySelectorAll(tag){return this.children.filter(x=>x.tag===tag);}
    querySelector(tag){return this.querySelectorAll(tag)[0];}
    setAttribute(k,v){this[k]=v;}
    addEventListener(k,f){this.events[k]=f;}
    click(){if(this.events.click)this.events.click();if(this.onclick)this.onclick();}
    scrollIntoView(){}
  }
  const els={};const get=id=>els[id]??(els[id]=new El());
  get('artFormat').value='story-collage';get('artVehicleSelect').value='car1';
  const rendered=[],canvas=get('storyCanvas');
  canvas.getContext=()=>({drawImage:(...p)=>rendered.push(p),createLinearGradient:()=>({addColorStop(){}}),fillRect(){},measureText:t=>({width:t.length*15}),fillText(){}});
  canvas.toDataURL=()=> 'data:image/png;base64,MOCK';
  const pics=[{url:'https://test.invalid/front.jpg'},{url:'https://test.invalid/interior.jpg'},{url:'https://test.invalid/rear.jpg'}];
  const reads=[];
  const win={zClient:{from(table){reads.push(table);const chain={select:()=>chain,eq:()=>chain,order:async()=>({data:pics}),single:async()=>({data:{marca:'Toyota',modelo:'Corolla',preco:149900}})};return chain;}}};
  class MockImage{set src(v){this.url=v;this.naturalWidth=1400;this.naturalHeight=900;queueMicrotask(()=>this.onload());}}
  vm.runInNewContext(js,{window:win,document:{getElementById:get,createElement:tag=>new El(tag)},Image:MockImage,navigator:{},URL,clearTimeout,setTimeout});
  await new Promise(r=>setTimeout(r,10));
  assert.deepEqual(reads.sort(),['veiculo_fotos','veiculos']);
  assert.equal(get('storyGallery').children.length,3);
  assert.equal(get('storyModel').value,'Corolla');
  assert.match(get('storyPrice').value,/149.900,00/);
  get('storyGallery').children.forEach(btn=>btn.click());
  await new Promise(r=>setTimeout(r,160));
  assert.equal(get('storyResult').hidden,false);
  assert.equal(get('storySave').disabled,false);
  assert.deepEqual(rendered.slice(-3).map(x=>x[0].url),pics.map(x=>x.url));
  get('storyShowPrice').checked=false;get('storyShowPrice').events.change();
  assert.equal(get('storySave').disabled,true);
  await new Promise(r=>setTimeout(r,160));assert.equal(get('storySave').disabled,false);
  get('storyRemove1').click();assert.equal(get('storyResult').hidden,true);assert.equal(get('storySave').disabled,true);
  console.log('PASS: mocked gallery reads, thumbnail selection order, autofill, automatic preview update, stale export blocked, photo removal');
})().catch(err=>{console.error(err);process.exitCode=1});
