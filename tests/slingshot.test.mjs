import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const js=ts.transpile(fs.readFileSync(new URL('../src/slingshot.ts',import.meta.url),'utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022});
const {launchVelocity,crossesTarget}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
test('pull back launches opposite the pull with proportional power',()=>{const a=launchVelocity(-.05,.02),b=launchVelocity(-.1,.04);assert.ok(a.vx>0&&a.vy<0);assert.equal(b.vx,a.vx*2);assert.equal(b.vy,a.vy*2);assert.deepEqual(launchVelocity(0,0),{vx:0,vy:0,power:0})});
test('power is capped and fast projectiles cannot tunnel through targets',()=>{assert.equal(launchVelocity(10,0).power,1);assert.ok(crossesTarget(-.4,0,.4,0,0,0,.05));assert.ok(!crossesTarget(-.4,.2,.4,.2,0,0,.05))});
