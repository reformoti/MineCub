'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {html,three,game,ids,glyphs,parses}=require('./helpers.js');

test('index.html bundles exactly two inline scripts',()=>{
  const tags=[...html.matchAll(/<script\b[^>]*>/g)].map(m=>m[0]);
  assert.equal(tags.length,2);
  assert.ok(tags.every(tag=>!/src=/i.test(tag)),'scripts must be inline so the file works from file://');
  assert.ok(three.includes('THREE'),'the first script is the bundled three.js runtime');
  assert.ok(game.includes("'use strict'"),'the game lives in its own strict-mode IIFE');
});

test('both scripts are syntactically valid',()=>{
  assert.equal(parses(three),null);
  assert.equal(parses(game),null);
});

test('the game never reaches out to the network',()=>{
  assert.equal(/<link[^>]+href="https?:/i.test(html),false);
  assert.equal(/type="module"/.test(html),false);
  assert.equal(/fetch\(/.test(game),false);
  assert.equal(/XMLHttpRequest/.test(game),false);
  assert.deepEqual([...game.matchAll(/https?:\/\/[^"'`)\s]+/g)].map(m=>m[0]),[],
    'absolute web URLs would break offline and file:// play');
});

test('every $("id") lookup resolves to an element defined in the page or a generated sheet',()=>{
  const used=[...new Set([...game.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map(m=>m[1]))];
  assert.ok(used.length>50,'expected the game to wire up its interface');
  assert.deepEqual(used.filter(name=>!ids.has(name)),[]);
});

test('every data-icon has a glyph path',()=>{
  const used=[...new Set([...html.matchAll(/data-icon="([A-Za-z0-9_-]+)"/g)].map(m=>m[1]))];
  assert.ok(glyphs.size>10);
  assert.deepEqual(used.filter(name=>!glyphs.has(name)),[]);
});
