'use strict';
// The original AppleIQ visuals run in their own document so MineCub can pause its renderer.
(()=>{
  const select=s=>document.querySelector(s);
  const room=select('#bad-room'), context=room.getContext('2d');
  const apples=select('#bad-apples'), video=select('#bad-outro'), layer=select('.bad-scene-layer');
  const shade=select('.bad-shade'), hero=select('.bad-hero'), red=select('.bad-glitch-red'), cyan=select('.bad-glitch-cyan');
  const iq=select('.bad-iq'), score=select('#bad-iq-value'), caption=select('.bad-caption'), menu=select('.apple-ending-menu');
  const track=new Audio('music/mp(3).mp3'), menuTrack=new Audio('../MS/AppM.mp3');
  const muted=new URLSearchParams(location.search).has('muted');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {frame,distortion,outro}=window.AppleBadEnd;
  const fruit=window.AppleFruit.create(apples);
  const progress=window.AppleProgression.normalise({iq:160,qualityLevel:42,appleCount:9,directions:['clockwise','diagonal'],direction:'diagonal',potential:0,rainbow:true,cinematic:true});
  const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  let phase='classroom',clock=0,last=performance.now(),videoStarted=0,hasTrack=false;
  track.volume=.72;track.muted=muted;
  menuTrack.volume=.72;menuTrack.loop=true;
  track.play().then(()=>{hasTrack=true},()=>{});
  function showMenu(){
    if(phase==='menu')return;
    if(phase==='classroom')fruit.dispose();
    phase='menu';track.pause();video.pause();video.hidden=true;layer.hidden=true;
    menu.hidden=false;menu.querySelector('[data-action="return"]').focus();
    if(!muted)menuTrack.play().catch(()=>{});
  }
  function startVideo(now){
    phase='video';videoStarted=now;fruit.dispose();
    layer.hidden=true;video.hidden=false;
    if(Number.isFinite(video.duration))video.playbackRate=Math.max(.25,Math.min(4,video.duration/7));
    video.play().catch(showMenu);
  }
  video.addEventListener('ended',showMenu);
  video.addEventListener('error',()=>{if(phase==='video')showMenu()});
  menu.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(button)parent.postMessage('minecub-apple-'+button.dataset.action,'*');
    else if(!muted&&menuTrack.paused)menuTrack.play().catch(()=>{});
  });
  function render(now){
    if(phase==='menu')return;
    requestAnimationFrame(render);
    if(phase==='video'){
      if(!document.hidden&&now-videoStarted>10000)showMenu();
      return;
    }
    if(document.hidden){last=now;return}
    if(now-last<1000/30-1)return;
    clock+=(now-last)/1000;last=now;
    const duration=Number.isFinite(track.duration)&&track.duration>0?track.duration:31;
    const time=hasTrack&&track.currentTime>0?track.currentTime:clock;
    const ending=outro(time,duration);
    if(ending.showVideo||track.ended){startVideo(now);return}
    const scene=frame(clock),glitch=distortion(clock,reduced);
    window.drawAppleClassroom(context,room,clock,scene);
    shade.style.opacity=scene.shade;hero.style.opacity=scene.hero;apples.style.opacity=scene.apples;
    const pose=`translate(calc(-50% + ${glitch.x}px),${glitch.y}px) rotate(${glitch.angle}deg) scale(${glitch.scaleX},${glitch.scaleY}) skewX(${glitch.skew}deg)`;
    hero.style.transform=pose;
    red.style.transform=pose+` translateX(${6*glitch.glitch}px)`;
    cyan.style.transform=pose+` translateX(${-7*glitch.glitch}px)`;
    red.style.opacity=scene.hero*glitch.glitch*.6;cyan.style.opacity=scene.hero*glitch.glitch*.5;
    if(score.textContent!==String(scene.iq))score.textContent=scene.iq;
    iq.style.opacity=1-ease(clock-22);
    caption.style.opacity=1-ease((clock-14)/2);
    if(caption.textContent!==scene.reaction)caption.textContent=scene.reaction;
    layer.style.opacity=1-ending.fade;
    const trip=reduced?0:ease((clock-3)/4);
    if(trip){
      layer.style.filter=`url(#bad-trip) hue-rotate(${Math.sin(clock*.35)*24*trip}deg) saturate(${1+trip*.45})`;
      layer.style.transform=`scale(${1+trip*(.025+Math.sin(clock*.9)*.012)}) rotate(${Math.sin(clock*.55)*.35*trip}deg)`;
    }
    if(scene.apples>0)fruit.draw({...progress,badOrbitAngle:clock*.9},clock*9,now);
  }
  requestAnimationFrame(render);
})();
