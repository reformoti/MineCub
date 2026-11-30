'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {game,html}=require('./helpers.js');

test('the bedroll collides with the shape it is drawn with',()=>{
  const model=/registerModel\(67,\[part\(([^)]*)\)\]\)/.exec(game);
  assert.ok(model,'the bedroll (block 67) must register collision boxes instead of a full voxel');
  const [,args]=model;
  const y=Number(args.split(',')[1]);
  assert.ok(y<0,'a bed is a low slab, so its box has to sit below the block centre (got '+y+')');
});

test('the assembler can craft through alternative recipes and rolls a failed plan back',()=>{
  const plan=/function planCraft\(g,recipeKeyText,qty\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(plan,/pending=new Set\(\),journal=\[\]/,'every stock change is journaled');
  assert.match(plan,/function undo\(from,stepsBefore\)/);
  assert.match(plan,/const subs=\[\.\.\.known\]\.map\(k=>recipeLookup\.get\(k\)\)/,'sub-recipes are searched for a missing part');
  assert.match(plan,/for\(const sub of subs\)if\(produce\(sub,Math\.ceil\(amount\/sub\.n\)\)\)return consume\(token,amount\)/);
  assert.match(plan,/pending\.has\(rc\.index\)/,'a recipe cannot recurse into itself');
  assert.match(plan,/steps\+batches>192/,'a plan is bounded so the search cannot stall the tick');
  assert.match(plan,/pending\.delete\(rc\.index\);undo\(from,stepsBefore\);return false/);
});

test('the map hides unexplored chunks and keeps up to eight markers',()=>{
  const map=/function frontierMap\(\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(map,/visited\.has\(chunkId\(Math\.floor\(ax\/16\),Math\.floor\(az\/16\)\)\)/);
  assert.match(map,/#0d1a16d8/,'unexplored cells are painted with the fog colour');
  assert.match(map,/state\.markers\.length>=8/,'the marker list is capped');
  assert.match(map,/c\.oncontextmenu=/,'right click removes a marker');
  assert.match(map,/for\(const m of state\.markers\)diamond\(m,player,false\)/);
  assert.match(map,/state\.waypoint=state\.markers\[i\]/,'clicking a marker aims the compass');
  assert.match(game,/visited\.add\(id\);/,'loading a chunk marks it explored');
  assert.match(game,/dirtyChunks\.clear\(\);visited\.clear\(\)/,'a new world starts unexplored');
});

test('world lists escape stored names because the sheets are built with innerHTML',()=>{
  assert.match(game,/const htmlSafe=text=>String\(text\)\.replace\(/);
  assert.match(game,/<b>'\+htmlSafe\(worldTitle\(w\)\)\+'<\/b>/);
  assert.match(game,/data-wid="'\+htmlSafe\(w\.id\)\+'"/);
  assert.match(game,/<b>'\+htmlSafe\(worldName\)\+'<\/b>/);
});

test('the worlds panel is reachable from the menu and offers copy, open, rename and delete',()=>{
  assert.match(html,/<button id="worlds">/);
  assert.match(game,/\$\('worlds'\)\.onclick=openWorlds/);
  for(const action of ['copy','open','delete','rename'])
    assert.match(game,new RegExp("action==='"+action+"'"),'the '+action+' action must be wired');
  assert.match(game,/snapshotWorld\('backup:'\+Date\.now\(\)/);
  assert.match(game,/readWorld\('copy:'\+name\)/,'an existing copy is found before it is overwritten');
});

test('the active world survives reloads and keeps its own name',()=>{
  assert.match(game,/startWorld\(seed\)\{[\s\S]*?worldName='Світ '\+seed/);
  assert.match(game,/worldName=next\.name\|\|\('Світ '\+next\.seed\)/);
  assert.match(game,/worldName='Імпортований світ'/);
});

test('Ctrl gallops every mount without a per-species switch',()=>{
  assert.match(game,/const galloping=\(\)=>!!ride&&\(keys\.has\('ControlLeft'\)\|\|keys\.has\('ControlRight'\)\)/,
    'the gallop flag must depend only on riding and the key, never on SPECIES');
  const drive=/function driveMount\(dt\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(drive,/const gallop=galloping\(\)/);
  assert.match(drive,/\*\(gallop\?\(fly\?1\.42:1\.55\):1\)/,'ground mounts gallop harder than fliers');
  assert.match(drive,/const a=ride;if\(!a\)return;const d=SPECIES\[a\.species\],fly=airborneSpecies\.has\(a\.species\)/);
});

test('galloping shows up in the legs, the hooves and the lens',()=>{
  assert.match(game,/Math\.sin\(a\.phase\*\(galloping\(\)\?9\.6:7\)\)/,'the ridden animal strides faster');
  assert.match(game,/footDistance>\(ride\?\(galloping\(\)\?1\.02:1\.42\):1\.9\)/,'hoof steps come thicker at a gallop');
  const camera=/function updateCamera\(\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(camera,/const kick=galloping\(\)\?4:0/);
  assert.match(camera,/camera\.fov\+=\(kick-\(camera\.fov-70\)\)\*\.12;camera\.updateProjectionMatrix\(\)/,'the lens eases back to 70');
});

test('the gallop is announced on the mount and documented in the help sheet',()=>{
  assert.match(game,/notify\(SPECIES\[a\.species\]\.name\+' · Ctrl — галоп · G — злізти'\)/);
  assert.match(game,/label=SPECIES\[ride\.species\]\.name\+' · G — злізти · Ctrl — галоп'/);
  assert.match(game,/\['Ctrl','Галоп верхи · спочатку W, потім Ctrl'\]/);
  assert.match(html,/data-move="ControlLeft" id="rideGallop"/,'touch players need a gallop button too');
  assert.match(game,/\$\('rideGallop'\)\.hidden=!coarse\|\|!ride;/);
});
