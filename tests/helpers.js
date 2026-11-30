'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const htmlPath=path.join(__dirname,'..','index.html');
const html=fs.readFileSync(htmlPath,'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const three=scripts[0]||'',game=scripts[1]||'';
const ids=new Set([...html.matchAll(/id="([A-Za-z0-9_-]+)"/g)].map(m=>m[1]));
const glyphBlock=/const glyphs\s*=\s*\{([\s\S]*?)\n\s*\};/.exec(game);
const glyphs=new Set([...(glyphBlock?glyphBlock[1]:'').matchAll(/([A-Za-z0-9_]+)\s*:\s*'/g)].map(m=>m[1]));
function parses(source){try{new vm.Script(source);return null}catch(err){return err.message}}
module.exports={htmlPath,html,scripts,three,game,ids,glyphs,parses};
