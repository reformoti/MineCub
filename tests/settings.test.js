'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {game}=require('./helpers.js');

const sizes=name=>game.match(new RegExp('const '+name+'=\\[([0-9,]+)\\]'))[1].split(',').map(Number);

test('the frame limiter offers 30, 60, 90, 120 and 240 frames per second',()=>{
  assert.deepEqual(sizes('FPS_SIZES'),[30,60,90,120,240]);
  assert.match(game,/let fpsCap=240,fpsInterval=1000\/240/);
});

test('saved performance values are validated before they are used',()=>{
  assert.match(game,/const n=Number\(localStorage\.getItem\('bw_fps'\)\);if\(FPS_SIZES\.includes\(n\)\)\{fpsCap=n;fpsInterval=1000\/n\}/);
  assert.match(game,/const n=Number\(localStorage\.getItem\('bw_radius'\)\);if\(RADIUS_SIZES\.includes\(n\)\)viewRadius=n/);
  assert.match(game,/shadowsOn=localStorage\.getItem\('bw_shadows'\)!=='off'/);
});

test('changing the cap updates the interval and persists the choice',()=>{
  const setter=/function setFpsCap\(size\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(setter,/if\(!FPS_SIZES\.includes\(size\)\)return;/);
  assert.match(setter,/fpsCap=size;fpsInterval=1000\/size;/);
  assert.match(setter,/localStorage\.setItem\('bw_fps',String\(size\)\)/);
});

test('the render loop skips work until the cap interval has passed',()=>{
  const frame=/function frame\(now\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.ok(frame.indexOf('if(now-last<fpsInterval-1)return;')<frame.indexOf('const dt='),
    'the guard must run before any simulation step');
  assert.match(frame,/fpsFrames\+\+;fpsClock\+=Math\.min\(\.5,\(now-last\)\/1000\)/);
  assert.ok(frame.indexOf('last=now;')>frame.indexOf('fpsClock+='),'only rendered frames move the clock');
});

test('the HUD reports rendered frames against the chosen cap',()=>{
  assert.match(game,/\$\('fps'\)\.textContent=fpsLive\+'\/'\+fpsCap\+' FPS'/);
});

test('view distance reaches the fog and the chunk stream',()=>{
  const setter=/function setViewRadius\(size\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(setter,/scene\.fog\.far=45\+size\*29/);
  assert.match(setter,/streamCX=streamCZ=NaN;syncStream\(player\.x,player\.z,true\)/);
  assert.match(game,/scene\.fog=new THREE\.Fog\(0xc1d3c1,34,45\+viewRadius\*29\)/);
});

test('shadows can be switched off and stay off after a reload',()=>{
  const setter=/function setShadows\(on\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(setter,/renderer\.shadowMap\.enabled=shadowsOn/);
  assert.match(setter,/renderer\.shadowMap\.needsUpdate=true/);
  assert.match(setter,/localStorage\.setItem\('bw_shadows',shadowsOn\?'on':'off'\)/);
  assert.match(game,/renderer\.shadowMap\.enabled=shadowsOn;\n?\s*renderer\.shadowMap\.type/);
});

test('the settings sheet builds one control per option and applies it on click',()=>{
  assert.match(game,/FPS_SIZES\.map\(n=>'<button type="button" data-fps="/);
  assert.match(game,/RADIUS_SIZES\.map\(n=>'<button type="button" data-radius="/);
  assert.match(game,/data-shadow="on">Увімкнено<\/button><button data-shadow="off">Вимкнено/);
  assert.match(game,/document\.querySelectorAll\('\[data-fps\]'\)\.forEach\(b=>b\.onclick=\(\)=>\{setFpsCap\(Number\(b\.dataset\.fps\)\);refresh\(\)\}\)/);
  assert.match(game,/document\.querySelectorAll\('\[data-radius\]'\)\.forEach\(b=>b\.onclick=\(\)=>\{setViewRadius\(Number\(b\.dataset\.radius\)\);refresh\(\)\}\)/);
  assert.match(game,/document\.querySelectorAll\('\[data-shadow\]'\)\.forEach\(b=>b\.onclick=\(\)=>\{setShadows\(b\.dataset\.shadow==='on'\);refresh\(\)\}\)/);
});
