/* Local-only Story editor: three equal full-width photos; no uploads or publishing. */
(function(root){
  'use strict';
  function crop(iw,ih,w,h,x=50,y=50){
    if(!(iw>0&&ih>0&&w>0&&h>0))throw Error('Dimensões inválidas.');
    const scale=Math.max(w/iw,h/ih),sw=Math.min(iw,w/scale),sh=Math.min(ih,h/scale);
    const norm=v=>Math.min(100,Math.max(0,Number(v)||0))/100;
    return {sx:Math.max(0,(iw-sw)*norm(x)),sy:Math.max(0,(ih-sh)*norm(y)),sw,sh};
  }
  function paint(canvas,slots){
    if(slots.length!==3||slots.some(s=>!s.image))throw Error('Selecione três fotos.');
    canvas.width=1080;canvas.height=1920;
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Editor indisponível.');
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    slots.forEach((s,i)=>{
      const im=s.image,c=crop(im.naturalWidth||im.width,im.naturalHeight||im.height,1080,640,s.x,s.y);
      ctx.drawImage(im,c.sx,c.sy,c.sw,c.sh,0,i*640,1080,640);
    });
  }
  if(typeof module==='object'&&module.exports){module.exports={crop,paint};return;}
  const $=id=>document.getElementById(id),format=$('artFormat'),vehicle=$('artVehicleSelect');
  if(!format||!vehicle||!$('storyPanel'))return;
  const slots=Array.from({length:3},()=>({src:'',local:false,image:null,x:50,y:50,rev:0}));
  const labels=['1. Frente / lateral','2. Interior','3. Traseira / lateral'];
  let gallery=[],fetchRev=0,renderRev=0;
  const active=()=>format.value==='story-collage';
  const notice=m=>{$('storyStatus').textContent=m;};
  function invalidate(){$('storyResult').hidden=true;$('storyShare').hidden=true;$('storyShare').onclick=null;renderRev++;}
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
    preview(i);invalidate();
  }
  async function choose(i,src,local){
    const slot=slots[i],rev=++slot.rev;
    if(slot.local&&slot.src)URL.revokeObjectURL(slot.src);
    Object.assign(slot,{src,local,image:null,x:50,y:50});
    $('storyX'+i).value=50;$('storyY'+i).value=50;
    preview(i);invalidate();notice('Carregando foto…');
    try{
      const img=new Image();if(!local)img.crossOrigin='anonymous';
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Foto indisponível ou formato incompatível. Tente JPG ou PNG.'));img.src=src;});
      if(slot.rev!==rev)return;
      slot.image=img;preview(i);notice(slots.filter(s=>s.image).length+' de 3 fotos selecionadas');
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
    const rev=++fetchRev,id=vehicle.value;gallery=[];
    slots.forEach((s,i)=>{if(!s.local)reset(i);$('storySelect'+i).innerHTML='<option value="">Selecione uma foto</option>';});
    if(!id){notice('Escolha fotos da galeria do celular ou selecione um veículo.');return;}
    notice('Carregando fotos cadastradas…');
    try{
      const {data,error}=await root.zClient.from('veiculo_fotos').select('id,url,destaque,ordem').eq('veiculo_id',id).order('ordem',{ascending:true});
      if(rev!==fetchRev||!active())return;if(error)throw error;
      gallery=(data||[]).filter(p=>p.url);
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
  $('storyGenerate').addEventListener('click',()=>{
    invalidate();
    try{
      const canvas=$('storyCanvas');paint(canvas,slots);
      const png=canvas.toDataURL('image/png'),revision=renderRev;
      $('storyResult').hidden=false;notice('Montagem pronta — 1080 × 1920 px.');
      $('storySave').onclick=()=>{const a=document.createElement('a');a.download='zezones-story-3-fotos.png';a.href=png;a.click();};
      if(typeof navigator.share==='function'&&typeof navigator.canShare==='function')canvas.toBlob(blob=>{
        if(!blob||!active()||revision!==renderRev)return;
        const file=new File([blob],'zezones-story-3-fotos.png',{type:'image/png'});
        if(!navigator.canShare({files:[file]}))return;
        $('storyShare').hidden=false;$('storyShare').onclick=async()=>{try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')notice('Não foi possível compartilhar. Use Salvar PNG.');}};
      },'image/png');
    }catch(e){notice(e.message||'Não foi possível gerar a montagem.');}
  });
  format.addEventListener('change',sync);vehicle.addEventListener('change',()=>{if(active())loadGallery();});
  sync();
})(typeof window!=='undefined'?window:globalThis);
