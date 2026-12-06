'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {game,html,three}=require('./helpers.js');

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
  assert.match(camera,/keys\.has\('KeyC'\)\?30:70\+kick/,'zoom overrides the gallop field of view while held');
  assert.match(camera,/camera\.fov\+=\(targetFov-camera\.fov\)\*\.2;camera\.updateProjectionMatrix\(\)/,'the lens eases to its target');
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
  assert.match(calm,/const dressed=walkerOutfits\.filter\(outfit=>outfit\.style!=='bare'\);/,'a wanderer met in the world is never born without clothes');
  assert.match(calm,/Math\.min\(dressed\.length-1,Math\.floor\(noise\(Math\.round\(a\.x\),Math\.round\(a\.z\),917\)\*dressed\.length\)\)/,'the outfit index stays inside the wardrobe');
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
  assert.match(laser,/playerHit\(prey,LASER_DPS\*dt\)/,'creatures cook by the second, not by the click');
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
  const elephant=/function detonateElephant\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  const boom=/function elephantBlast\(center,a=null\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(elephant,/hitAnimal\(a,9999\)/,'the beast dies through the ordinary loot and despawn path');
  assert.match(boom,/dx\*dx\+dy\*dy\+dz\*dz>BOOM_R\*BOOM_R\)continue/,'the crater is a sphere, not a cube');
  assert.match(boom,/if\(id&&!redImmovable\(id\)&&id!==RS\.block\)del\(x,y,z\)/,'bedrock, fluids and redstone outlive the blast');
  assert.match(boom,/hitAnimal\(other,Math\.max\(1,Math\.round\(BOOM_DMG\*force\)\),false,0\)/,'the wave hurts most at its heart');
  assert.match(boom,/if\(!solid\(Math\.round\(nx\),Math\.round\(other\.y\+\.6\),Math\.round\(nz\)\)\)\{other\.x=nx;other\.z=nz\}/,'the throw is flung away from the crater, not from you');
  assert.match(boom,/<BOOM_SELF\)damage\(14,'blast'\)/,'stand back or taste your own blast');
  assert.match(boom,/blastSound\(center\.x,center\.y,center\.z\)/,'voice/boom.mp3 sells it');
  assert.match(boom,/markGoal\('boom'\)/);
  assert.match(elephant,/elephantBlast\(center,a\)/);
  assert.match(game,/function tickComboShot[\s\S]*?elephantBlast\(\{x,y,z\}\)/);
  assert.match(boom,/gameClip\('booms',volume,/);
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
  const boom=/function elephantBlast\(center,a=null\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(boom,/shockwave\(center\.x,center\.y,center\.z,BOOM_R\)/,'the elephant gets the full treatment');
  assert.match(boom,/redVibration\(center\.x,center\.y,center\.z,BOOM_R\*2\)/,'the network feels it too');
  assert.match(game,/tickChips\(dt\);tickGibs\(dt\);tickBlast\(dt\);/,'the effect ticks on every frame');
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

test('the smuggler crosses the map on a road of his own and never picks a fight',()=>{
  assert.match(game,/smuggler:\{name:'Ішак-контрабандист',hp:34,h:1\.95,r:\.7,speed:5\.2\}/);
  assert.match(game,/const SMUGGLER_PINATAS=3,SMUGGLER_ROAD=54,SMUGGLER_EVERY=\[95,175\],SMUGGLER_SPEED=5\.2;/);
  const send=/function sendSmuggler\(\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(send,/view!=='game'\|\|animals\.some\(a=>a\.species==='smuggler'\)\)return;/,
    'one caravan at a time, and never while you are outside the world');
  assert.match(send,/startX=player\.x-dirX\*SMUGGLER_ROAD/,'he enters at the far end of the road so you have time to reach him');
  assert.match(send,/route:\{x:player\.x\+dirX\*SMUGGLER_ROAD/,'the road ends as far away as it began');
  assert.match(send,/ground===null\)\{smugglerClock=20;return\}/,'no road over the void — try again shortly');
  assert.match(send,/caravanTrack\(true\);soundFX\('bray'\)/);
  const move=/function moveSmuggler\(a,dt,ambient\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.doesNotMatch(move,/attackPlayer|hurtPlayer|damagePlayer\(/,'the caravan is not a hostile, it only runs');
  assert.match(move,/walkToward\(a,a\.route\.x,a\.route\.z,SMUGGLER_SPEED/);
  assert.match(move,/a\.stalled>6\|\|near>SMUGGLER_ROAD\+12\)endCaravan\(a\)/,
    'a stuck or distant caravan goes home instead of standing in the world');
  assert.match(game,/smugglerClock=SMUGGLER_EVERY\[0\]\+Math\.random\(\)\*\(SMUGGLER_EVERY\[1\]-SMUGGLER_EVERY\[0\]\);\s*sendSmuggler\(\);/);
  const end=/function endCaravan\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(end,/caravanTrack\(false\)/);
  assert.match(end,/animals=animals\.filter\(other=>other!==a\);riddenPlaces\.delete\(a\.id\)/);
});

test('the crossing runs on MS/vos.mp3 and a missing clip is not retried every frame',()=>{
  const track=/function caravanTrack\(on\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(track,/new window\.Audio\('MS\/vos\.mp3'\);caravanMusic\.loop=true;caravanMusic\.volume=0;/);
  assert.match(track,/caravanMusic\.play\(\)\.catch\(\(\)=>\{caravanClipMissing=true;caravanMusic=null\}\)/,
    'a failed load is latched, so the game does not retry sixty times a second');
  assert.match(track,/if\(caravanMusic\|\|caravanClipMissing\|\|!soundOn\|\|!window\.Audio\)return;/);
  assert.match(track,/if\(!on\)\{[\s\S]*?caravanMusic\.pause\(\)/,'silence pauses the track instead of leaving it running');
  const move=/function moveSmuggler\(a,dt,ambient\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(move,/caravanMusic\.volume=clamp\(musicVolume\*Math\.max\(0,1-near\/\(SMUGGLER_ROAD\+10\)\),0,1\)/,
    'the music fades with distance and follows the master music volume');
  assert.match(game,/if\(!animals\.some\(a=>a\.species==='smuggler'\)\)caravanTrack\(false\);/,
    'a caravan removed elsewhere still leaves the music behind');
  assert.match(game,/repeatingFire=false;stopLaser\(\);calmBlast\(\);caravanTrack\(false\)/);
  assert.match(game,/clearTravel\(\);caravanTrack\(false\);smugglerClock=60;/,
    'clearing the ecology cancels the event and re-arms the clock');
});

test('a strike on the donkey tears a piñata off instead of killing him',()=>{
  assert.match(game,/if\(a&&a\.species==='smuggler'\)\{smashPinata\(a\);return true\}/,
    'the piñata intercept has to win before weapons and ordinary creature hits');
  const smash=/function smashPinata\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(smash,/if\(actionDelay>0\)return;/);
  assert.match(smash,/swing=1;actionDelay=\.42;drawBelt\(\)/,'the strike uses the whip swing you already know');
  assert.match(smash,/const pin=a\.pins\.find\(p=>!p\.broken\);/);
  assert.match(smash,/pin\.node\.scale\.setScalar\(0\)/,'a broken piñata collapses its instances, no extra bookkeeping');
  assert.match(smash,/cargoRain\(a,x,y,z,3\+Math\.floor\(Math\.random\(\)\*2\)\)/);
  assert.match(smash,/shockwave\(x,y,z,1\.6\);soundFX\('pinata'\)/);
  assert.match(smash,/if\(a\.broken>=SMUGGLER_PINATAS\)caravanJackpot\(a\)/);
  assert.match(game,/pins:rig\.orbit\.map\(node=>\(\{node,broken:false\}\)\)/,'the piñatas hang on rig joints, so their sway is free');
  const point=/function pinataPoint\(a,pin\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(point,/Math\.sin\(a\.heading\),c=Math\.cos\(a\.heading\)/,
    'cargo falls where the hanging star actually is, turned with the donkey');
  assert.match(game,/if\(a\.species==='smuggler'\)spillCargo\(a\);[\s\S]{0,80}spillCreature\(a\);/);
  assert.match(game,/markGoal\('caravan'\);soundFX\('craft'\);[\s\S]*?cargoRain\(a,a\.x,a\.y\+\.5,a\.z,12\)/);
  assert.match(game,/smuggler:\[\[55,1,3\],\[266,2,4\],\[305,1,1\],\[29,1,2\]\]/);
});

test('the jackpot turns nearby hostiles into ponies that go back at the end',()=>{
  assert.match(game,/const RAINBOW_TIME=75,RAINBOW_REACH=40,RAINBOW_CHANCE=\.55;/);
  assert.match(game,/const caravanWorthy=sp=>HOSTILES\.has\(sp\)\|\|isZombie\(sp\)\|\|sp==='mujahid';/);
  const steed=/function rainbowSteed\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(steed,/if\(Math\.random\(\)>=RAINBOW_CHANCE\)return 0;/,'the prize stays rare');
  assert.match(steed,/other\.wasSpecies=other\.species;other\.rainbow=RAINBOW_TIME;other\.species='skyPony'/);
  assert.match(steed,/Object\.assign\(other,modelAnimal\('skyPony'/,'the herd is re-rigged the way a tamed zombie is');
  const unwind=/function unwindRainbow\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(unwind,/a\.species=sp;[\s\S]*?Object\.assign\(a,modelAnimal\(sp,a\.look/);
  assert.match(unwind,/if\(!nightTime\(\)\)a\.dayExit\?\?=0/,'a monster mid-exit leaves politely rather than popping back');
  assert.match(game,/if\(dt>0&&a\.rainbow>0\)\{a\.rainbow=Math\.max\(0,a\.rainbow-dt\);if\(!a\.rainbow\)unwindRainbow\(a\)\}/);
  assert.match(game,/hue:\(parts\.length%9\)\/9/,'every part gets its own offset so the shine travels over the body');
  assert.match(game,/if\(a\.rainbow>0\)mixColor\.setHSL\(\(state\.elapsed\*\.55\+p\.hue\)%1,\.7,\.6\)/);
});

test('the caravan floors everything on the road, you included',()=>{
  const knock=/function knockDown\(other,a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(knock,/other===a\|\|other===ride\|\|other\.hp<=0\|\|other\.knock>0\)return;/,
    'you keep your legs in the saddle and one animal is only floored once');
  assert.match(knock,/reach=1\.45\+\(SPECIES\[other\.species\]\.r\|\|\.4\)\*other\.scale/);
  assert.match(knock,/Math\.abs\(other\.y-a\.y\)>2\.2/,'he only reaches animals on his own level');
  assert.match(knock,/other\.knock=1\.15;other\.panic=Math\.max\(other\.panic,5\)/);
  assert.match(knock,/if\(other\.species!=='smuggler'\)\{hitAnimal\(other,\.5,false,0\)/,
    'a bruise, never a kill — the caravan cannot clear a herd');
  assert.match(game,/else if\(a\.knock>0\)\{yaw=lieDown\(a\)\}[\s\S]{0,60}else if\(isResident\(sp\)\)/,
    'downed creatures lie flat before any other behaviour runs');
  assert.match(game,/for\(const other of animals\)knockDown\(other,a\);/);
  assert.match(game,/if\(near<1\.9&&Math\.abs\(player\.feet-a\.y\)<2\.2\)bowlOverPlayer\(a\);/);
  const bowl=/function bowlOverPlayer\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(bowl,/player\.stumble=1\.05/);
  assert.match(bowl,/if\(!collides\(nx,player\.feet,nz\)\)/,'you are shoved sideways but never through a wall');
  assert.match(game,/const steady=player\.stumble>0\?0:1;/);
  assert.match(game,/fwd=\(\(keys\.has\('KeyW'\)\?1:0\)-\(keys\.has\('KeyS'\)\?1:0\)\)\*steady/);
  assert.match(game,/side=\(\(keys\.has\('KeyD'\)\?1:0\)-\(keys\.has\('KeyA'\)\?1:0\)\)\*steady/);
});

test('the caravan outlives the render reach and stays rideable',()=>{
  assert.match(game,/for\(const a of animals\)if\(a\.species==='smuggler'&&a\.hp>0\)candidates\.push\(\{id:a\.id,species:a\.species,x:a\.x,z:a\.z,scale:a\.scale,look:a\.look,foot:a\.y,distance:Math\.hypot\(a\.x-player\.x,a\.z-player\.z\)\}\);/,
    'a caravan already on the road is re-offered from where he actually stands');
  assert.match(game,/const offered=new Set\(\);[\s\S]{0,160}candidates\.splice\(i,1\);else offered\.add\(candidates\[i\]\.id\)/,
    'one donkey may only exist once, however many ways he was offered');
  assert.match(game,/Number\(b\.species==='smuggler'\)-Number\(a\.species==='smuggler'\)/,
    'the caravan outranks the wildlife cap so the crossing always finishes');
  assert.match(game,/seatHeights=\{[^}]*smuggler:1\.34\}/);
  assert.match(game,/hoofedSpecies=new Set\(\[[^\]]*'smuggler'[^\]]*\]\)/);
  assert.match(game,/if\(a\.species==='smuggler'\)\{caravanTrack\(false\);notify\('Ішака взято під варту/);
  assert.match(game,/const a=aimedCreature\(id===53\?3\.8:id===WHIP\?4\.3:3\.1\);[\s\S]{0,200}smashPinata/);
});

test('the caravan is written into the journal, the goals and the help',()=>{
  assert.match(game,/\['caravan','Розібрати караван-пиньяту',305,/);
  assert.match(game,/\['Караван-пиньята','Час від часу поперек карти пробігає ішак-контрабандист/);
  assert.match(game,/\['ЛКМ · ішак-контрабандист','збий 3 пиньяти/);
  assert.match(game,/creature\.species==='smuggler'\?\(' · пиньят '\+Math\.max\(0,SMUGGLER_PINATAS-creature\.broken\)\+' з '\+SMUGGLER_PINATAS/,
    'the retarget label counts the piñatas left');
  assert.match(game,/bray:\[286,120,\.34,'sawtooth'\],knock:\[118,58,\.17,'triangle'\],pinata:\[720,180,\.16,'square'\]/);
});

test('the eleven new outfits build distinct rigs without shifting the original wardrobe IDs',()=>{
  const {createContext,runInContext}=require('node:vm');
  const context=createContext({});
  runInContext(three,context);
  const rigCode=game.slice(game.indexOf('const walkerOutfits='),game.indexOf('function detailedHuman('));
  const {outfits,build}=runInContext(rigCode+`
    function build(look){
      const group=new THREE.Group(),parts=[],legs=[];
      const joint=(parent,x,y,z)=>{
        const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
      };
      const box=(w,h,d,x,y,z,color,skin,parent=group)=>{
        const node=new THREE.Object3D();node.position.set(x,y,z);node.scale.set(w,h,d);parent.add(node);
        node.userData.color=color;parts.push([w,h,d,x,y,z]);return node;
      };
      mintWanderer(box,joint,group,joint(group,0,0,0),legs,[],look,0,[]);
      return {parts,legColors:legs.map(leg=>leg.children.map(part=>part.userData.color))};
    }
    ({outfits:walkerOutfits,build})
  `,context);
  assert.equal(outfits[20].style,'bare');
  const rigs=Array.from(outfits,(_,look)=>build(look));
  const shell=rigs[0].parts.slice(0,36);
  for(const [look,rig] of rigs.entries()){
    assert.deepEqual(rig.parts.slice(0,shell.length),shell,'same torso, waist and hips in look '+look);
  }
  const ribDepths=shell.filter(([, , ,x,y])=>x===0&&y>1.3&&y<1.35).map(([, ,depth])=>depth);
  assert.equal(new Set(ribDepths).size,3,'the torso layers have the same stepped cross-section as the legs');
  for(const look of [0,1,2,20,24]){
    assert.equal(rigs[look].parts.some(([w,h,d,x,y,z])=>
      w>.18&&w<.21&&h>.09&&h<.19&&d===.05&&Math.abs(x)>.09&&y>1.25&&y<1.35&&z>.17),
    false,'look '+look+' has no protruding front panels');
  }
  for(const look of [1,2,5,19,22]){
    const legs=rigs[look].legColors;
    assert.equal(legs.length,2);
    assert.ok(legs.every(leg=>leg.slice(0,6).every(color=>color===outfits[look].bottom)),
      'both legs carry the clothing colour through the first two layers in look '+look);
  }
  const additions=outfits.slice(21);
  assert.equal(additions.length,11);
  assert.deepEqual(Array.from(additions.slice(0,4),look=>look.style),['bunny','moth','swordswoman','summer']);
  assert.equal(outfits[22].cloth,'#ad3b42');
  assert.ok(rigs[22].legColors.every(leg=>leg[6]==='#76edbd'),'the dark shorts end above the knee');
  assert.equal(new Set(rigs.slice(21).map(rig=>JSON.stringify(rig.parts))).size,additions.length);
  assert.match(game,/outfits\('costume'\)/);
});

test('she can be dressed in nothing but her own skin, and the shape holds',()=>{
  assert.match(game,/\{name:'Без вбрання',style:'bare',section:'undress',cloth:'#76edbd',light:'#a5f3ce',bottom:'#8df2c8'\}/,
    'the bare entry carries skin colours, so any leftover garment reference still renders as skin');
  assert.match(game,/const style=outfit\.style,base=style==='base',nightdress=style==='lavender',bare=style==='bare';/);
  assert.match(game,/const bareLeg=beach\|\|surf\|\|coast\|\|base\|\|nightdress\|\|bare\|\|moth;/,'bare look means bare legs too');
  assert.match(game,/if\(!bare\)P\(\.46,\.045,\.344,0,\.965,/, 'no belt is left riding on her hips');
  assert.match(game,/if\(bareLeg&&!base&&!nightdress&&!bare&&!moth\)P\(\.172,\.033,\.078/,'and no ankle strap');
  assert.match(game,/const shoe=bare\?light:/,'her feet stay skin, not sandals');
  assert.match(game,/<legend>Без вбрання<\/legend>'\+outfits\('undress'\)/,'the closet is where the look is offered');
});

test('her face and hair read as a person rather than a sack',()=>{
  assert.match(game,/face\.upper=H\([^\n]+\n face\.lower=H\(/,'the lips animate independently');
  assert.match(game,/face\.cheeks\.push\(H\(/,'each cheek can lift when she smiles');
  assert.match(game,/P\(\.104,\.016,\.022,0,\.031,\.028,ink,'plain',eyeSocket\)/,'lashes move with the eyelids');
  assert.match(game,/H\(\.294,\.071,\.276[^;]+;H\(\.238,\.05,\.239[^;]+;\s*H\(\.168,\.038,\.178/,'lower jaw narrows towards the chin');
  assert.match(game,/const braid=joint\(group,0,1\.545,-\.14\);braid\.rotation\.x=\.30;orbit\.push\(braid\)/,
    'the plait is one joint, so swinging it costs a single rotation');
  assert.match(game,/bodyNode=mintWanderer\(P,joint,group,head,legs,ears,variant,flower,orbit\)/);
  assert.match(game,/if\(forest\|\|star\)H\(\.42,\.14,\.38,0,\.185,-\.016,shine\);/,'a hat pushes the crown down instead of sitting inside it');
});

test('the wanderer blends walking, seated motion and action-specific gestures',()=>{
  const {runInNewContext}=require('node:vm');
  const start=game.indexOf('const walkerGestures='),end=game.indexOf('function rememberWalker(',start);
  const state={elapsed:0},player={x:0,z:4};
  let steps=0;
  const {playWalkerGesture,poseWalkerBody}=runInNewContext(
    game.slice(start,end)+'\n({playWalkerGesture,poseWalkerBody})',{
      state,player,moveWalker:actor=>{steps++;return actor.order==='follow'},clamp:(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
    });
  const joint=()=>({userData:{},rotation:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}}});
  const walker={x:0,z:0,heading:0,phase:.7,order:'follow',group:joint(),head:joint(),
    legs:[joint(),joint()],ears:[joint(),joint()],orbit:[joint()]};
  poseWalkerBody(walker,.12,false,4);
  assert.equal(steps,1);
  assert.ok(walker.peekLift>.02,'the stride lifts the body');
  assert.ok(walker.ears[0].rotation.z<-.04&&walker.ears[1].rotation.z>.04,'the arms hang slightly outward');
  assert.ok(walker.legs[0].rotation.x<-.1&&walker.legs[1].rotation.x>.1);
  assert.ok(walker.orbit[0].rotation.x>.30);
  playWalkerGesture(walker,'wave');
  state.elapsed=.6;poseWalkerBody(walker,.12,false,4);
  assert.ok(walker.ears[1].rotation.z>1.6,'the wave raises and sweeps one arm');
  assert.equal(steps,1,'the wanderer pauses for the wave');
  playWalkerGesture(walker,'five');
  state.elapsed=1;poseWalkerBody(walker,.12,false,4);
  assert.ok(walker.ears[1].rotation.x<-1.8&&walker.ears[1].rotation.z<.4,'the high five reaches forward');
  playWalkerGesture(walker,'pickup');
  state.elapsed=1.3;poseWalkerBody(walker,.12,false,4);
  assert.ok(walker.peekLift<-.1&&walker.group.rotation.x>.3,'picking something up lowers the pose');
  playWalkerGesture(walker,'point',Math.PI/2);
  state.elapsed=1.7;poseWalkerBody(walker,.12,false,4);
  assert.ok(Math.abs(walker.heading-Math.PI/2)<.01&&walker.ears[1].rotation.x<-1.4,
    'pointing turns towards the map marker even with the player ahead');
  walker.order='sit';
  state.elapsed=3.2;poseWalkerBody(walker,.12,false,4);
  assert.equal(walker.gesture,null);
  assert.ok(walker.peekLift<-.4&&walker.legs.every(leg=>leg.rotation.x<-1.3),'the pose returns to a seated rest');
  assert.match(game,/const blink=clamp\(Math\.abs\(\(t%4\.2\)-2\.1\)\*11,\.07,1\);/,'she still blinks');
});

test('the conversation sheet groups her actions and says what is missing',()=>{
  const panel=/function openWalker\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(panel,/const doing=\{follow:'Іде за тобою',sit:'Відпочиває сидячи',stand:'Чекає на місці',campfire:'Гріється біля багаття',wander:'Гуляє поруч'\};/,
    'the profile names what she is doing right now');
  assert.match(panel,/const quick=\[\['talk','Поговорити'\],\['walk','Запросити на прогулянку'\]\];/,'talk and a walk sit above the fold');
  assert.match(panel,/<legend>Жести<\/legend>/, 'gestures have their own section');
  assert.match(panel,/<legend>Турбота<\/legend>/, 'care actions are grouped together');
  assert.match(panel,/\$\('walkerNow'\)\.textContent=\(doing\[a\.order\|\|'wander'\]\|\|doing\.wander\)/);
  assert.match(panel,/BOND_TITLES\.find\(\(\[need\]\)=>need>bond\)/,'the profile counts down to the next rank');
  assert.match(panel,/notes\.push\('привал — ягоди '\+berries\+'\/2'\)/,'a picnic without berries is called out up front');
  assert.match(panel,/if\(state\.hp<healthMax\(\)&&!state\.creative&&!\(stock\['259'\]\|\|0\)\)notes\.push\('перев’язка — потрібна вовна'\)/);
  assert.match(panel,/\$\('walkerAlert'\)\.textContent=notes\.length\?'Зараз бракує: '\+notes\.join\('; '\)\+'\.':''/);
});

test('affection is earned, remembered and changes how she behaves',()=>{
  assert.match(game,/const BOND_TITLES=\[\[0,'Знайомі'\],\[25,'Подруга'\],\[50,'Найкраща подруга'\],\[80,'Кохана'\]\];/);
  const raise=/function raiseBond\(a,amount,kind\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(raise,/now-a\.bondSeen\[kind\]<45;\s*a\.bondSeen\[kind\]=now;\s*if\(repeat\)return 0;/,
    'the same gesture repeated at once earns nothing');
  assert.match(raise,/a\.bond=clamp\(before\+amount,0,100\)/);
  assert.match(raise,/Math\.floor\(a\.bond\/25\)>Math\.floor\(before\/25\)\)soundFX\('chirp'\)/);
  assert.match(game,/if\(\(a\.bond\|\|0\)<50\)return 'Ми ще надто мало знайомі/,'dating needs a real friendship first');
  assert.match(game,/const lines=b>=80\?\[[\s\S]*?b>=50\?\[[\s\S]*?b>=25\?\[[\s\S]*?\];/,
    'four dialogue tiers answer back, so talking at the start is not the same as talking later');
  assert.match(game,/Math\.hypot\(a\.x-player\.x,a\.y-player\.feet,a\.z-player\.z\)<=8\+\(a\.bond\|\|0\)\/25/,
    'a closer friend carries finds from further away');
  assert.match(game,/guideCampMember\(a,player,1\.4-\.42\*trust,1,dist>7\?5\+\.7\*trust:3\.2,dt,\.35\)/);
  assert.match(game,/if\(topic==='plans'\)\{[\s\S]*?want=\[62,365,366,259,78,37,55\]\.filter\(id=>stock\[id\]\)/,
    'the packing question answers from the real backpack');
});

test('affection survives a save and a hostile import cannot forge it',()=>{
  assert.match(game,/flower:a\.flower\|\|0,bond:Math\.round\(a\.bond\|\|0\)/);
  assert.match(game,/walker\.bond=Number\.isFinite\(a\.bond\)\?clamp\(Math\.round\(a\.bond\),0,100\):0;/);
  assert.match(game,/a\.flower=record\.flower;a\.bond=record\.bond\|\|0;/);
  assert.match(game,/a\.species='kindWalker';a\.look=look;a\.flower=0;a\.bond=0;a\.bondSeen=\{\};/);
});

test('a warm gesture that closes the panel still reaches the player',()=>{
  assert.match(game,/function bondNote\(a,gain,what\)\{notify\(gain>0\?what\+' · прихильність \+'\+gain:what\)\}/);
  const action=/function walkerAction\(a,button\)\{[\s\S]*?\n\}/.exec(game)[0];
  for(const gesture of ['walk','fire','five','dance','wave'])
    assert.ok(action.includes('raiseBond(a,'),'the '+gesture+' gesture has to earn affection');
  assert.match(action,/closeSheet\(\);bondNote\(a,gain,label\);return;/,
    'no reply is written into a panel that is already gone');
  assert.match(action,/case 'unflower':return walkerUnflower\(a\);/);
  const unflower=/function walkerUnflower\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(unflower,/if\(insertStack\(slots\(\),newStack\(a\.flower,1\)\)\)return 'Звільни місце в рюкзаку/,'the flower is only removed once it fits');
  assert.match(game,/\['Прихильність мандрівниці'/,'the journal explains the ladder');
  assert.match(game,/\['Y','Поговорити з мандрівницею поруч · подарунки й танці ростять прихильність/);
});

test('a kill tears the body into chunks and marks the ground with a blast',()=>{
  assert.match(game,/const GIB_MAX=150;/,'the chunk pool is bounded');
  assert.match(game,/gibMesh\.count=0;gibMesh\.frustumCulled=false;scene\.add\(gibMesh\)/);
  const spray=/function sprayGibs\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(spray,/if\(gibs\.length===GIB_MAX\)gibs\.shift\(\)/,'the oldest chunk gives way to the newest');
  assert.match(spray,/color:pal\[i%pal\.length\],rest:false\}/,'chunks borrow the colour of the body');
  assert.match(spray,/if\(mince&&!state\.creative\)/,'creative keeps the ground clean');
  const tick=/function tickGibs\(dt\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(tick,/if\(g\.vy<0&&pointSolid\(g\.x,g\.y-\.04,g\.z\)\)\{g\.rest=true/,'chunks settle on the floor instead of sinking');
  assert.match(tick,/gibMesh\.count=gibs\.length/,'only living chunks are drawn');
  assert.doesNotMatch(game,/deathBlast\(/);
  assert.match(game,/cancelEcho\(a\);shockwave\(x,y,z,2.2\)/);
  assert.match(game,/blastShake=0;blastLight\.intensity=0;gibs\.length=0;gibMesh\.count=0;/,'leaving the game sweeps the chunks away too');
  const hit=/function hitAnimal\(a,amount,frost=false,push=0,soothe=false\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(hit,/if\(a\.hp<=0\|\|isChild\(a\.species\)\)return;/,'environmental damage leaves children alone');
  assert.match(hit,/spillCreature\(a\);\s*if\(isResident\(a\.species\)\)retireResident\(a\);\s*sprayGibs\(a\);/,'the mess follows the loot');
  assert.match(game,/const isResident=sp=>sp==='campChild'\|\|sp==='campGuard';\s*const isChild=sp=>sp==='campChild';/);
  assert.match(game,/playerHit\(a,power\+/, 'melee applies player damage to the selected creature');
  assert.match(game,/if\(a.hp>0\)\{member.hp=a.hp;return\}\s*dropPocketFood\(a,member\);/, 'pocket loot drops when the member leaves');
  assert.match(game,/if\(state.creative\|\|member.pocketTaken\)return false;/, 'one ration per member');
  const retire=/function retireResident\(a\)\{[\s\S]*?\n\}/.exec(game)[0];
  assert.match(retire,/state\.camp\.members=rest;refreshParty\(\);invalidateCampPaths\(\);trySave\(\)/,'a fallen defender leaves the roster for good');
  assert.match(game,/const food=\{[^}]*369:\[3,0\]\}?\[id\];if\(!food\)return false;/,'mince is edible raw');
});

test('the night breacher answers to Бабах everywhere',()=>{
  assert.match(game,/echo:\{name:'Бабах',hp:13,h:1\.72,r:\.40,speed:1\.38\}/);
  assert.match(game,/\[320,'Бабах'\]/,'the spawn egg carries the new name');
  assert.match(game,/echo:'вибух Бабаха'/,'a blast from it is signed with the new name');
  assert.match(game,/вогники та бабахи\./,'the difficulty hint lists it');
  assert.match(game,/Уночі бабах розгортає плащ/);
  assert.doesNotMatch(game,/лунник/i,'the old name is gone from the page');
});

test('injury, danger and tiredness take the right priority over social reactions',()=>{
  const start=game.indexOf('function walkerMood('),end=game.indexOf('\n}',start)+2;
  const {runInNewContext}=require('node:vm');
  const context={player:{x:0,feet:0,z:0},state:{hp:20},healthMax:()=>20,SPECIES:{kindWalker:{hp:20}}};
  const mood=runInNewContext(game.slice(start,end)+'\nwalkerMood',context);
  const walker={x:0,y:0,z:0,hp:20,partner:true,faceReaction:'joy',faceUntil:3000};
  assert.equal(mood(walker,1500),'joy');
  assert.equal(mood(walker,3100),'smile');
  walker.seesThreat=true;assert.equal(mood(walker,1500),'afraid');
  walker.flash=.1;assert.equal(mood(walker,1500),'hurt');
  walker.flash=0;walker.seesThreat=false;walker.hp=5;assert.equal(mood(walker,3100),'tired');
  walker.hp=20;context.state.hp=4;assert.equal(mood(walker,3100),'worried');
  context.state.hp=20;walker.order='sit';assert.equal(mood(walker,3100),'cozy');
});

test('a camp generates a marked treasure that neither refills nor follows replaced chests',()=>{
  const {runInNewContext}=require('node:vm');
  const read=name=>game.match(new RegExp('function '+name+'\\([^]*?\\n\\}'))[0];
  const index=(x,y,z)=>y*256+(z&15)*16+(x&15);
  const chunk={cx:1,cz:0,id:'1,0',data:new Uint16Array(5*256)};
  const key=(x,y,z)=>[x,y,z].join(',');
  const chests=new Map(),edits=new Map();
  chunk.data.fill(3,256,768);
  const {buildAbandonedCamp,buildCampTrail,chestAt}=runInNewContext(
    ['buildAbandonedCamp','buildCampTrail','isCampCache','isCampTreasure','chestAt'].map(read).join('\n')+'\n({buildAbandonedCamp,buildCampTrail,chestAt})',{
      COLD_FIRE:421,heightAt:()=>2,FLORA:new Set(),localIndex:index,chunkAt:()=>chunk,key,
      setCell:(c,x,y,z,id)=>{c.data[index(x,y,z)]=id},
      idAt:(x,y,z)=>chunk.data[index(x,y,z)],
      chests,edits,blankSlots:n=>Array(n).fill(null),newStack:(id,n)=>({id,n})
    });
  buildAbandonedCamp(chunk);
  assert.equal(chunk.data[index(24,3,8)],421);
  const {x,y,z}=chunk.campCache;
  const slots=chestAt(x,y,z);
  assert.equal(slots[1].id,78);
  slots.fill(null);
  assert.equal(chestAt(x,y,z).some(Boolean),false);
  buildCampTrail(chunk);
  const {lead,treasure}=chunk.campTrail;
  assert.equal(chunk.data[index(lead.x,lead.y+1,lead.z)],35);
  assert.equal(chunk.data[index(treasure.x,treasure.y+1,treasure.z)],32);
  const location=[treasure.x,treasure.y,treasure.z];
  const supplies=chestAt(...location);
  assert.equal(supplies[0].id,47);
  supplies.fill(null);
  assert.equal(chestAt(...location).some(Boolean),false);
  chests.delete(key(...location));
  edits.set(chunk.id,new Map([[index(...location),68]]));
  assert.equal(chestAt(...location).some(Boolean),false,'a player replacement has no generated supplies');
});

test('a following wanderer gives a nearby positional call after falling behind',()=>{
  const {runInNewContext}=require('node:vm');
  const source=/function moveWalker\([^]*?\n\}/.exec(game)[0];
  const calls=[];
  const move=runInNewContext(source+'\nmoveWalker',{
    player:{feet:0},state:{creative:true},walkerReact:()=>{},playWalkerGesture:()=>{},notify:()=>{},
    soundFX:(name,actor)=>calls.push([name,actor]),guideCampMember:()=>true
  });
  const walker={order:'follow',y:0};
  for(let i=0;i<8;i++)move(walker,.5,10);
  assert.deepEqual(calls,[['walkerCall',walker]]);
  move(walker,1,3);
  assert.equal(walker.lagTime,0);
  walker.order='stand';
  assert.equal(move(walker,1,10),false);
});
