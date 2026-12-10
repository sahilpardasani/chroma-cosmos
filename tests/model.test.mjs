import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source=fs.readFileSync(new URL('../src/model.ts',import.meta.url),'utf8');
const js=ts.transpile(source,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022});
const {sanitizeGalaxy,makeGalaxy,palettes,sanitizeMember,memberPayload,visibleRoomObjects,ownsGalaxy}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
test('rejects malformed network payloads',()=>{for(const bad of [null,{},'x',{...makeGalaxy('x'),size:NaN},{...makeGalaxy('x'),x:Infinity}])assert.equal(sanitizeGalaxy(bad,'owner'),null)});
test('constrains remote values and trusts stream identity over payload identity',()=>{const g=sanitizeGalaxy({...makeGalaxy('spoof'),x:40,y:-50,size:30,spin:4,kind:99,palette:99,name:'a'.repeat(500)},'owner');assert.equal(g.id,'owner');assert.equal(g.x,.45);assert.equal(g.y,-.4);assert.equal(g.size,1.7);assert.equal(g.spin,1);assert.equal(g.kind,4);assert.equal(g.palette,99%palettes.length);assert.equal(g.name.length,24)});
test('100 contributions retain their unique source parameters',()=>{const gs=Array.from({length:100},(_,i)=>({...makeGalaxy(`person-${i}`,i),kind:i%5}));const copy=JSON.parse(JSON.stringify(gs)).map(g=>sanitizeGalaxy(g,g.id));assert.equal(new Set(copy.map(g=>g.id)).size,100);gs.forEach((g,i)=>{assert.equal(copy[i].seed,g.seed);assert.equal(copy[i].palette,g.palette);assert.equal(copy[i].kind,g.kind);assert.equal(copy[i].arms,g.arms)})});

test("every color story survives room and saved-art serialization",()=>{palettes.forEach((p,palette)=>{assert.equal(p.colors.length,3);p.colors.forEach(c=>assert.match(c,/^#[0-9a-f]{6}$/i));assert.equal(sanitizeGalaxy(JSON.parse(JSON.stringify({...makeGalaxy("owner"),palette})),"owner").palette,palette)})});
test('shapes survive serialization and legacy/malformed shapes stay safe',()=>{for(const [kind,count] of [[0,5],[1,4]]){for(let shape=0;shape<count;shape++){const g={...makeGalaxy('owner'),kind,shape};assert.equal(sanitizeGalaxy(JSON.parse(JSON.stringify(g)),'owner').shape,shape)}}const legacy={...makeGalaxy('x')};delete legacy.shape;assert.equal(sanitizeGalaxy(legacy,'x').shape,0);for(const shape of [NaN,Infinity,'2',null])assert.equal(sanitizeGalaxy({...legacy,shape},'x').shape,0);assert.equal(sanitizeGalaxy({...legacy,shape:200},'x').shape,4);assert.equal(sanitizeGalaxy({...legacy,kind:4,shape:3},'x').shape,0)});

test('member envelopes retain multiple objects and never trust forged ownership',()=>{
 const owner='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
 const objects=Array.from({length:8},(_,i)=>({...makeGalaxy(i?`${owner}:object-${i}`:owner,i),ownerId:'spoof',kind:i%5,shape:i%4}));
 const decoded=sanitizeMember(memberPayload(objects,owner),owner);
 assert.equal(decoded.length,8);assert.equal(new Set(decoded.map(g=>g.id)).size,8);decoded.forEach((g,i)=>{assert.equal(g.ownerId,owner);assert.equal(g.palette,objects[i].palette);assert.ok(ownsGalaxy(g,owner));assert.ok(!ownsGalaxy(g,'spoof'))});
 const forged=sanitizeMember({objects:[{...objects[0],id:'another-user'},{...objects[1],id:'another-user:object-1'}]},owner);forged.forEach(g=>assert.ok(g.id===owner||g.id.startsWith(owner+':')));
 assert.equal(sanitizeMember(objects[0],owner).length,1);
 assert.equal(sanitizeMember({objects:[...objects,...objects]},owner).length,8);
 assert.equal(sanitizeMember({objects:[objects[0],objects[0]]},owner).length,1);
});
test('eight Unicode-named objects fit existing member JSON constraint',()=>{
 const owner='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';const objects=Array.from({length:8},(_,i)=>({...makeGalaxy(`${owner}:${String(i).repeat(36)}`,i),name:'界'.repeat(24),x:.123456789,y:-.345678912,seed:9999.12345678}));
 // Postgres jsonb text inserts a space after commas and colons; this conservative estimate includes them.
 const json=JSON.stringify(memberPayload(objects,owner));assert.ok(Buffer.byteLength(json)+2*(json.match(/[:,]/g)||[]).length<4096);
});
test('room cap retains one signature for every creator before additional objects',()=>{
 const members=new Map(Array.from({length:100},(_,i)=>{const id=`owner-${i}`;return [id,Array.from({length:8},(_,n)=>({...makeGalaxy(`${id}:${n}`,n),ownerId:id}))]}));
 const objects=visibleRoomObjects(members);assert.equal(objects.length,100);assert.equal(new Set(objects.map(g=>g.ownerId)).size,100);
 assert.deepEqual(visibleRoomObjects(new Map([...members].reverse())).map(g=>g.id),objects.map(g=>g.id));
});
