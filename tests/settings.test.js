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
  assert.match(game,/document\.querySelectorAll\('\[data-shader\]'\)\.forEach\(b=>b\.onclick=\(\)=>\{setShaderMode\(b\.dataset\.shader\);refresh\(\)\}\)/);
});

test('shader presets are validated, persisted and never applied to the software renderer',()=>{
  assert.match(game,/SHADER_MODES=\['off','soft','vivid'\]/);
  assert.match(game,/const v=localStorage\.getItem\('bw_shader'\);if\(SHADER_MODES\.includes\(v\)\)shaderMode=v/);
  const setter=/function setShaderMode\(mode\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(setter,/if\(!SHADER_MODES\.includes\(mode\)\|\|mode===shaderMode\|\|renderer\.software\)return;/);
  assert.match(setter,/localStorage\.setItem\('bw_shader',mode\)/);
  assert.match(setter,/sceneTarget\.dispose\(\);sceneTarget=glowA=glowB=null/,'switching off must free the buffers');
  assert.match(game,/\$\('shaderReadout'\)\.textContent=noGL\?'потрібен WebGL':SHADER_LABELS\[shaderMode\]/);
});

test('only the composite pass turns the linear buffer into screen colour',()=>{
  const grade=/const gradeMaterial=new THREE\.ShaderMaterial\(\{[\s\S]*?\n\}\);/.exec(game)[0];
  assert.match(grade,/#include <colorspace_fragment>/,'three hands render targets linear data, so the last pass encodes');
  assert.match(grade,/vec3 aces\(vec3 x\)/,'tone mapping keeps the sky from clipping');
  for(const name of ['brightMaterial','blurMaterial']){
    const pass=new RegExp('const '+name+'=new THREE\\.ShaderMaterial\\(\\{[\\s\\S]*?\\n\\}\\);').exec(game)[0];
    assert.ok(!pass.includes('colorspace_fragment'),name+' has to stay in the working space');
  }
});

test('the post pipeline runs through paintWorld and skips the canvas fallback',()=>{
  const paint=/function paintWorld\(dt\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.equal(paint.indexOf("if(renderer.software||shaderMode==='off')"),paint.indexOf('if(renderer.software'),
    'the plain path must be the first thing paintWorld checks');
  assert.match(paint,/renderer\.setRenderTarget\(sceneTarget\);renderer\.clear\(\);renderer\.render\(scene,camera\)/);
  assert.match(paint,/renderer\.setRenderTarget\(null\);renderer\.render\(postScene,postCam\)/);
  const frame=/function frame\(now\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(frame,/lightWorld\(\);paintWorld\(dt\);/);
  assert.ok(!frame.includes('renderer.render(scene,camera)'),'the world is drawn in exactly one place');
});

test('render targets follow the drawing buffer so pixel ratio changes resize them',()=>{
  const sizing=/function sizePost\(\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(sizing,/renderer\.getDrawingBufferSize\(postSize\)/);
  assert.match(sizing,/if\(sceneTarget&&sceneTarget\.width===w&&sceneTarget\.height===h\)return;/);
  assert.match(sizing,/if\(sceneTarget\)\{sceneTarget\.dispose\(\);glowA\.dispose\(\);glowB\.dispose\(\)\}/);
  assert.match(game,/const type=floatTargets\?THREE\.HalfFloatType:THREE\.UnsignedByteType/,'8-bit fallback stays drawable');
});
