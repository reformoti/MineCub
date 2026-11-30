'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {game}=require('./helpers.js');

const record=/function recordWorld\(\)\{[\s\S]*?\n\}/.exec(game);

test('the world record has one current version and the loader accepts it',()=>{
  assert.ok(record,'recordWorld() must exist');
  const written=/return \{version:(\d+)/.exec(record[0])[1];
  const accepted=/\[(\d+(?:,\d+)*)\]\.includes\(record\.version\)/.exec(game)[1].split(',').map(Number);
  assert.equal(written,'7');
  assert.ok(accepted.includes(Number(written)),'the writer must emit a version the reader accepts');
  assert.deepEqual(accepted,[2,3,4,5,6,7],'older saves keep loading');
});

test('the record stores the world name, its markers and the explored chunks',()=>{
  assert.match(record[0],/version:7,worldName/);
  assert.match(record[0],/markers:state\.markers/);
  assert.match(record[0],/visited:Array\.from\(visited\)\.slice\(-\d+\)/);
  assert.match(game,/d\.markers=readMarkers\(record\.markers\)/);
  assert.match(game,/visited:readVisited\(record\.visited\)/);
  assert.match(game,/name:typeof record\.worldName==='string'/);
});

test('the new fields stay optional so version 2-6 files still load',()=>{
  assert.match(game,/function readMarkers\(list\)\{\s*if\(list===undefined\)return \[\]/);
  assert.match(game,/function readVisited\(list\)\{\s*if\(list===undefined\)return \[\]/);
});

test('the world validators cap and reject the new payloads',()=>{
  assert.match(game,/function readMarkers[\s\S]*?list\.length>8\)\s*throw/);
  assert.match(game,/function readVisited[\s\S]*?list\.length%2\|\|list\.length>8000\)\s*throw/);
  assert.match(game,/function positionKey[\s\S]*?throw Error\('Пошкоджені координати'\)/);
});

test('machine blocks and machine state must agree both ways',()=>{
  assert.match(game,/Машина не збігається з блоком світу/);
  assert.match(game,/Машина без стану світу/);
});

test('portable storage cells never exceed 63 item variants',()=>{
  assert.match(game,/Object\.keys\(c\.items\)\.length>63/);
});

test('importing validates the file before the current world is backed up',()=>{
  const handler=/\$\('fileInput'\)\.onchange=[\s\S]*?\n\};/.exec(game);
  assert.ok(handler,'the import handler must exist');
  const body=handler[0];
  assert.ok(body.indexOf('parseRecord(record)')<body.indexOf('backupActiveWorld('),
    'a corrupt file must not leave a junk backup behind');
  assert.ok(body.indexOf('backupActiveWorld(')<body.indexOf('loadParsed(parsed)'),
    'the open world must be snapshotted before it is replaced');
});

test('saves fall back to IndexedDB and startup prefers the newer stamp',()=>{
  assert.match(game,/indexedDB\.open\('bw_frontier_worlds',1\)/);
  assert.match(game,/const ACTIVE_WORLD='current'/);
  assert.match(game,/if\(large&&\(!next\|\|large\.stamp>next\.stamp\)\)/);
});
