const canvas = document.getElementById('wallpaper');
const topInput = document.getElementById('top');
const bottomInput = document.getElementById('bottom');
const linkButton = document.getElementById('link');
let linked = true;
let style = 'curve';
const palettes = {curve:{top:'#002d30',bottom:'#327e81',linked:true},drawing:{top:'#ff9f00',bottom:'#000000',linked:false}};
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
  ctx.beginPath();ctx.moveTo(0,height*.364);
  ctx.bezierCurveTo(width*.32,height*.397,width*.73,height*.513,width,height*.663);
  ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
  // Fine paper grain keeps the flat colors close to the supplied references.
  const grain=document.createElement('canvas');grain.width=160;grain.height=160;
  const gx=grain.getContext('2d'),data=gx.createImageData(160,160);
  let seed=42;
  for(let i=0;i<data.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=seed>>>24;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=9;}
  gx.putImageData(data,0,0);ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,width,height);
}
function render(){
  document.getElementById('topHex').textContent=topInput.value.toUpperCase();
  document.getElementById('bottomHex').textContent=bottomInput.value.toUpperCase();
  paint(canvas,Math.round(innerWidth*devicePixelRatio),Math.round(innerHeight*devicePixelRatio));
  palettes[style]={top:topInput.value,bottom:bottomInput.value,linked};
  try{localStorage.setItem('dve-boje',JSON.stringify({top:topInput.value,bottom:bottomInput.value,linked,style,palettes}));}catch{}
}
function updateMode(){
  document.getElementById('curveStyle').setAttribute('aria-pressed',String(style==='curve'));
  document.getElementById('drawingStyle').setAttribute('aria-pressed',String(style==='drawing'));
  const labels=style==='curve'?['Gornja','Donja']:['Podloga','Crtež'];
  document.getElementById('topLabel').textContent=labels[0];document.getElementById('bottomLabel').textContent=labels[1];
  topInput.setAttribute('aria-label',labels[0]);bottomInput.setAttribute('aria-label',labels[1]);
  canvas.setAttribute('aria-label',style==='curve'?'Pozadina sa dve boje i zakrivljenim prelazom':'Pozadina sa organskim crtežom');
  linkButton.setAttribute('aria-pressed',String(linked));
  linkButton.setAttribute('aria-label',linked?'Razdvoji boje':'Poveži komplementarne boje');
  linkButton.title=linked?'Razdvoji boje za nezavisan izbor':'Poveži komplementarne boje';
  document.getElementById('mode').textContent=linked?'Povezane boje':'Nezavisne boje';
}
function selectStyle(next){
  palettes[style]={top:topInput.value,bottom:bottomInput.value,linked};
  style=next;topInput.value=palettes[style].top;bottomInput.value=palettes[style].bottom;linked=palettes[style].linked;
  updateMode();render();
}
document.getElementById('curveStyle').addEventListener('click',()=>selectStyle('curve'));
document.getElementById('drawingStyle').addEventListener('click',()=>selectStyle('drawing'));
topInput.addEventListener('input',()=>{if(linked)complement(topInput,bottomInput);render();});
bottomInput.addEventListener('input',()=>{if(linked)complement(bottomInput,topInput);render();});
linkButton.addEventListener('click',()=>{linked=!linked;if(linked)complement(topInput,bottomInput);updateMode();render();});
function setClean(clean){document.body.classList.toggle('clean',clean);document.getElementById('show').hidden=!clean;}
document.getElementById('hide').addEventListener('click',()=>setClean(true));
document.getElementById('show').addEventListener('click',()=>setClean(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')setClean(false);});
document.getElementById('download').addEventListener('click',()=>{
  if(style==='drawing'&&!drawing.naturalWidth)return;
  const output=document.createElement('canvas');paint(output,1440,style==='drawing'?Math.round(1440*1280/591):2560);
  output.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`dve-boje-${topInput.value.slice(1)}-${bottomInput.value.slice(1)}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
});
try{const saved=JSON.parse(localStorage.getItem('dve-boje'));if(saved&&/^#[0-9a-f]{6}$/i.test(saved.top)&&/^#[0-9a-f]{6}$/i.test(saved.bottom)){topInput.value=saved.top;bottomInput.value=saved.bottom;linked=saved.linked!==false;style=saved.style==='drawing'?'drawing':'curve';for(const key of ['curve','drawing']){const p=saved.palettes?.[key];if(p&&/^#[0-9a-f]{6}$/i.test(p.top)&&/^#[0-9a-f]{6}$/i.test(p.bottom))palettes[key]={top:p.top,bottom:p.bottom,linked:p.linked!==false};}}}catch{}
window.addEventListener('resize',render);
updateMode();render();
