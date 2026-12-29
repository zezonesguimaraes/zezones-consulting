/* Local-only Story editor: three equal full-width photos; no uploads or publishing. */
(function(root){
  'use strict';
  function crop(iw,ih,w,h,x=50,y=50){
    if(!(iw>0&&ih>0&&w>0&&h>0))throw Error('Dimensões inválidas.');
    const scale=Math.max(w/iw,h/ih),sw=Math.min(iw,w/scale),sh=Math.min(ih,h/scale);
    const norm=v=>Math.min(100,Math.max(0,Number(v)||0))/100;
    return {sx:Math.max(0,(iw-sw)*norm(x)),sy:Math.max(0,(ih-sh)*norm(y)),sw,sh};
  }
  function artDetails(v={}){
    const years=v.ano_fabricacao&&v.ano_modelo?v.ano_fabricacao+'/'+v.ano_modelo:String(v.ano_modelo||'');
    const km=v.quilometragem!=null&&v.quilometragem!==''?Number(v.quilometragem).toLocaleString('pt-BR')+' km':'';
    const price=v.preco!=null&&v.preco!==''?Number(v.preco).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'';
    const phone=String(v.whatsapp||''),digits=phone.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');
    const contact=digits.length===11?'('+digits.slice(0,2)+') '+digits.slice(2,7)+'-'+digits.slice(7):phone;
    return {brand:String(v.marca||''),model:String(v.modelo||''),version:String(v.versao||''),year:years,km,price,extra:String(v.destaque||''),contact};
  }
  function overlay(ctx,info){
    if(!info||info.enabled===false)return;
    const lines=[
      [info.brand,36,'#ffffff',700,true],
      [info.model,60,'#ffffff',800,true],
      [info.showVersion!==false&&info.version,31,'#d5ac72',700,true],
      [[info.showYear!==false&&info.year,info.showKm!==false&&info.km].filter(Boolean).join('  •  '),27,'#ffffff',600,false],
      [info.showPrice!==false&&info.price,49,'#d5ac72',800,false],
      [info.extra,25,'#ffffff',600,false],
      [info.contact,23,'#ffffff',600,false]
    ].filter(([v])=>String(v||'').trim());
    if(!lines.length)return;
    const gap=7,total=lines.reduce((n,l)=>n+l[1]+gap,0),bottom=1850,first=bottom-total;
    const gradient=ctx.createLinearGradient(0,Math.max(1280,first-90),0,1920);
    gradient.addColorStop(0,'rgba(0,0,0,0)');gradient.addColorStop(.48,'rgba(8,8,10,.60)');gradient.addColorStop(1,'rgba(8,8,10,.86)');
    ctx.fillStyle=gradient;ctx.fillRect(0,Math.max(1280,first-90),1080,1920-Math.max(1280,first-90));
    ctx.textAlign='left';ctx.textBaseline='top';ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=7;ctx.shadowOffsetY=2;
    let y=first;
    lines.forEach(([v,size,color,weight,upper])=>{
      let label=String(v).trim();if(upper)label=label.toUpperCase();
      ctx.font=weight+' '+size+'px Arial';
      const width=ctx.measureText(label).width;
      if(width>936)ctx.font=weight+' '+Math.max(18,Math.floor(size*936/width))+'px Arial';
      ctx.fillStyle=color;ctx.fillText(label,72,y,936);y+=size+gap;
    });
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  }
  function paint(canvas,slots,info){
    if(slots.length!==3||slots.some(s=>!s.image))throw Error('Selecione três fotos.');
    canvas.width=1080;canvas.height=1920;
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Editor indisponível.');
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    slots.forEach((s,i)=>{
      const im=s.image,c=crop(im.naturalWidth||im.width,im.naturalHeight||im.height,1080,640,s.x,s.y);
      ctx.drawImage(im,c.sx,c.sy,c.sw,c.sh,0,i*640,1080,640);
    });
    overlay(ctx,info);
  }
  if(typeof module==='object'&&module.exports){module.exports={crop,paint,artDetails,overlay};return;}
  const $=id=>document.getElementById(id),format=$('artFormat'),vehicle=$('artVehicleSelect');
  if(!format||!vehicle||!$('storyPanel'))return;
  const slots=Array.from({length:3},()=>({src:'',local:false,image:null,x:50,y:50,rev:0}));
  const labels=['1. Frente / lateral','2. Interior','3. Traseira / lateral'];
  let gallery=[],fetchRev=0,renderRev=0,selectedSlot=0,previewTimer=0;
  const active=()=>format.value==='story-collage';
  const notice=m=>{$('storyStatus').textContent=m;};
  const fields={brand:'storyBrand',model:'storyModel',version:'storyVersion',year:'storyYear',km:'storyKm',price:'storyPrice',extra:'storyExtra',contact:'storyContact'};
  function currentInfo(){
    const result=Object.fromEntries(Object.entries(fields).map(([k,id])=>[k,$(id).value.trim()]));
    Object.assign(result,{enabled:$('storyShowInfo').checked,showPrice:$('storyShowPrice').checked,showKm:$('storyShowKm').checked,showYear:$('storyShowYear').checked,showVersion:$('storyShowVersion').checked});
    return result;
  }
  function fillInfo(v){const data=artDetails(v);Object.entries(fields).forEach(([k,id])=>{$(id).value=data[k];});invalidate();}
  function invalidate(){
    renderRev++;clearTimeout(previewTimer);$('storyShare').hidden=true;$('storyShare').onclick=null;$('storySave').disabled=true;
    if(!active()||slots.some(s=>!s.image)){$('storyResult').hidden=true;return;}
    previewTimer=setTimeout(()=>renderFinal(false),110);
  }
  function setPosition(i){
    selectedSlot=i;
    $('storyPosition').querySelectorAll('button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    $('storyPickHint').textContent='Posição '+(i+1)+' selecionada. Toque na foto desejada.';
  }
  function updateGallerySelection(){
    $('storyGallery').querySelectorAll('button').forEach((btn,n)=>{
      const used=slots.flatMap((s,i)=>!s.local&&s.src===gallery[n]?.url?[i+1]:[]);
      btn.classList.toggle('is-picked',used.length>0);btn.querySelector('span').textContent=used.length?'Pos. '+used.join(', '):'Foto '+(n+1);
      btn.setAttribute('aria-label','Foto '+(n+1)+(used.length?', na posição '+used.join(', '):''));
    });
  }
  function renderGallery(){
    const el=$('storyGallery');el.replaceChildren();
    gallery.forEach((p,n)=>{
      const btn=document.createElement('button');btn.type='button';btn.className='story-thumb';
      const im=document.createElement('img');im.src=p.url;im.alt='Foto '+(n+1);im.loading='lazy';
      const badge=document.createElement('span');btn.append(im,badge);el.append(btn);
      btn.addEventListener('click',()=>{
        const i=selectedSlot;$('storySelect'+i).value=String(n);$('storyFile'+i).value='';choose(i,p.url,false);
        const empty=slots.findIndex((s,j)=>j>i&&!s.src);
        const next=empty>=0?empty:slots.findIndex(s=>!s.src);setPosition(next>=0?next:(i+1)%3);
      });
    });
    $('storyGalleryPanel').hidden=gallery.length===0;updateGallerySelection();
  }
  $('storyPosition').innerHTML=['1. Frente','2. Interior','3. Traseira'].map((label,i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+label+'</button>').join('');
  $('storyPosition').querySelectorAll('button').forEach((b,i)=>b.addEventListener('click',()=>setPosition(i)));
  Object.values(fields).forEach(id=>$(id).addEventListener('input',invalidate));
  ['storyShowInfo','storyShowPrice','storyShowKm','storyShowYear','storyShowVersion'].forEach(id=>$(id).addEventListener('change',()=>{$('storyInfoFields').hidden=!$('storyShowInfo').checked;invalidate();}));
  function preview(i){
    const slot=slots[i],frame=$('storyFrame'+i);frame.replaceChildren();
    if(!slot.image){frame.textContent=slot.src?'Carregando…':'Escolher foto';return;}
    const im=document.createElement('img');im.src=slot.src;im.alt=labels[i];im.style.objectPosition=slot.x+'% '+slot.y+'%';frame.append(im);
  }
  function reset(i){
    const slot=slots[i];slot.rev++;
    if(slot.local&&slot.src)URL.revokeObjectURL(slot.src);
    Object.assign(slot,{src:'',local:false,image:null,x:50,y:50});
    $('storySelect'+i).value='';$('storyFile'+i).value='';$('storyX'+i).value=50;$('storyY'+i).value=50;
    preview(i);invalidate();updateGallerySelection();
  }
  async function choose(i,src,local){
    const slot=slots[i],rev=++slot.rev;
    if(slot.local&&slot.src)URL.revokeObjectURL(slot.src);
    Object.assign(slot,{src,local,image:null,x:50,y:50});
    $('storyX'+i).value=50;$('storyY'+i).value=50;
    preview(i);invalidate();updateGallerySelection();notice('Carregando foto…');
    try{
      const img=new Image();if(!local)img.crossOrigin='anonymous';
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Foto indisponível ou formato incompatível. Tente JPG ou PNG.'));img.src=src;});
      if(slot.rev!==rev)return;
      slot.image=img;preview(i);invalidate();notice(slots.filter(s=>s.image).length+' de 3 fotos selecionadas');
    }catch(e){if(slot.rev===rev){reset(i);notice(e.message);}}
  }
  function chooseFile(i,file){
    if(!file)return;
    if(file.type&&!file.type.startsWith('image/')){notice('Selecione uma imagem.');return;}
    $('storySelect'+i).value='';choose(i,URL.createObjectURL(file),true);
  }
  $('storySlots').innerHTML=labels.map((label,i)=>'<article class="story-slot"><h4>'+label+'</h4><div class="story-frame" id="storyFrame'+i+'">Escolher foto</div><label for="storySelect'+i+'">Fotos cadastradas</label><select id="storySelect'+i+'"><option value="">Selecione uma foto</option></select><label for="storyFile'+i+'">Ou escolher do celular</label><input type="file" accept="image/*" id="storyFile'+i+'"><label for="storyX'+i+'">Enquadramento horizontal</label><input type="range" id="storyX'+i+'" min="0" max="100" value="50"><label for="storyY'+i+'">Enquadramento vertical</label><input type="range" id="storyY'+i+'" min="0" max="100" value="50"><button type="button" id="storyRemove'+i+'">Remover foto</button></article>').join('');
  slots.forEach((slot,i)=>{
    $('storySelect'+i).addEventListener('change',()=>{const key=$('storySelect'+i).value;$('storyFile'+i).value='';if(key!==''&&gallery[Number(key)])choose(i,gallery[Number(key)].url,false);else reset(i);});
    $('storyFile'+i).addEventListener('change',()=>chooseFile(i,$('storyFile'+i).files[0]));
    for(const [axis,letter] of [['x','X'],['y','Y']])$('story'+letter+i).addEventListener('input',()=>{slot[axis]=Number($('story'+letter+i).value);preview(i);invalidate();});
    $('storyRemove'+i).addEventListener('click',()=>{reset(i);notice(slots.filter(s=>s.image).length+' de 3 fotos selecionadas');});
  });
  async function loadGallery(){
    const rev=++fetchRev,id=vehicle.value;gallery=[];renderGallery();setPosition(0);fillInfo({});
    slots.forEach((s,i)=>{if(!s.local)reset(i);$('storySelect'+i).innerHTML='<option value="">Selecione uma foto</option>';});
    if(!id){notice('Escolha fotos da galeria do celular ou selecione um veículo.');return;}
    notice('Carregando fotos cadastradas…');
    try{
      const [photoResult,vehicleResult]=await Promise.all([
        root.zClient.from('veiculo_fotos').select('id,url,destaque,ordem').eq('veiculo_id',id).order('ordem',{ascending:true}),
        root.zClient.from('veiculos').select('marca,modelo,versao,ano_fabricacao,ano_modelo,quilometragem,preco,destaque,whatsapp').eq('id',id).single()
      ]);
      if(rev!==fetchRev||!active())return;
      if(!vehicleResult.error&&vehicleResult.data)fillInfo(vehicleResult.data);
      if(photoResult.error)throw photoResult.error;
      gallery=(photoResult.data||[]).filter(p=>p.url);renderGallery();
      slots.forEach((s,i)=>gallery.forEach((p,n)=>{const opt=document.createElement('option');opt.value=String(n);opt.textContent='Foto '+(n+1)+(p.destaque?' — principal':'');$('storySelect'+i).append(opt);}));
      notice(gallery.length?'Selecione as fotos cadastradas ou use o celular.':'Sem fotos cadastradas. Escolha da galeria do celular.');
    }catch(e){if(rev===fetchRev)notice('Não foi possível carregar as fotos cadastradas. Você pode usar a galeria do celular.');}
  }
  function sync(){
    const on=active();$('storyPanel').hidden=!on;$('legacyArtInfo').hidden=on;$('legacyArtGenerate').hidden=on;
    if(on){$('artPreviewBox').style.display='none';loadGallery();}else{fetchRev++;invalidate();}
  }
  $('storyBatch').addEventListener('change',()=>{
    const files=Array.from($('storyBatch').files||[]);
    if(files.length>3)notice('Escolha no máximo três fotos por vez.');
    else files.forEach((f,i)=>{$('storyFile'+i).value='';chooseFile(i,f);});
    $('storyBatch').value='';
  });
  function renderFinal(scroll){
    clearTimeout(previewTimer);
    if(!active())return;
    try{
      const canvas=$('storyCanvas');paint(canvas,slots,currentInfo());
      const png=canvas.toDataURL('image/png'),revision=renderRev;
      $('storyResult').hidden=false;$('storySave').disabled=false;notice('Montagem pronta — 1080 × 1920 px.');if(scroll)$('storyResult').scrollIntoView({behavior:'smooth',block:'start'});
      $('storySave').onclick=()=>{const a=document.createElement('a');a.download='zezones-story-3-fotos.png';a.href=png;a.click();};
      if(typeof navigator.share==='function'&&typeof navigator.canShare==='function')canvas.toBlob(blob=>{
        if(!blob||!active()||revision!==renderRev)return;
        const file=new File([blob],'zezones-story-3-fotos.png',{type:'image/png'});
        if(!navigator.canShare({files:[file]}))return;
        $('storyShare').hidden=false;$('storyShare').onclick=async()=>{try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')notice('Não foi possível compartilhar. Use Salvar PNG.');}};
      },'image/png');
    }catch(e){$('storyResult').hidden=true;notice(e.message||'Não foi possível gerar a montagem.');}
  }
  $('storyGenerate').addEventListener('click',()=>renderFinal(true));
  format.addEventListener('change',sync);vehicle.addEventListener('change',()=>{if(active())loadGallery();});
  sync();
})(typeof window!=='undefined'?window:globalThis);
