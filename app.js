const canvas = document.getElementById('wallpaper');
const WALLPAPER_SIZE = {width:1440,height:3120};
const topInput = document.getElementById('top');
const bottomInput = document.getElementById('bottom');
const linkButton = document.getElementById('link');
const backgroundSelect = document.getElementById('backgroundStyle');
for(const [value,{name}] of Object.entries(BACKGROUNDS)){
  const option=document.createElement('option');option.value=value;option.textContent=name;backgroundSelect.appendChild(option);
}
let linked = true;
let pairMode = 'tonal';
let style = 'curve';
let transform={scale:1,x:0,y:0};
let undoStack=[],favorites=[],lockView=false,geometryOriginal=null;
const undoButton=document.getElementById('undo');
const lockPreview=document.getElementById('lockPreview');
const palettes = {curve:{top:'#002d30',bottom:'#327e81',linked:true,pairMode:'tonal'},drawing:{top:'#ff9f00',bottom:'#000000',linked:false,pairMode:'tonal'}};
const drawing = new Image();
drawing.src = 'assets/drawing-mask.png';
drawing.onload = () => {render();renderFavorites();};

function rgbToHsl(hex) {
  const [r,g,b] = hex.match(/\w\w/g).map(v => parseInt(v,16)/255);
  const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min, l=(max+min)/2;
  let h=0, s=0;
  if(d){s=d/(1-Math.abs(2*l-1));h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360;}
  return [h,s,l];
}
function hslToHex(h,s,l) {
  const a=s*Math.min(l,1-l);
  return '#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round((l-a*Math.max(-1,Math.min(k-3,9-k,1)))*255).toString(16).padStart(2,'0');}).join('');
}
function complement(source,target) {
  const [h,s] = rgbToHsl(source.value);
  const lightness = Math.max(.12,Math.min(.88,rgbToHsl(target.value)[2]));
  target.value = hslToHex((h+180)%360,s,lightness);
}
function syncColors(source){
  if(!linked)return;
  const target=source===topInput?bottomInput:topInput;
  if(pairMode==='complementary'){complement(source,target);return;}
  const [h,s,l]=rgbToHsl(source.value);
  const targetIsLighter=pairMode==='tonal-light'?target===topInput:target===bottomInput;
  const lightness=targetIsLighter?Math.min(.96,Math.max(.30,l+.30)):Math.max(.02,Math.min(.24,l*.24));
  const saturation=targetIsLighter?s*.55:Math.min(1,s/.55);
  target.value=hslToHex(h,saturation,lightness);
}
function getDesign(){return {style,top:topInput.value,bottom:bottomInput.value,linked,pairMode,transform:{...transform}};}
function normalizeTransform(value){
  const number=(key,fallback,min,max)=>Number.isFinite(value?.[key])?Math.min(max,Math.max(min,value[key])):fallback;
  return {scale:number('scale',1,.5,1.8),x:number('x',0,-.5,.5),y:number('y',0,-.4,.4)};
}
function normalizeDesign(value){
  if(!value||!Object.hasOwn(BACKGROUNDS,value.style)||!/^#[0-9a-f]{6}$/i.test(value.top)||!/^#[0-9a-f]{6}$/i.test(value.bottom))return null;
  return {style:value.style,top:value.top.toLowerCase(),bottom:value.bottom.toLowerCase(),linked:value.linked!==false,pairMode:['tonal','tonal-light'].includes(value.pairMode)?value.pairMode:'complementary',transform:normalizeTransform(value.transform)};
}
function applyDesign(value){
  style=value.style;topInput.value=value.top;bottomInput.value=value.bottom;linked=value.linked;pairMode=value.pairMode;transform={...value.transform};
}
function sameDesign(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function finishChange(before){
  if(!sameDesign(before,getDesign())){undoStack.push(before);if(undoStack.length>50)undoStack.shift();}
  updateMode();render();persist();
}
function paint(target,width,height,design=getDesign()) {
  target.width=width;target.height=height;
  const ctx=target.getContext('2d');
  ctx.fillStyle=design.top;ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(width*(.5+design.transform.x),height*(.5+design.transform.y));
  ctx.scale(design.transform.scale,design.transform.scale);ctx.translate(-width*.5,-height*.5);
  paintForeground(ctx,width,height,design);ctx.restore();
}
function paintForeground(ctx,width,height,design){
  if(design.style==='drawing'){
    if(drawing.complete && drawing.naturalWidth){
      const layer=document.createElement('canvas');layer.width=drawing.naturalWidth;layer.height=drawing.naturalHeight;
      const lx=layer.getContext('2d');lx.drawImage(drawing,0,0);
      lx.globalCompositeOperation='source-in';lx.fillStyle=design.bottom;lx.fillRect(0,0,layer.width,layer.height);
      const scale=Math.min(width/layer.width,height/layer.height);
      const w=layer.width*scale,h=layer.height*scale;
      ctx.drawImage(layer,(width-w)/2,height-h,w,h);
    }
    return;
  }
  ctx.fillStyle=design.bottom;
  if(BACKGROUNDS[design.style].draw){
    BACKGROUNDS[design.style].draw(ctx,width,height,Math.min(width,height),design.top);return;
  }
  ctx.beginPath();ctx.moveTo(0,height*.364);
  ctx.bezierCurveTo(width*.32,height*.397,width*.73,height*.513,width,height*.663);
  ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
}
function render(){
  document.getElementById('topHex').textContent=topInput.value.toUpperCase();
  document.getElementById('bottomHex').textContent=bottomInput.value.toUpperCase();
  topInput.style.setProperty('--swatch',topInput.value);
  bottomInput.style.setProperty('--swatch',bottomInput.value);
  const previewWidth=Math.round(Math.min(innerWidth,innerHeight*WALLPAPER_SIZE.width/WALLPAPER_SIZE.height)*devicePixelRatio);
  const previewHeight=Math.round(previewWidth*WALLPAPER_SIZE.height/WALLPAPER_SIZE.width);
  paint(canvas,previewWidth,previewHeight);
  lockPreview.style.width=`${previewWidth/devicePixelRatio}px`;lockPreview.style.height=`${previewHeight/devicePixelRatio}px`;
  lockPreview.style.setProperty('--lock-width',`${previewWidth/devicePixelRatio}px`);
  const rgb=topInput.value.match(/\w\w/g).map(v=>parseInt(v,16));
  lockPreview.style.color=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>165?'#161821':'#f9f9ff';
  undoButton.disabled=undoStack.length===0;
  updateGeometryControls();updateFavoriteButton();if(lockView)updateClock();
}
function persist(){
  palettes[style]={top:topInput.value,bottom:bottomInput.value,linked,pairMode};
  try{localStorage.setItem('dve-boje',JSON.stringify({...getDesign(),palettes,undoStack}));}catch{}
}
function updateMode(){
  backgroundSelect.value=style;
  const labels=style==='curve'?['Gornja','Donja']:style==='drawing'?['Podloga','Crtež']:['Podloga','Oblik'];
  document.getElementById('topLabel').textContent=labels[0];document.getElementById('bottomLabel').textContent=labels[1];
  topInput.setAttribute('aria-label',labels[0]);bottomInput.setAttribute('aria-label',labels[1]);
  canvas.setAttribute('aria-label',`Pozadina: ${BACKGROUNDS[style].name}`);
  linkButton.setAttribute('aria-pressed',String(linked));
  linkButton.setAttribute('aria-label',linked?'Razdvoji boje':'Poveži boje');
  linkButton.title=linked?'Razdvoji boje za nezavisan izbor':pairMode==='complementary'?'Poveži komplementarne boje':'Poveži tamnu i svetlu nijansu';
  document.getElementById('colorMode').value=linked?pairMode:'independent';
}
function selectStyle(next,keepColors=false){
  if(!Object.hasOwn(BACKGROUNDS,next)||next===style)return;
  const before=getDesign();
  palettes[style]={top:topInput.value,bottom:bottomInput.value,linked,pairMode};
  if(keepColors||!Object.hasOwn(palettes,next))palettes[next]={...palettes[style]};
  style=next;topInput.value=palettes[style].top;bottomInput.value=palettes[style].bottom;linked=palettes[style].linked;pairMode=palettes[style].pairMode;
  transform={scale:1,x:0,y:0};
  finishChange(before);
}
backgroundSelect.addEventListener('change',event=>selectStyle(event.target.value,true));
document.getElementById('randomShape').addEventListener('click',()=>{
  const choices=Object.keys(BACKGROUNDS).filter(key=>key!==style);
  selectStyle(choices[Math.floor(Math.random()*choices.length)],true);
  setClean(true);
});
document.getElementById('randomColors').addEventListener('click',()=>{
  const before=getDesign();
  const hue=Math.random()*360,saturation=.4+Math.random()*.45;
  const topLight=linked&&pairMode==='tonal'?.06+Math.random()*.16:
    linked&&pairMode==='tonal-light'?.65+Math.random()*.22:.22+Math.random()*.48;
  const previous=topInput.value;
  topInput.value=hslToHex(hue,saturation,topLight);
  if(topInput.value===previous)topInput.value=hslToHex((hue+45)%360,saturation,topLight);
  if(linked){
    if(pairMode==='complementary')bottomInput.value=hslToHex((hue+180)%360,saturation,topLight>.5?.3:.7);
    syncColors(topInput);
  }else{
    const bottomLight=topLight>.5?.12+Math.random()*.18:.65+Math.random()*.22;
    bottomInput.value=hslToHex(Math.random()*360,.35+Math.random()*.5,bottomLight);
  }
  finishChange(before);setClean(true);
});
topInput.addEventListener('click',()=>openPicker(topInput));
bottomInput.addEventListener('click',()=>openPicker(bottomInput));
linkButton.addEventListener('click',()=>{const before=getDesign();linked=!linked;syncColors(topInput);finishChange(before);});
document.getElementById('colorMode').addEventListener('change',event=>{
  const before=getDesign();
  linked=event.target.value!=='independent';
  if(linked)pairMode=event.target.value;
  syncColors(topInput);finishChange(before);
});
function setClean(clean){document.body.classList.toggle('clean',clean);document.getElementById('show').hidden=!clean;const button=document.getElementById('hide');button.innerHTML=(clean?'Prikaži':'Sakrij')+' <span>↗</span>';button.setAttribute('aria-label',clean?'Prikaži kontrole':'Sakrij kontrole');button.title=clean?'Prikaži kontrole':'Sakrij kontrole';}
document.getElementById('hide').addEventListener('click',()=>setClean(!document.body.classList.contains('clean')));
document.getElementById('show').addEventListener('click',()=>setClean(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!picker.open){if(lockView)setLockPreview(false);else setClean(false);}});
document.getElementById('download').addEventListener('click',()=>{
  if(style==='drawing'&&!drawing.naturalWidth)return;
  const output=document.createElement('canvas');paint(output,WALLPAPER_SIZE.width,WALLPAPER_SIZE.height);
  output.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`dve-boje-s25-ultra-${style}-${topInput.value.slice(1)}-${bottomInput.value.slice(1)}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
});
try{
  const saved=JSON.parse(localStorage.getItem('dve-boje'));
  const validPalette=p=>p&&/^#[0-9a-f]{6}$/i.test(p.top)&&/^#[0-9a-f]{6}$/i.test(p.bottom);
  if(validPalette(saved)){
    topInput.value=saved.top;bottomInput.value=saved.bottom;linked=saved.linked!==false;
    pairMode=['tonal','tonal-light'].includes(saved.pairMode)?saved.pairMode:'complementary';
    style=Object.hasOwn(BACKGROUNDS,saved.style)?saved.style:'curve';
    transform=normalizeTransform(saved.transform);
    undoStack=Array.isArray(saved.undoStack)?saved.undoStack.map(normalizeDesign).filter(Boolean).slice(-50):[];
    for(const key of Object.keys(BACKGROUNDS)){
      const p=saved.palettes?.[key];
      if(validPalette(p))palettes[key]={top:p.top,bottom:p.bottom,linked:p.linked!==false,pairMode:['tonal','tonal-light'].includes(p.pairMode)?p.pairMode:'complementary'};
    }
  }
}catch{}
const picker=document.getElementById('picker');
const saturation=document.getElementById('saturation');
const hueInput=document.getElementById('hue');
const satInput=document.getElementById('sat');
const brightnessInput=document.getElementById('brightness');
const hexInput=document.getElementById('pickerHex');
let activeColor=null, originalColors=null, hsv={h:0,s:0,v:0};

function hexToHsv(hex){
  const [h,s,l]=rgbToHsl(hex),v=l+s*Math.min(l,1-l);
  return {h,s:v===0?0:2*(1-l/v),v};
}
function hsvToHex({h,s,v}){
  const l=v*(1-s/2),hs=l===0||l===1?0:(v-l)/Math.min(l,1-l);
  return hslToHex(h,hs,l);
}
function updatePicker(){
  saturation.style.setProperty('--hue',hsv.h);
  const cursor=document.getElementById('colorCursor');
  cursor.style.left=`${hsv.s*100}%`;cursor.style.top=`${(1-hsv.v)*100}%`;
  hueInput.value=hsv.h;satInput.value=Math.round(hsv.s*100);brightnessInput.value=Math.round(hsv.v*100);
  hexInput.value=activeColor.value.toUpperCase();hexInput.setCustomValidity('');
  document.getElementById('previewSwatch').style.background=activeColor.value;
}
function previewColor(){
  activeColor.value=hsvToHex(hsv);
  syncColors(activeColor);
  updatePicker();render();
}
function openPicker(color){
  activeColor=color;originalColors=getDesign();
  hsv=hexToHsv(color.value);
  document.getElementById('pickerTitle').textContent=document.getElementById(color===topInput?'topLabel':'bottomLabel').textContent;
  updatePicker();picker.showModal();
}
function closePicker(save=false){
  if(!activeColor)return;
  if(save){
    if(!/^#[0-9a-f]{6}$/i.test(hexInput.value)){hexInput.setCustomValidity('Unesi HEX boju, na primer #FF9F00.');hexInput.reportValidity();return;}
    finishChange(originalColors);
  }else{topInput.value=originalColors.top;bottomInput.value=originalColors.bottom;render();}
  activeColor=null;originalColors=null;picker.close();
}
function moveColor(event){
  const rect=saturation.getBoundingClientRect();
  hsv.s=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
  hsv.v=1-Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
  previewColor();
}
saturation.addEventListener('pointerdown',event=>{if(event.button!==0)return;saturation.setPointerCapture(event.pointerId);moveColor(event);});
saturation.addEventListener('pointermove',event=>{if(saturation.hasPointerCapture(event.pointerId))moveColor(event);});
saturation.addEventListener('pointerup',event=>{if(saturation.hasPointerCapture(event.pointerId))saturation.releasePointerCapture(event.pointerId);});
hueInput.addEventListener('input',()=>{hsv.h=Number(hueInput.value);previewColor();});
satInput.addEventListener('input',()=>{hsv.s=Number(satInput.value)/100;previewColor();});
brightnessInput.addEventListener('input',()=>{hsv.v=Number(brightnessInput.value)/100;previewColor();});
hexInput.addEventListener('input',()=>{
  hexInput.setCustomValidity('');
  if(/^#[0-9a-f]{6}$/i.test(hexInput.value)){
    activeColor.value=hexInput.value.toLowerCase();hsv=hexToHsv(activeColor.value);
    syncColors(activeColor);
    const caret=hexInput.selectionStart;updatePicker();hexInput.setSelectionRange(caret,caret);render();
  }
});
document.getElementById('pickerSave').addEventListener('click',()=>closePicker(true));
document.getElementById('pickerCancel').addEventListener('click',()=>closePicker());
document.getElementById('pickerClose').addEventListener('click',()=>closePicker());
picker.addEventListener('cancel',event=>{event.preventDefault();closePicker();});
picker.addEventListener('click',event=>{
  const rect=picker.getBoundingClientRect();
  if(event.target===picker&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))closePicker();
});
window.addEventListener('pagehide',()=>{if(activeColor)closePicker();});
window.addEventListener('resize',render);

undoButton.addEventListener('click',()=>{
  if(!undoStack.length)return;
  applyDesign(undoStack.pop());updateMode();render();persist();
});
document.getElementById('swapColors').addEventListener('click',()=>{
  const before=getDesign();[topInput.value,bottomInput.value]=[bottomInput.value,topInput.value];
  if(linked&&pairMode==='tonal')pairMode='tonal-light';else if(linked&&pairMode==='tonal-light')pairMode='tonal';
  finishChange(before);
});

function updateGeometryControls(){
  for(const [input,output,value] of [['shapeScale','scaleValue',transform.scale*100],['shapeX','xValue',transform.x*100],['shapeY','yValue',transform.y*100]]){
    document.getElementById(input).value=Math.round(value);document.getElementById(output).textContent=`${Math.round(value)}%`;
  }
}
function commitGeometry(){if(!geometryOriginal)return;const before=geometryOriginal;geometryOriginal=null;finishChange(before);}
for(const [id,key] of [['shapeScale','scale'],['shapeX','x'],['shapeY','y']]){
  const input=document.getElementById(id);
  input.addEventListener('input',()=>{if(!geometryOriginal)geometryOriginal=getDesign();transform[key]=Number(input.value)/100;render();});
  input.addEventListener('change',commitGeometry);input.addEventListener('blur',commitGeometry);
}
document.getElementById('resetShape').addEventListener('click',()=>{commitGeometry();const before=getDesign();transform={scale:1,x:0,y:0};finishChange(before);});

let noticeTimer;
function notify(message){const notice=document.getElementById('notice');notice.textContent=message;notice.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{notice.hidden=true;},2400);}
function updateFavoriteButton(){
  const exists=favorites.some(item=>sameDesign(item.design,getDesign()));
  document.getElementById('saveFavorite').setAttribute('aria-pressed',String(exists));
  document.getElementById('saveFavorite').title=exists?'Ukloni iz omiljenih':'Sačuvaj u omiljene';
  document.getElementById('favoriteIcon').textContent=exists?'★':'☆';
  document.getElementById('favoriteLabel').textContent=exists?'Sačuvano':'Sačuvaj';
  document.getElementById('favoriteCount').textContent=favorites.length;
}
function persistFavorites(){try{localStorage.setItem('dve-boje-favorites',JSON.stringify(favorites));return true;}catch{notify('Čuvanje nije dostupno u ovom pregledaču.');return false;}}
function removeFavorite(id){favorites=favorites.filter(item=>item.id!==id);persistFavorites();renderFavorites();updateFavoriteButton();}
function renderFavorites(){
  const list=document.getElementById('favoriteList');list.replaceChildren();
  document.getElementById('favoriteEmpty').hidden=favorites.length>0;
  for(const item of favorites){
    const card=document.createElement('div');card.className='favorite-card';
    const load=document.createElement('button');load.className='favorite-load';load.type='button';
    load.setAttribute('aria-label',`Otvori omiljenu pozadinu ${BACKGROUNDS[item.design.style].name}`);
    load.title=`${item.design.top.toUpperCase()} / ${item.design.bottom.toUpperCase()}`;
    const thumbnail=document.createElement('canvas');thumbnail.className='favorite-thumbnail';thumbnail.setAttribute('aria-hidden','true');paint(thumbnail,144,312,item.design);
    const name=document.createElement('span');name.textContent=BACKGROUNDS[item.design.style].name;
    load.append(thumbnail,name);load.addEventListener('click',()=>{const before=getDesign();applyDesign(item.design);finishChange(before);notify('Omiljena kombinacija je otvorena.');});
    const remove=document.createElement('button');remove.type='button';remove.className='favorite-remove';remove.textContent='×';remove.setAttribute('aria-label',`Ukloni omiljenu pozadinu ${BACKGROUNDS[item.design.style].name}`);remove.addEventListener('click',()=>removeFavorite(item.id));
    card.append(load,remove);list.appendChild(card);
  }
}
document.getElementById('saveFavorite').addEventListener('click',()=>{
  const design=getDesign(),existing=favorites.find(item=>sameDesign(item.design,design));
  if(existing){removeFavorite(existing.id);return;}
  favorites.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),design});
  if(persistFavorites())notify('Sačuvano u omiljene.');renderFavorites();updateFavoriteButton();
});
try{
  const saved=JSON.parse(localStorage.getItem('dve-boje-favorites'));
  if(Array.isArray(saved))favorites=saved.filter(item=>typeof item?.id==='string'&&normalizeDesign(item.design)).map(item=>({id:item.id,design:normalizeDesign(item.design)}));
}catch{}

function updateClock(){
  const now=new Date();
  document.getElementById('lockTime').textContent=new Intl.DateTimeFormat('sr-Latn-RS',{hour:'2-digit',minute:'2-digit',hour12:false}).format(now);
  document.getElementById('lockDate').textContent=new Intl.DateTimeFormat('sr-Latn-RS',{weekday:'short',day:'numeric',month:'long'}).format(now);
}
function setLockPreview(enabled){
  lockView=enabled;document.body.classList.toggle('lock-view',enabled);lockPreview.hidden=!enabled;
  document.getElementById('lockExit').hidden=!enabled;document.getElementById('previewLock').setAttribute('aria-pressed',String(enabled));
  if(enabled){updateClock();document.getElementById('lockExit').focus();}else document.getElementById('previewLock').focus();
}
document.getElementById('previewLock').addEventListener('click',()=>setLockPreview(true));
document.getElementById('lockExit').addEventListener('click',()=>setLockPreview(false));
setInterval(()=>{if(lockView)updateClock();},1000);
updateMode();render();renderFavorites();
