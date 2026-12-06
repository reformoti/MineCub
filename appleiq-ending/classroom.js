'use strict';
// Classroom and reactions from AppleIQ.
(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=v=>Math.min(1,Math.max(0,v));
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function fitCanvas(c,canvas){
    const {width,height}=canvas.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio||1,1,1280/width,720/height);
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    c.setTransform(dpr,0,0,dpr,0,0);
    c.fillStyle='#000';c.fillRect(0,0,width,height);
    return {width,height};
  }
  function shockedBubble(c,lines,x,y){
    const width=250,height=lines.length*27+22;rect(c,x-width/2,y-height,width,height,'#e4dacb',11);
    c.fillStyle='#e4dacb';c.beginPath();c.moveTo(x-10,y-2);c.lineTo(x+3,y+15);c.lineTo(x+15,y-2);c.fill();
    lines.forEach((s,i)=>text(c,s,x,y-height+31+i*27,18,'#302d34','center'));
  }
  function drawBadRoom(c,canvas,t,scene){
    const b=fitCanvas(c,canvas),fit=Math.min(b.width/1600,b.height/900);c.save();c.translate((b.width-1600*fit)/2,(b.height-900*fit)/2);c.scale(fit,fit);
    const pull=reduced?1:ease(t/3),zoom=mix(4.4,1,pull);c.translate(800,450);c.scale(zoom,zoom);c.translate(-mix(825,800,pull),-mix(380,450,pull));
    roomBase(c,false,t);monitor(c,660,290,330,190,scene.iq);
    const mood=t>=4?'shock':'neutral';person(c,210,765,t,{scale:.9,mood});person(c,395,745,t+.2,{scale:.94,mood});person(c,1170,745,t+.5,{scale:1.02,mood});person(c,1375,750,t+.8,{scale:.9,mood});
    if(scene.hero<1)person(c,818,765,t,{hero:true,seated:true,fade:1-scene.hero});
    if(t>=4)shockedBubble(c,['ВАУ!'],205,455);
    if(t>=6)shockedBubble(c,['ЯК У НЬОГО','ЦЕ ВИЙШЛО?!'],1190,395);
    if(t>=8)shockedBubble(c,['ВІН ЗАНАДТО','КРУТИЙ!'],1390,525);
    if(t>=10)shockedBubble(c,['Я ХОЧУ БУТИ','ЙОГО ДРУЖИНОЮ!'],420,510);
    c.restore();
  }

  function rect(c,x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  function line(c,x1,y1,x2,y2,color,width=5){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
  function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
  function text(c,s,x,y,size=20,color='#e0d6c5',align='left'){c.fillStyle=color;c.font=`${size}px Arial, sans-serif`;c.textAlign=align;c.fillText(s,x,y)}
  function bubble(c,s,x,y,t){const wobble=Math.sin(t*6)*3;rect(c,x-76,y-25+wobble,152,43,'#d5cabb',10);c.fillStyle='#d5cabb';c.beginPath();c.moveTo(x-8,y+15+wobble);c.lineTo(x+2,y+32+wobble);c.lineTo(x+14,y+15+wobble);c.fill();text(c,s,x,y+3+wobble,20,'#333139','center')}
  function monitor(c,x,y,w,h,iq,program=false){rect(c,x-10,y-10,w+20,h+25,'#111218',10);rect(c,x,y,w,h,'#181b22',3);rect(c,x+w*.47,y+h,w*.06,43,'#13151c',3);rect(c,x+w*.28,y+h+38,w*.44,10,'#101219',4);if(program){rect(c,x,y,w,27,'#252b35',2);text(c,'Apple=IQ',x+16,y+20,17,'#dddfe4');text(c,'Як підвищити IQ',x+20,y+60,21);line(c,x+20,y+76,x+w-20,y+76,'#3c4049',1);text(c,'1. Уяви яблуко.',x+20,y+106,18,'#b0b5bc');text(c,'2. Обертай його подумки.',x+20,y+136,17,'#b0b5bc')}else{text(c,'ТЕСТ ЗАВЕРШЕНО',x+w/2,y+43,18,'#858b95','center');text(c,String(iq),x+w/2,y+125,72,'#e1e3e7','center');text(c,'IQ',x+w/2,y+155,18,'#858b95','center')}}
  function person(c,x,y,t,{scale=1,mood='neutral',hero=false,walk=0,seated=false,fade=1,facing=1}={}){if(window.AppleCinema?.character)return window.AppleCinema.character(c,x,y,t,{scale,mood,kind:hero?'hero':'guest',variant:hero?0:Math.round(scale*100)%3,walk:!!walk,seated,fade,facing,reduced,shirt:hero?'#9b8157':undefined,skin:hero?'#d2ac90':undefined});c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha*=fade;const shock=mood==='shock',laugh=mood==='laugh',sad=mood==='sad',bounce=laugh?Math.sin(t*9)*4:walk?Math.abs(Math.sin(t*9))*4:0;c.translate(0,bounce);ellipse(c,0,3,45,10,'#00000030');const shirt=hero?'#887448':'#4e5961',pants=hero?'#303843':'#343740',skin=hero?'#cba988':'#ad9c90';const leg=walk?Math.sin(t*11)*24:0;
    if(seated){line(c,-18,-76,-42,-30,pants,22);line(c,-42,-30,-25,0,pants,18);line(c,20,-76,45,-35,pants,22);line(c,45,-35,48,0,pants,18)}else{line(c,-15,-78,-17+leg*.55,-41,pants,23);line(c,-17+leg*.55,-41,-19+leg,-5,pants,20);line(c,15,-78,20-leg*.55,-41,pants,23);line(c,20-leg*.55,-41,22-leg,-5,pants,20)}line(c,-24+leg,-1,-5+leg,-1,'#191c23',11);line(c,16-leg,-1,38-leg,-1,'#191c23',11);rect(c,-37,-158,74,95,shirt,22);line(c,0,-150,0,-85,hero?'#a08b5d':'#606b72',2);
    const arm=walk?Math.sin(t*11)*25:0;line(c,-28,-141,-50-arm,-97,shirt,18);line(c,28,-141,sad?33:48+arm,sad?-179:seated?-117:(laugh||shock)?-167:-98,shirt,18);ellipse(c,-50-arm,-94,9,10,skin);ellipse(c,sad?33:48+arm,sad?-179:seated?-117:(laugh||shock)?-167:-95,9,10,skin);rect(c,-12,-174,24,23,skin,6);const headY=sad?-195:-203;ellipse(c,0,headY,34,39,skin);c.fillStyle=hero?'#3c3029':'#363235';c.beginPath();c.ellipse(0,headY-15,35,26,Math.PI*.08,Math.PI,Math.PI*2);c.fill();rect(c,-35,headY-17,10,25,hero?'#3c3029':'#363235',4);rect(c,25,headY-17,10,22,hero?'#3c3029':'#363235',4);
    window.AppleCinema?.person(c,t,shirt,skin,headY);if(shock){ellipse(c,-12,headY,7,9,'#eee8de');ellipse(c,12,headY,7,9,'#eee8de');ellipse(c,-12,headY+1,2.5,4,'#332e2a');ellipse(c,12,headY+1,2.5,4,'#332e2a');ellipse(c,0,headY+18,8,11,'#473235')}else if(laugh){line(c,-19,headY-3,-9,headY-7,'#40322e',3);line(c,9,headY-7,19,headY-3,'#40322e',3);ellipse(c,0,headY+14,10,9,'#473235')}else{ellipse(c,-12,headY,2.3,3*(window.AppleCinema?.blink(t,x*.001)||1),'#3e302e');ellipse(c,12,headY,2.3,3*(window.AppleCinema?.blink(t,x*.001)||1),'#3e302e');line(c,-7,headY+17,0,headY+(mood==='smile'?21:sad?14:17),'#745348',2);line(c,0,headY+(mood==='smile'?21:sad?14:17),7,headY+(sad?12:17),'#745348',2)}if(sad){const tear=(t*32)%20;ellipse(c,-13,headY+9+tear,2.2,5,'#8baab8');ellipse(c,13,headY+15+tear,2.2,5,'#8baab8')}c.restore()}
  function roomBase(c,bedroom=false,t=0,hour=bedroom?21:11){if(window.AppleSceneArt){window.AppleSceneArt.room(c,{bedroom,t,hour,reduced});return}const light=window.AppleCinema?.lightAt(hour);rect(c,0,0,1600,900,light?.wall||(bedroom?'#242632':'#303039'));rect(c,0,0,1600,120,light?.wall||(bedroom?'#1e202a':'#292930'));rect(c,0,0,1600,120,'#00000020');rect(c,0,680,1600,220,light?.floor||(bedroom?'#1b1d25':'#24242b'));line(c,0,680,1600,680,'#3e3e48',3);for(let i=0;i<8;i++)line(c,800+(i-4)*280,900,800+(i-4)*180,680,'#ffffff04',2);window.AppleCinema?.roomBackdrop(c,bedroom,t);if(bedroom){rect(c,995,160,340,270,'#141923',8);window.AppleCinema?.windowLight(c,1007,172,316,246,hour,t,reduced);if(light)window.AppleCinema.lightSpill(c,light,1007,172,316,246);rect(c,975,145,25,310,'#3f3c47',4);rect(c,1330,145,25,310,'#3f3c47',4);rect(c,30,250,155,430,'#13151d',4);rect(c,46,268,120,405,'#403d43',4);rect(c,1060,620,440,130,'#3e3c47',12);rect(c,1050,592,455,67,'#646374',15);rect(c,1070,600,100,44,'#a19a9c',12);rect(c,1180,609,310,72,'#4c5260',7);rect(c,1487,528,20,224,'#33343f',4);rect(c,1005,700,24,80,'#2b2933',3);rect(c,220,545,525,26,'#726052',5);rect(c,244,568,17,155,'#403936');rect(c,698,568,17,155,'#403936');rect(c,442,691,137,17,'#333a46',6);rect(c,459,570,103,130,'#383f4b',12);line(c,485,703,485,750,'#222833',9);line(c,545,703,545,750,'#222833',9);rect(c,250,503,35,42,'#393942',5)}else{rect(c,1405,244,146,437,'#16171f',4);rect(c,1420,258,118,415,'#49424a',4);ellipse(c,1518,470,5,5,'#9a8a68');rect(c,190,170,220,180,'#3f4049',5);rect(c,205,185,190,150,'#292d37',2);text(c,'IQ',300,276,48,'#656976','center');rect(c,590,515,520,29,'#766457',6);rect(c,615,542,19,164,'#413c3a');rect(c,1065,542,19,164,'#413c3a');rect(c,755,676,134,18,'#3b424d',5);rect(c,767,564,107,121,'#424b56',15);line(c,784,691,778,742,'#222833',10);line(c,862,691,868,742,'#222833',10);rect(c,704,504,222,11,'#33363f',4);rect(c,995,473,25,42,'#6b625d',5)}
    if(!bedroom){rect(c,12,162,141,226,'#343c44',5);window.AppleCinema?.windowLight(c,20,170,125,210,hour,t,reduced);if(light)window.AppleCinema.lightSpill(c,light,20,170,125,210)}window.AppleCinema?.room(c,bedroom?'bedroom':'school',t,reduced);ellipse(c,800,86,190,17,'#383941');rect(c,690,83,220,8,'#a6a092',4)
  }

  window.drawAppleClassroom=drawBadRoom;
})();
