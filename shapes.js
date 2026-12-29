// Each composition uses two solid colors and scales with the canvas.
const BACKGROUNDS = {
  curve: {name:'Krivina'},
  drawing: {name:'Crtež'},
  arch: {name:'Luk',draw(c,w,h,d){
    const x=w*.17,y=h*.36,bw=w*.66,r=Math.min(bw/2,h*.24);
    c.beginPath();c.moveTo(x,h);c.lineTo(x,y+r);
    c.bezierCurveTo(x,y-r*.33,x+bw,y-r*.33,x+bw,y+r);
    c.lineTo(x+bw,h);c.closePath();c.fill();
  }},
  wave: {name:'Talas',draw(c,w,h){
    c.beginPath();c.moveTo(0,h*.61);
    c.bezierCurveTo(w*.35,h*.23,w*.57,h*.88,w,h*.46);
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
  }},
  circle: {name:'Krug',draw(c,w,h,d){
    c.beginPath();c.arc(w*.58,h*.48,d*.43,0,Math.PI*2);c.fill();
  }},
  semicircle: {name:'Polukrug',draw(c,w,h,d){
    c.beginPath();c.arc(0,h*.53,d*.91,-Math.PI/2,Math.PI/2);c.closePath();c.fill();
  }},
  diagonal: {name:'Dijagonala',draw(c,w,h){
    c.beginPath();c.moveTo(0,h*.3);c.lineTo(w,h*.7);c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
  }},
  hills: {name:'Brda',draw(c,w,h){
    c.beginPath();c.moveTo(0,h*.68);
    c.bezierCurveTo(w*.16,h*.23,w*.42,h*.23,w*.57,h*.64);
    c.bezierCurveTo(w*.75,h*.41,w*.89,h*.43,w,h*.53);
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
  }},
  dunes: {name:'Dine',draw(c,w,h){
    c.beginPath();c.moveTo(0,h*.43);
    c.bezierCurveTo(w*.4,h*.76,w*.66,h*.16,w,h*.37);
    c.lineTo(w,h*.52);c.bezierCurveTo(w*.64,h*.3,w*.36,h*.91,0,h*.61);
    c.closePath();c.fill();
    c.beginPath();c.moveTo(0,h*.88);c.bezierCurveTo(w*.46,h*.58,w*.75,h*.69,w,h*.8);
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
  }},
  horizon: {name:'Horizont',draw(c,w,h,d){
    c.fillRect(0,h*.57,w,h*.43);
    c.beginPath();c.arc(w*.5,h*.37,Math.min(d*.19,h*.14),0,Math.PI*2);c.fill();
  }},
  pillars: {name:'Stubovi',draw(c,w,h,d){
    const bw=d*.16,gap=d*.07,total=bw*3+gap*2;
    [.32,.46,.59].forEach((y,i)=>{
      c.beginPath();c.roundRect((w-total)/2+i*(bw+gap),h*y,bw,h*(.86-y),bw/2);c.fill();
    });
  }},
  steps: {name:'Stepenice',draw(c,w,h){
    c.beginPath();c.moveTo(0,h*.31);
    for(let i=1;i<=5;i++){c.lineTo(w*i/5,h*(.31+(i-1)*.1));c.lineTo(w*i/5,h*(.31+i*.1));}
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
  }},
  window: {name:'Prozor',draw(c,w,h,d,background){
    const bw=d*.66,bh=Math.min(h*.43,d*.98),x=(w-bw)/2,y=h*.3,t=d*.025;
    c.beginPath();c.roundRect(x,y,bw,bh,[bw/2,bw/2,0,0]);c.fill();
    c.save();c.fillStyle=background;
    c.beginPath();c.roundRect(x+t,y+t,bw-2*t,bh-2*t,[(bw-2*t)/2,(bw-2*t)/2,0,0]);c.fill();c.restore();
    c.fillRect(w/2-t/2,y+t,t,bh-t);c.fillRect(x,y+bh*.56,bw,t);
  }},
  portal: {name:'Portal',draw(c,w,h,d){
    c.strokeStyle=c.fillStyle;c.lineWidth=d*.018;c.lineCap='round';
    for(let i=0;i<4;i++){
      const r=d*(.34-i*.071),cy=h*.43,base=h*.78-i*d*.055;
      c.beginPath();c.moveTo(w/2-r,base);c.lineTo(w/2-r,cy);
      c.arc(w/2,cy,r,Math.PI,0);c.lineTo(w/2+r,base);c.stroke();
    }
  }},
  orbit: {name:'Orbita',draw(c,w,h,d){
    c.save();c.translate(w*.5,h*.48);c.rotate(-Math.PI*.23);
    c.strokeStyle=c.fillStyle;c.lineWidth=d*.014;
    c.beginPath();c.ellipse(0,0,d*.45,d*.18,0,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(0,0,d*.14,0,Math.PI*2);c.fill();
    c.beginPath();c.arc(d*.4,-d*.08,d*.045,0,Math.PI*2);c.fill();c.restore();
  }},
  leaf: {name:'List',draw(c,w,h,d,background){
    c.save();c.translate(w*.5,h*.48);c.rotate(Math.PI*.2);
    c.beginPath();c.moveTo(0,-d*.46);
    c.bezierCurveTo(d*.45,-d*.12,d*.39,d*.21,0,d*.46);
    c.bezierCurveTo(-d*.39,d*.21,-d*.45,-d*.12,0,-d*.46);c.fill();
    c.strokeStyle=background;c.lineWidth=d*.012;c.beginPath();c.moveTo(0,d*.4);c.lineTo(0,-d*.33);c.stroke();c.restore();
  }},
  balance: {name:'Ravnoteža',draw(c,w,h,d){
    c.beginPath();c.ellipse(w*.5,h*.65,d*.35,d*.13,-.07,0,Math.PI*2);c.fill();
    c.beginPath();c.ellipse(w*.53,h*.65-d*.23,d*.23,d*.1,.15,0,Math.PI*2);c.fill();
    c.beginPath();c.arc(w*.48,h*.65-d*.445,d*.115,0,Math.PI*2);c.fill();
  }},
  eclipse: {name:'Pomračenje',draw(c,w,h,d,background){
    const r=d*.35,x=w*.5,y=h*.46;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    c.save();c.fillStyle=background;
    c.beginPath();c.arc(x+r*.48,y-r*.23,r*.86,0,Math.PI*2);c.fill();c.restore();
  }},
  mosaic: {name:'Mozaik',draw(c,w,h,d){
    const side=d*.26,gap=d*.025,x=w*.5-side-gap/2,y=h*.44-side-gap/2;
    c.fillRect(x,y,side,side);c.fillRect(x+side+gap,y+side+gap,side,side);
    c.strokeStyle=c.fillStyle;c.lineWidth=d*.008;
    c.strokeRect(x+side+gap,y,side,side);c.strokeRect(x,y+side+gap,side,side);
  }},
  fan: {name:'Lepeza',draw(c,w,h,d){
    const x=w*.5,y=h*.58,r=d*.43,count=7,gap=.045;
    for(let i=0;i<count;i++){
      const start=Math.PI+i*Math.PI/count+gap/2,end=Math.PI+(i+1)*Math.PI/count-gap/2;
      c.beginPath();c.moveTo(x,y);c.arc(x,y,r,start,end);c.closePath();c.fill();
    }
  }}
};
