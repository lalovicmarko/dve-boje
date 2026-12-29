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
const palettes = {curve:{top:'#002d30',bottom:'#327e81',linked:true,pairMode:'tonal'},drawing:{top:'#ff9f00',bottom:'#000000',linked:false,pairMode:'tonal'}};
const drawing = new Image();
drawing.src = 'assets/drawing-mask.png';
drawing.onload = () => render();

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
function paint(target,width,height) {
  target.width=width;target.height=height;
  const ctx=target.getContext('2d');
  ctx.fillStyle=topInput.value;ctx.fillRect(0,0,width,height);
  if(style==='drawing'){
    if(drawing.complete && drawing.naturalWidth){
      const layer=document.createElement('canvas');layer.width=drawing.naturalWidth;layer.height=drawing.naturalHeight;
      const lx=layer.getContext('2d');lx.drawImage(drawing,0,0);
      lx.globalCompositeOperation='source-in';lx.fillStyle=bottomInput.value;lx.fillRect(0,0,layer.width,layer.height);
      const scale=Math.min(width/layer.width,height/layer.height);
      const w=layer.width*scale,h=layer.height*scale;
      ctx.drawImage(layer,(width-w)/2,height-h,w,h);
    }
    return;
  }
  ctx.fillStyle=bottomInput.value;
  if(BACKGROUNDS[style].draw){
    ctx.save();BACKGROUNDS[style].draw(ctx,width,height,Math.min(width,height));ctx.restore();return;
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
  document.body.style.backgroundColor=topInput.value;
  paint(canvas,previewWidth,previewHeight);
}
function persist(){
  palettes[style]={top:topInput.value,bottom:bottomInput.value,linked,pairMode};
  try{localStorage.setItem('dve-boje',JSON.stringify({top:topInput.value,bottom:bottomInput.value,linked,pairMode,style,palettes}));}catch{}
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
  if(!Object.hasOwn(BACKGROUNDS,next))return;
  palettes[style]={top:topInput.value,bottom:bottomInput.value,linked,pairMode};
  if(keepColors||!Object.hasOwn(palettes,next))palettes[next]={...palettes[style]};
  style=next;topInput.value=palettes[style].top;bottomInput.value=palettes[style].bottom;linked=palettes[style].linked;pairMode=palettes[style].pairMode;
  updateMode();render();persist();
}
backgroundSelect.addEventListener('change',event=>selectStyle(event.target.value));
document.getElementById('randomShape').addEventListener('click',()=>{
  const choices=Object.keys(BACKGROUNDS).filter(key=>key!==style);
  selectStyle(choices[Math.floor(Math.random()*choices.length)],true);
  setClean(true);
});
document.getElementById('randomColors').addEventListener('click',()=>{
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
  render();persist();setClean(true);
});
topInput.addEventListener('click',()=>openPicker(topInput));
bottomInput.addEventListener('click',()=>openPicker(bottomInput));
linkButton.addEventListener('click',()=>{linked=!linked;syncColors(topInput);updateMode();render();persist();});
document.getElementById('colorMode').addEventListener('change',event=>{
  linked=event.target.value!=='independent';
  if(linked)pairMode=event.target.value;
  syncColors(topInput);updateMode();render();persist();
});
function setClean(clean){document.body.classList.toggle('clean',clean);document.getElementById('show').hidden=!clean;}
document.getElementById('hide').addEventListener('click',()=>setClean(true));
document.getElementById('show').addEventListener('click',()=>setClean(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!picker.open)setClean(false);});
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
  activeColor=color;originalColors={top:topInput.value,bottom:bottomInput.value};
  hsv=hexToHsv(color.value);
  document.getElementById('pickerTitle').textContent=document.getElementById(color===topInput?'topLabel':'bottomLabel').textContent;
  updatePicker();picker.showModal();
}
function closePicker(save=false){
  if(!activeColor)return;
  if(save){
    if(!/^#[0-9a-f]{6}$/i.test(hexInput.value)){hexInput.setCustomValidity('Unesi HEX boju, na primer #FF9F00.');hexInput.reportValidity();return;}
    persist();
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
updateMode();render();
