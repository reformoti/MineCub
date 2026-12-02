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
  assert.match(game,/notify\(SPECIES\[a\.species\]\.name\+' · Ctrl — галоп · G — злізти'\+/);
  assert.match(game,/label=SPECIES\[ride\.species\]\.name\+' · G — злізти · Ctrl — галоп'/);
  assert.match(game,/\['Ctrl','Галоп верхи · спочатку W, потім Ctrl'\]/);
  assert.match(html,/data-move="ControlLeft" id="rideGallop"/,'touch players need a gallop button too');
  assert.match(game,/\$\('rideGallop'\)\.hidden=!coarse\|\|!ride;/);
});

test('the whip is a crafted tool of two grass fibers and one wool',()=>{
  assert.match(game,/\[397,'Плеть','whip','melee',1,120\]/);
  assert.match(game,/addRecipe\(397,\[\[37,37\],\[259,0\]\],1,'hand'\)/,'two fibers over one wool, by hand');
  assert.match(game,/const WHIP=397,WHIP_CALMS=10,WHIP_BOOMS=3,WHIP_GAP=7,WHIP_CHIP=\.01,WHIP_PUSH=\.06/,'a lash chips and barely nudges');
  assert.match(game,/const addRecipe=\(out,p,n=1,station='bench'\)/);
  assert.match(game,/397:'ЛКМ по зомбі — удар плеттю: ледь щипле й відкидає\./,'the book has to explain the lash');
});

test('ten lashes in a row calm a zombie and every other blow resets them',()=>{
  const lash=/function lashWithWhip\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(lash,/hitAnimal\(a,WHIP_CHIP,false,WHIP_PUSH,true\)/,'the soothe flag keeps the lash off the counter');
  assert.match(lash,/if\(a\.hp<=0\)return;/,'a fell creature never counts toward anything');
  assert.match(lash,/const boom=a\.species==='elephant',need=boom\?WHIP_BOOMS:WHIP_CALMS,stamp=boom\?'boom':'whip'/);
  assert.match(lash,/if\(!boom&&!isZombie\(a\.species\)\)return/,'other creatures only get stung');
  assert.match(lash,/a\[stamp\]=state\.elapsed-\(a\[stamp\+'At'\]\|\|-99\)>WHIP_GAP\?1:\(a\[stamp\]\|\|0\)\+1/,'a pause restarts the count');
  assert.match(lash,/if\(a\[stamp\]<need\)\{notify\(/);
  assert.match(lash,/wearTool\(selectedItem\(\)\)/);
  assert.match(lash,/boom\?detonateElephant\(a\):calmZombie\(a\)/);
  const calm=/function calmZombie\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(calm,/a\.species='kindWalker'/);
  assert.match(calm,/Object\.assign\(a,modelAnimal\('kindWalker',look,false,0\)\)/,'the calm walker needs her own rig');
  assert.match(calm,/Math\.min\(walkerOutfits\.length-1,Math\.floor\(noise\(/,'the outfit index stays inside the wardrobe');
  assert.match(calm,/delete a\.dayExit/,'a calmed zombie must not leave with the dawn');
  assert.match(calm,/setWalkerOrder\(a,'wander'\);rememberWalker\(a\)/,'she is remembered so she survives the chunk stream');
  assert.match(calm,/markGoal\('whip'\)/);
  assert.match(game,/function hitAnimal\(a,amount,frost=false,push=0,soothe=false\)/);
  assert.match(game,/a\.hp-=amount;a\.flash=\.16;a\.panic=4;if\(!soothe\)\{a\.whip=0;a\.boom=0\}/,'a weapon blow breaks both streaks');
  assert.match(game,/if\(attacker\?\.whip\)attacker\.whip=0;if\(attacker\?\.boom\)attacker\.boom=0/,'being struck back breaks both streaks');
  const primary=/function primaryAction\(\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(primary,/aimedCreature\(id===53\?3\.8:id===WHIP\?4\.3:3\.1\)/,'a lash reaches further than a sword');
  assert.match(primary,/if\(id===WHIP\)\{lashWithWhip\(a\);return true\}/);
});

test('each lash sounds through voice/a.mp3 and swings its own lash model',()=>{
  const lash=/function lashWithWhip\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(lash,/gameClip\('a',\.9,\(\)=>soundFX\('lash'\)\)/,'voice/a.mp3 with the synth crack as its stand-in');
  assert.ok(lash.indexOf('if(!a)return;')<lash.indexOf("gameClip('a'"),'a swing through the air stays quiet');
  assert.match(game,/const clip=new window\.Audio\('voice\/'\+name\+'\.mp3'\)/);
  assert.match(game,/lash:\[920,120,\.07,'square'\]/);
  assert.match(game,/if\(item\.art==='whip'\)return whipModel\(\)/);
  const pose=/function poseWhip\(group,sweep\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(pose,/Math\.sin\(clamp\(sweep\/\.62,0,1\)\*Math\.PI\)/,'the lash snaps out mid-swing and coils back');
  assert.match(pose,/group\.userData\.lash;if\(!lash\)return;/);
  const held=/function renderHeld\(dt\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(held,/const arc=Math\.sin\(swing\*Math\.PI\),lash=id===WHIP/);
  assert.match(held,/\(lash\?1\.15:\.4\)\*arc/,'the arm swings wider with a whip');
  assert.match(held,/if\(lash\)poseWhip\(handModels\.get\(id\),1-swing\)/);
});

test('the lash is documented and journalled',()=>{
  assert.match(game,/\['ЛКМ · плеть','10 ударів поспіль по зомбі — стане мандрівницею'\]/);
  assert.match(game,/\['whip','Заспокоїти зомбі плеттю',397,/);
  assert.match(game,/'Плеть для зомбі'/);
  assert.match(game,/creature\.whip\?' · плеть '\+creature\.whip\+'\/'\+WHIP_CALMS:/,'the target shows how many lashes are left');
});

test('a mounted crumb under half a block fires eye lasers on held L',()=>{
  assert.match(game,/const LASER_TINY=\.5,LASER_REACH=14,LASER_DPS=7,LASER_HOLD=1/);
  assert.match(game,/const tinyRider=\(\)=>!!ride&&!redRide&&ride\.species==='campChild'&&ride\.scale<LASER_TINY/,'only the settlement crumb, and only a short one');
  const laser=/function tickLaser\(dt\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(laser,/if\(!tinyRider\(\)\|\|!keys\.has\('KeyL'\)\)\{stopLaser\(\);return\}/,'the beams need the key held');
  assert.match(laser,/ride\.head\.localToWorld\(laserFrom\[i\]\.set\(\.\.\.laserEyes\[i\]\)\)/,'the beams leave her eyes, not the camera');
  assert.match(laser,/hitAnimal\(prey,LASER_DPS\*dt\)/,'creatures cook by the second, not by the click');
  assert.match(laser,/laserCharge\/LASER_HOLD\*100/,'the block charge rides the mining meter');
  assert.match(laser,/if\(laserShatters\(aimed\.b\)\)/);
  const shatter=/function laserShatters\(b\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(shatter,/redImmovable\(b\.id\)\|\|b\.id===RS\.block\)return false/,'bedrock, fluids and redstone shrug the beams off');
  assert.match(shatter,/crops\.delete\(k\);del\(b\.x,b\.y,b\.z\);redVibration/);
  assert.match(game,/retarget\(\);tickMine\(dt\);tickLaser\(dt\);/,'the beams run after the crosshair is known');
  assert.match(game,/laser:\[1560,300,\.16,'sawtooth'\]/);
  assert.match(game,/\['L · утримуй верхи','Крихітка зростом нижче 0\.5/);
  assert.match(game,/tinyRider\(\)\?' · L — лазери з очей'/,'the ride label announces the beams');
});

test('three lashes in a row turn an elephant into a crater',()=>{
  assert.match(game,/const WHIP=397,WHIP_CALMS=10,WHIP_BOOMS=3,/);
  assert.match(game,/const BOOM_R=8,BOOM_RANGE=34,BOOM_DMG=180,BOOM_PUSH=18,BOOM_SELF=13/,'the crater is a dozen times meaner than a first draft');
  const boom=/function detonateElephant\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(boom,/hitAnimal\(a,9999\)/,'the beast dies through the ordinary loot and despawn path');
  assert.match(boom,/dx\*dx\+dy\*dy\+dz\*dz>BOOM_R\*BOOM_R\)continue/,'the crater is a sphere, not a cube');
  assert.match(boom,/if\(id&&!redImmovable\(id\)&&id!==RS\.block\)del\(x,y,z\)/,'bedrock, fluids and redstone outlive the blast');
  assert.match(boom,/hitAnimal\(other,Math\.max\(1,Math\.round\(BOOM_DMG\*force\)\),false,0\)/,'the wave hurts most at its heart');
  assert.match(boom,/if\(!solid\(Math\.round\(nx\),Math\.round\(other\.y\+\.6\),Math\.round\(nz\)\)\)\{other\.x=nx;other\.z=nz\}/,'the throw is flung away from the crater, not from you');
  assert.match(boom,/Math\.hypot\(player\.x-a\.x,player\.z-a\.z\)<BOOM_SELF\)damage\(14,'blast'\)/,'stand back or taste your own blast');
  assert.match(boom,/burst\(\{\.\.\.center,id:RS\.charge\}\);blastSound\(center\.x,center\.y,center\.z\)/,'voice/boom.mp3 sells it');
  assert.match(boom,/markGoal\('boom'\)/);
  assert.match(game,/\['boom','Понадути слона плеттю',397,/,'the journal promises the crater');
  assert.match(game,/creature\.boom\?' · надувся '\+creature\.boom\+'\/'\+WHIP_BOOMS:/,'the target shows how many stings are left');
  assert.match(game,/\['ЛКМ · плеть по слону','3 удари поспіль — вибух: куля 17 блоків, хвиля на 34'\]/);
});

test('the blast is seen as well as heard',()=>{
  assert.match(game,/const FIRE_MAX=30,RING_MAX=4,SMOKE_MAX=46;/,'every instanced pool needs a hard cap');
  const fx=/function shockwave\(x,y,z,power\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(fx,/while\(firePuffs\.length>FIRE_MAX\)firePuffs\.shift\(\)/,'an old puff makes room for a new one');
  assert.match(fx,/blastLight\.position\.set\(x,y\+1\.2,z\);blastLight\.distance=power\*9;blastLight\.intensity=power\*5/,'a point light carries the flash');
  assert.match(fx,/blastShake=Math\.max\(blastShake,Math\.min\(1\.3,/,'the closer you stand, the harder the lens shakes');
  const tick=/function tickBlast\(dt\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(tick,/blastShake=Math\.max\(0,blastShake-dt\*1\.7\)/,'the shake fades on its own');
  assert.match(tick,/blastLight\.intensity=Math\.max\(0,blastLight\.intensity-dt\*\(8\+blastLight\.intensity\*7\)\)/,'the flash dies within a second');
  assert.match(tick,/blastTint\.setHex\(p\.tint\)\.multiplyScalar\(1-k\)/,'additive fire fades into nothing');
  assert.match(tick,/blastDummy\.rotation\.set\(-Math\.PI\/2,0,0\)/,'the ring lies flat on the ground');
  assert.match(tick,/blastDummy\.scale\.setScalar\(p\.s\*\(\.7\+2\.1\*k\)\*\(k>\.62\?\(1-k\)\/\.38:1\)\)/,'smoke swells then pinches out');
  assert.match(tick,/mesh\.count=list\.length;if\(list\.length\)\{mesh\.instanceMatrix\.needsUpdate=true/,'the meshes draw exactly what is alive');
  const boom=/function detonateElephant\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(boom,/shockwave\(center\.x,center\.y,center\.z,BOOM_R\)/,'the elephant gets the full treatment');
  assert.match(boom,/redVibration\(center\.x,center\.y,center\.z,BOOM_R\*2\)/,'the network feels it too');
  assert.match(game,/tickChips\(dt\);tickBlast\(dt\);/,'the effect ticks on every frame');
  const camera=/function updateCamera\(\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(camera,/if\(blastShake>0\)\{const s=blastShake\*blastShake;/);
  assert.match(camera,/camera\.rotation\.z\+=Math\.sin\(state\.elapsed\*49\)\*s\*\.028/,'the horizon tilts with the blast');
  assert.match(game,/repeatingFire=false;stopLaser\(\);calmBlast\(\)/,'leaving the game clears the fire');
});

test('wild fauna arrives from further out and stays once you meet it',()=>{
  assert.match(game,/const FAUNA_REACH=62,FAUNA_MIN=24,FAUNA_HUNT=28;/);
  const offer=/function offer\(id,species,x,z,scale=1,look=0,foot=null,travel=false\)\{[\s\S]*?\n  \}/.exec(game)[0];
  assert.match(game,/const candidates=\[\],present=new Set\(animals\.map\(a=>a\.id\)\)/,'every creature already alive is known');
  assert.match(offer,/Math\.abs\(x-player\.x\)>FAUNA_REACH\|\|Math\.abs\(z-player\.z\)>FAUNA_REACH/,'the leash reaches 62 blocks');
  assert.match(offer,/if\(!travel&&!present\.has\(id\)&&!isResident\(species\)&&!redSummons\.has\(id\)&&!id\.startsWith\('home:'\)&&distance<FAUNA_MIN\)return/,
    'only a brand-new arrival is pushed out — one you met never despawns');
  assert.match(game,/Number\(present\.has\(b\.id\)\)-Number\(present\.has\(a\.id\)\)\|\|a\.distance-b\.distance/,
    'the wildlife cap fills with the animals already standing, so they do not pop elsewhere');
  assert.match(game,/for\(let cx=streamCX-3;cx<=streamCX\+3;cx\+\+\)for\(let cz=streamCZ-3;cz<=streamCZ\+3;cz\+\+\)/,'the search reaches three chunks out');
  assert.match(game,/state\.difficulty!=='peaceful'&&dist<FAUNA_HUNT/,'hostiles close the distance from 28 blocks');
  assert.doesNotMatch(game,/Math\.abs\(x-player\.x\)>39/,'the old 39-block leash is gone');
});
