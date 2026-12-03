/* Run: node tests.js */
"use strict";
require("./parser.js");require("./renderer.js");const assert=require("node:assert/strict");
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
