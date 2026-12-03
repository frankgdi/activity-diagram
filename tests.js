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

const ir=intr.regions[0],ie=intr.edges.find(e=>e.type==="interrupt"),inside=(n,r)=>n.x>=r.x&&n.x<=r.x+r.w&&n.y>=r.y&&n.y<=r.y+r.h;
assert(inside(intr.nodes.find(n=>n.id===ie.from),ir));
assert(!inside(intr.nodes.find(n=>n.id===ie.to),ir));
assert(ir.members.includes(ie.from));assert(!ir.members.includes(ie.to));
for(const line of ActivityText.wrap("檢查所有訂單資料與付款資訊，確認庫存以及物流配送地址正確",182))assert(!/^[，。！？；：、]/u.test(line));
const combined=compile('([swimlanes["Customer","Warehouse"]]: ([inlane["Customer"]]: i1 . C) >> ([inlane["Warehouse"]]: ((i2 . C) alt [available, else] (i3 . C)) >> fork(i4 . C,i5 . C) >> join >> (i6 . C)) >> ([inlane["Customer"]]: i7 . ◉))');
ActivitySVG.validate(combined);assert.equal(combined.swimlanes.length,2);assert(combined.nodes.some(n=>n.type==="fork"));assert(combined.nodes.some(n=>n.type==="decision"));
console.log("V3 regression tests passed.");

const decision=combined.nodes.find(n=>n.type==="decision"),merge=combined.nodes.find(n=>n.type==="merge");
assert.equal(new Set(combined.edges.filter(e=>e.from===decision.id).map(e=>JSON.stringify(e.points[0]))).size,2);
assert.equal(new Set(combined.edges.filter(e=>e.to===merge.id).map(e=>JSON.stringify(e.points.at(-1)))).size,2);
const excluded=compile('([swimlanes["Customer","Warehouse"]]: ([notinlane["Warehouse"]]: i1 . C) >> ([inlane["Warehouse"]]: i2 . ◉))');
assert.equal(excluded.nodes.find(n=>n.label==="i1").lane,"Customer");
assert(exc.nodes.some(n=>n.pins?.some(p=>p.exception)));
assert(exc.edges.some(e=>e.exceptionPin));
console.log("V4 regression tests passed.");

const multi=compile('([swimlanes["Role":"Customer","Warehouse"],swimlanes["Phase":"Planning","Delivery"]]: ([inlane["Role":"Customer"],inlane["Phase":"Planning"]]: i1 . C) >> ([inlane["Role":"Warehouse"],inlane["Phase":"Delivery"]]: i2 . ◉))');
assert.equal(multi.swimlanes.length,2);assert.equal(multi.swimlanes[0].headers.length,2);assert.equal(multi.nodes.find(n=>n.label==="i2").memberships.Phase,"Delivery");ActivitySVG.validate(multi);
const namedExclude=compile('([swimlanes["Role":"A","B"]]: ([notinlane["Role":"B"]]: i1 . ◉))');
assert.equal(namedExclude.nodes.find(n=>n.label==="i1").memberships.Role,"A");
assert.throws(()=>compile('([swimlanes["Role":"A","B"]]: ([inlane["Role":"C"]]: i1 . ◉))'));
console.log("V5 regression tests passed.");

const grouped=compile('([swimlanes["Role":"Customer","Warehouse"],swimlanes["Phase":"Planning","Delivery"]]: ([inlane["Role":"Customer"],inlane["Phase":"Planning"]]: i1 . C) >> ([inlane["Role":"Warehouse"],inlane["Phase":"Planning"]]: i2 . C) >> ([inlane["Role":"Warehouse"],inlane["Phase":"Delivery"]]: i3 . ◉))');
assert.equal(grouped.swimlanes.length,3);
assert.equal(grouped.partitionHeaders.filter(h=>h.label==="Role: Warehouse").length,1);
const wh=grouped.partitionHeaders.find(h=>h.label==="Role: Warehouse");
assert.equal(wh.w,grouped.swimlanes[1].w+grouped.swimlanes[2].w);
assert.equal(grouped.partitionHeaders.filter(h=>h.label==="Phase: Planning").length,2);
ActivitySVG.validate(grouped);
assert.throws(()=>compile('([inlane[object]]: i1 . ◉)'));
console.log("V6 regression tests passed.");

const loop7=compile("(loop[not ready]: i1 . C) >> (i2 . ◉)");
const back7=loop7.edges.find(e=>e.back);
assert(back7.points.length>=5);
function crossesInterior(a,b,n){
 const l=n.x-n.w/2,r=n.x+n.w/2,t=n.y-n.h/2,z=n.y+n.h/2;
 if(a[0]===b[0])return a[0]>l&&a[0]<r&&Math.max(Math.min(a[1],b[1]),t)<Math.min(Math.max(a[1],b[1]),z);
 if(a[1]===b[1])return a[1]>t&&a[1]<z&&Math.max(Math.min(a[0],b[0]),l)<Math.min(Math.max(a[0],b[0]),r);
 return false;
}
for(const n of loop7.nodes.filter(n=>n.id!==back7.from&&n.id!==back7.to))for(let i=1;i<back7.points.length;i++)assert(!crossesInterior(back7.points[i-1],back7.points[i],n));
assert(loop7.nodes.find(n=>n.label==="i1").x<loop7.nodes.find(n=>n.label==="i2").x);
console.log("V7 loop routing regression passed.");
