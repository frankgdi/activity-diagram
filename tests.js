/* Run: node tests.js */
"use strict";
require("./text.js");require("./parser.js");require("./renderer.js");const assert=require("node:assert/strict");
const compile=globalThis.ActivityPA.compile;
function types(s){const m=compile(s);globalThis.ActivitySVG.validate(m);return m.nodes.map(n=>n.type);}
assert.deepEqual(types("i1 . i2 . ◉"),["initial","action","action","activityFinal"]);
const choice=compile("((i1 . C) alt [ok, else] (i2 . C)) >> (i3 . ◉)");
assert(choice.nodes.some(n=>n.type==="decision"));assert(choice.nodes.some(n=>n.type==="merge"));assert(choice.edges.some(e=>e.label==="[ok]"));
const concurrent=compile("fork(i1 . C, i2 . C) >> join[ready] >> (i3 . ◉)");
assert(concurrent.nodes.some(n=>n.type==="fork"));assert(concurrent.nodes.some(n=>n.type==="join"&&n.condition==="ready"));
assert(types("((i1 . C) par (i2 . C)) >> (i3 . ◉)").includes("join"));

assert(types("fork(i1 . 0,i2 . ◉)").includes("flowFinal"));
assert(compile("(loop[ready]: i1 . C) >> (i2 . ◉)").edges.some(e=>e.back));
const lane=compile('([swimlanes["A","B"]]: ([inlane["A"]]: i1 . C) >> ([inlane["B"]]: i2 . ◉))');
assert(lane.swimlanes.some(l=>l.label==="A"));assert(lane.nodes.some(n=>n.lane==="B"));
assert.throws(()=>compile("i1 ."));assert.throws(()=>compile("(i1 . C) par (i2 . C) >> (i3 . ◉)"));assert.throws(()=>compile("pseudo(initial)"));
console.log("All parser/graph/layout smoke tests passed.");

assert(!lane.swimlanes.some(l=>l.label==="Unassigned"));
assert.equal(lane.nodes.find(n=>n.type==="initial").lane,"A");
const intr=compile('([interrupt[i2:i3 . ◉]]: i1 . C) >> (i4 . ◉)');
assert(intr.regions.some(r=>r.type==="interruptible"));assert(intr.edges.some(e=>e.type==="interrupt"));
const exc=compile('([catch["Invalid":i2 . ◉]]: i1 . raise["Invalid"])');assert(exc.edges.some(e=>e.type==="exception"));
const acc=compile('([accept[i2:i3 . ◉]]: i1 . ◉)');assert(acc.nodes.some(n=>n.type==="accept"));
assert(globalThis.ActivityText.wrap("A long word sequence with spaces",85).length>1);
for(const m of [intr,exc,acc])globalThis.ActivitySVG.validate(m);
console.log("V2 tests passed.");
