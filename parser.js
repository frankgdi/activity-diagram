/* Process algebra AD subset. Parser -> AST -> graph -> deterministic layout. */
(function(root){
"use strict";
const keywords=new Set(["alt","par","seq","strict","fork","join","loop","ref","raise","pseudo","entry","exit","do","opt","neg","critical","break","assert","ignore","consider"]);
function parse(source){
 if(typeof source!=="string" || source.length>30000)throw Error("Model must be text (max 30,000 characters).");
 const ts=[];let p=0;
 const re=/\s+|"(?:[^"\\]|\\.)*"|>>|[\p{L}\p{N}_]+|[^\s]/uy;
 while(p<source.length){re.lastIndex=p;const m=re.exec(source);if(!m)throw Error("Invalid character at "+p);if(!/^\s+$/.test(m[0]))ts.push({v:m[0],p,end:re.lastIndex});p=re.lastIndex;}
 let k=0,depth=0;
 const peek=()=>ts[k]?.v; const pop=()=>{if(k>=ts.length)fail("Unexpected end");return ts[k++].v;};
 const fail=m=>{throw Error(m+" (character "+((ts[k]?.p??source.length)+1)+")");};
 const take=v=>peek()===v?(k++,true):false; const expect=v=>{if(!take(v))fail("Expected "+v);};
 const name=()=>{const v=pop();if(!/^"/.test(v))fail("Expected quoted name");try{return JSON.parse(v)}catch{fail("Invalid quoted name");}};
 const id=()=>{const v=pop();if(!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(v)||keywords.has(v))fail("Expected identifier");return v;};
 // Keep guards opaque; never evaluate input code.
 function field(stops){const start=k;let stack=[];while(k<ts.length){let v=peek();if(!stack.length&&stops.includes(v))break;if(["(","[","{"].includes(v))stack.push({"(":")","[":"]","{":"}"}[v]);else if([")","]","}"].includes(v)){if(stack.pop()!==v)fail("Unbalanced condition");}k++;}if(stack.length||k===start)fail("Expected condition");return source.slice(ts[start].p,ts[k-1].end).trim();}
 function bracket(){expect("[");const v=field(["]"]);expect("]");return v;}
 function attrs(){const a=[];expect("[");if(!take("]")){do{if(peek()?.startsWith('"')){a.push({kind:"name",value:name()});continue;}const kind=pop();if(kind==="activityFinal"){a.push({kind});continue;}if(["swimlanes","inlane","notinlane"].includes(kind)){expect("[");let names=[],dimension=null;if(peek()==="object"){if(kind!=="swimlanes")fail("object keyword is only permitted in swimlanes");pop();names=["object"];}else{let n=name();if(take(":")){dimension=n;if(take("object")){if(kind!=="swimlanes")fail("object keyword is only permitted in swimlanes");names=["object"];}else names=[name()];}else names=[n];while(take(","))names.push(name());}expect("]");a.push({kind,names,dimension});continue;}if(["interrupt","accept","catch"].includes(kind)){expect("[");const handlers=[];do{const key=kind==="catch"?name():id();expect(":");handlers.push({key,body:expr()});}while(take(","));expect("]");a.push({kind,handlers});continue;}fail("Unsupported attribute: "+kind);}while(take(","));expect("]");}expect(":");return a;}
 function expr(){const first=term();let op=peek();if(![">>","alt","par"].includes(op))return first;pop();let guards=[];if(op==="alt"&&take("[")){guards.push(field([","]));expect(",");guards.push(field(["]"]));expect("]");}const items=[first,term()];while(take(op))items.push(term());if([">>","alt","par"].includes(peek()))fail("Mixed operators must be parenthesized");return {kind:op,items,guards};}
 function term(){if(++depth>200)fail("Nesting too deep");try{
 const v=peek();if(["0","◉","C","©"].includes(v)){pop();return {kind:"end",value:v};}
 if(take("ref"))return {kind:"ref",label:id()};
 if(take("raise")){expect("[");const label=name();expect("]");return {kind:"raise",label};}
 if(take("join"))return {kind:"join",condition:peek()==="["?bracket():""};
 if(take("fork")){expect("(");const items=[expr()];expect(",");items.push(expr());while(take(","))items.push(expr());expect(")");return {kind:"fork",items};}
 if(take("(")){if(take("loop")){let bounds="",condition="";if(take("(")){bounds=field([")"]);expect(")");if(!/^\d+\s*(,\s*\d+)?$/.test(bounds))fail("Expected numeric loop bounds");const a=bounds.split(",").map(Number);if(a.length===2&&a[0]>a[1])fail("Invalid loop bounds");}if(peek()==="[")condition=bracket();expect(":");const body=expr();expect(")");return {kind:"loop",bounds,condition,body};}
 const attributes=peek()==="["?attrs():[];const body=expr();expect(")");return {kind:"group",attributes,body};}
 if(keywords.has(v))fail("Unsupported AD expression: "+v);
 const ids=[id()];if(peek()==="seq")fail("Weak sequence is not supported by the AD renderer; use strict sequencing");if(!take(".")&&!take("strict"))fail("Interaction requires . or strict and a continuation");return {kind:"action",id:ids[0],body:term()};
 }finally{depth--;}}
 const ast=expr();if(k!==ts.length)fail("Unexpected token "+peek());return ast;
}
function graph(ast,definitions={}){
 if(!definitions||typeof definitions!=="object"||Array.isArray(definitions))throw Error("Interaction definitions must be a JSON object");
 const nodes=[],edges=[],lanes=[],warnings=[],regionSpecs=[],dimensions=new Map();let serial=0;
 function node(type,label="",ctx={},more={}){if(nodes.length>=500)throw Error("Model exceeds 500 nodes");const id="n"+(++serial);nodes.push({id,type,label,lane:ctx.lane??null,excluded:ctx.excluded||[],memberships:{...(ctx.memberships||{})},dimensionExclusions:{...(ctx.dimensionExclusions||{})},...more});return id;}
 function edge(from,to,label="",more={}){if(from&&to)edges.push({from,to,label,...more});}
 const get=id=>nodes.find(n=>n.id===id);
 function canContinue(a){switch(a.kind){case "end":return ["C","©"].includes(a.value);case "action":return canContinue(a.body);case "group":return !a.attributes.some(x=>x.kind==="activityFinal")&&canContinue(a.body);case ">>":return a.items.every(canContinue);case "alt":return a.items.some(canContinue);case "par":case "fork":return a.items.every(canContinue);case "raise":return false;default:return true;}}
 function build(a,next,ctx={}){
 switch(a.kind){
 case "end":if(a.value==="C"||a.value==="©")return next;return node(a.value==="0"?"flowFinal":"activityFinal","",ctx);
 case "action":{const d=Object.hasOwn(definitions,a.id)?definitions[a.id]:{};const meta=typeof d==="string"?{label:d}:d||{};const type=meta.type||"action";if(!["action","call","accept","send","object","centralBuffer","dataStore"].includes(type))throw Error("Unknown interaction type "+type);
 const lane=meta.lane??ctx.lane;if(lane&&ctx.excluded?.includes(lane))throw Error("Lane conflicts with notinlane: "+lane);if(lane&&!lanes.includes(lane))lanes.push(lane);
 const n=node(type,String(meta.label??a.id),{...ctx,lane},{pins:meta.pins||[]});edge(n,build(a.body,next,ctx),"",meta.flow==="object"?{type:"object"}:{});return n;}
 case "ref":{const n=node("call",a.label,ctx);edge(n,next);return n;}
 case "raise":return node("raise",a.label,ctx);
 case "join":{const n=node("join","",ctx,{condition:a.condition});edge(n,next);return n;}
 case "group":{let c={...ctx,excluded:[...(ctx.excluded||[])],memberships:{...(ctx.memberships||{})},dimensionExclusions:{...(ctx.dimensionExclusions||{})}},end=next;for(const x of a.attributes){if(x.kind==="swimlanes"){if(x.names.includes("object"))throw Error("Object partitions require explicit positioned JSON");if(!x.dimension)for(const n of x.names)if(!lanes.includes(n))lanes.push(n);}
 if(x.kind==="inlane"){if(x.names.length!==1)throw Error("Multiple memberships in one dimension require explicit positioned JSON");if(x.dimension){if(!dimensions.get(x.dimension)?.includes(x.names[0]))throw Error("Unknown partition "+x.dimension+": "+x.names[0]);c.memberships[x.dimension]=x.names[0];}else{c.lane=x.names[0];if(!lanes.includes(c.lane))lanes.push(c.lane);}}
 if(x.kind==="notinlane"){if(x.dimension){if(!dimensions.has(x.dimension)||x.names.some(n=>!dimensions.get(x.dimension).includes(n)))throw Error("Unknown named partition in notinlane");c.dimensionExclusions[x.dimension]=[...new Set([...(c.dimensionExclusions[x.dimension]||[]),...x.names])];if(c.dimensionExclusions[x.dimension].includes(c.memberships[x.dimension]))delete c.memberships[x.dimension];}else{c.excluded=[...new Set([...c.excluded,...x.names])];if(c.lane&&c.excluded.includes(c.lane))c.lane=null;}}
 if(x.kind==="activityFinal")end=node("activityFinal","",c);}
 const before=new Set(nodes.map(n=>n.id));const entry=build(a.body,end,c);
 const members=nodes.filter(n=>!before.has(n.id)).map(n=>n.id);
 const specials=a.attributes.filter(x=>["interrupt","accept","catch"].includes(x.kind));
 if(specials.length&&(!entry||!members.includes(entry)))throw Error("Handler region needs a nonempty body");
 for(const spec of specials){
 if(spec.kind==="interrupt")regionSpecs.push({type:"interruptible",label:"«interruptible»",members:[...members]});
 for(const h of spec.handlers){
 const d=Object.hasOwn(definitions,h.key)?definitions[h.key]:{};const label=typeof d==="string"?d:String(d?.label??h.key);
 const prior=new Set(nodes.map(n=>n.id));const dest=build(h.body,end,c);const handlerMembers=nodes.filter(n=>!prior.has(n.id)).map(n=>n.id);
 if(!dest)throw Error("Handler needs a continuation or final");
 if(spec.kind==="catch"){
 const sources=members.map(get).filter(n=>n.type==="raise"&&n.label===h.key);
 if(!sources.length)throw Error("catch requires a matching raise in this static preview: "+h.key);
 const handler=get(dest);const pinOK=["action","call","accept","send","raise"].includes(handler.type);
 if(pinOK){handler.pins=[...(handler.pins||[]),{side:"top",offset:0,exception:true,label:h.key}];}
 for(const n of sources)edge(n.id,dest,h.key,{type:"exception",exceptionPin:pinOK});
 }else{
 const event=node("accept",label,c);
 // Separate event acceptance branch; the dashed region depicts the interrupt scope.
 if(spec.kind==="interrupt"){const r=regionSpecs.findLast(r=>r.type==="interruptible"&&r.members.includes(entry));r.members.push(event);r.exits??=[];r.exits.push(dest);r.handlerMembers??=[];r.handlerMembers.push(...handlerMembers);r.eventNodes??=[];r.eventNodes.push(event);}
 edge(event,dest,"",spec.kind==="interrupt"?{type:"interrupt"}:{});
 // An independent event node is retained without adding an invented control-flow edge.
 get(event).independent=true;
 }
 }
 warnings.push(spec.kind+" rendered as a static schematic; event scheduling and exception propagation are not simulated.");
 }
 return entry;}
 case ">>":{let target=next;for(let j=a.items.length-1;j>=0;j--){if(j<a.items.length-1&&!canContinue(a.items[j])){warnings.push("Unreachable sequential suffix after terminating process");}target=build(a.items[j],target,ctx);}return target;}
 case "alt":{const n=node("decision","",ctx);const continuing=a.items.filter(canContinue).length;let target=next;if(continuing>1&&next){target=node("merge","",ctx);edge(target,next);}a.items.forEach((b,j)=>{const dest=build(b,target,ctx);if(!dest)throw Error("Alternative with empty continuation needs a following action or final");edge(n,dest,a.guards[j]?"["+a.guards[j]+"]":"");});return n;}
 case "par":case "fork":{const n=node("fork","",ctx);let target=next;const all=a.items.every(canContinue);
 if(a.kind==="par"&&next&&all&&get(next)?.type!=="join"){target=node("join","",ctx);edge(target,next);}
 if(next&&(!all||a.kind==="fork")&&get(target)?.type!=="join"&&a.items.some(canContinue))throw Error("Concurrent continuation needs an explicit join (or a structured par with all branches continuing)");
 for(const b of a.items){const dest=build(b,target,ctx);if(!dest)throw Error("Empty concurrent branch requires a join or a final");edge(n,dest);}return n;}
 case "loop":{const merge=node("merge","",ctx),decision=node("decision","",ctx);edge(merge,decision);const out=next||node("flowFinal","",ctx);const condition=a.condition||"repeat";const body=build(a.body,merge,ctx);edge(decision,body,"["+condition+"]",{loopBranch:"repeat"});edge(decision,out,"[else]",{loopBranch:"exit"});if(a.bounds)warnings.push("Loop bounds "+a.bounds+" displayed as a constraint; iteration counts are not executed.");get(decision).condition=a.bounds?"{loop "+a.bounds+"}":"";return merge;}
 default:throw Error("Unknown expression "+a.kind);
 }}
 function collect(a){if(a.kind==="group"){for(const x of a.attributes)if(x.kind==="swimlanes"&&!x.names.includes("object")){if(x.dimension){const prev=dimensions.get(x.dimension)||[];dimensions.set(x.dimension,[...new Set([...prev,...x.names])]);}else for(const l of x.names)if(!lanes.includes(l))lanes.push(l);}for(const x of a.attributes)for(const h of x.handlers||[])collect(h.body);}if(a.body)collect(a.body);for(const b of a.items||[])collect(b);}
 collect(ast);
 const initial=node("initial"),entry=build(ast,null);edge(initial,entry);if(entry&&get(entry)?.lane)get(initial).lane=get(entry).lane;
 // Remove unreachable nodes (e.g. suffix after a terminating branch).
 const seen=new Set(),visit=id=>{if(seen.has(id))return;seen.add(id);for(const e of edges)if(e.from===id)visit(e.to);};visit(initial);for(const n of nodes)if(n.independent)visit(n.id);
 const ns=nodes.filter(n=>seen.has(n.id)),es=edges.filter(e=>seen.has(e.from)&&seen.has(e.to));
 // Classify cycle-closing edges for ranking.
 const active=new Set(),done=new Set();function dfs(id){active.add(id);for(const e of es.filter(e=>e.from===id)){if(active.has(e.to))e.back=true;else if(!done.has(e.to))dfs(e.to);}active.delete(id);done.add(id);}dfs(initial);for(const n of ns)if(!done.has(n.id))dfs(n.id);
 return {nodes:ns,edges:es,lanes,warnings,regionSpecs,dimensions:[...dimensions]};
}
function layout(g){
 const {nodes,edges}=g,byId=new Map(nodes.map(n=>[n.id,n])),rank=new Map(nodes.map(n=>[n.id,0])),ind=new Map(nodes.map(n=>[n.id,0]));
 for(const e of edges)if(!e.back)ind.set(e.to,ind.get(e.to)+1);
 const q=nodes.filter(n=>!ind.get(n.id)).map(n=>n.id);
 while(q.length){const id=q.shift();for(const e of edges)if(e.from===id&&!e.back){rank.set(e.to,Math.max(rank.get(e.to),rank.get(id)+1));ind.set(e.to,ind.get(e.to)-1);if(!ind.get(e.to))q.push(e.to);}}
 // Reserve a lower band for interrupt targets. Relax forward rank constraints afterwards.
 for(const r of g.regionSpecs||[]){const members=r.members.filter(id=>rank.has(id));if(!members.length)continue;const first=members.filter(id=>!(r.eventNodes||[]).includes(id));const start=Math.min(...first.map(id=>rank.get(id)));for(const id of r.eventNodes||[])if(rank.has(id))rank.set(id,start);const bottom=Math.max(...members.map(id=>rank.get(id)));
 for(const id of r.exits||[])if(rank.has(id)&&!members.includes(id))rank.set(id,Math.max(rank.get(id),bottom+1));}
 for(let pass=0;pass<nodes.length;pass++){let changed=false;for(const e of edges)if(!e.back&&rank.get(e.to)<=rank.get(e.from)){rank.set(e.to,rank.get(e.from)+1);changed=true;}if(!changed)break;}
 const groups=new Map();for(const n of nodes){const r=rank.get(n.id);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(n);}
 for(const e of edges.filter(e=>e.loopBranch==="repeat")){const exit=edges.find(x=>x.from===e.from&&x.loopBranch==="exit");const arr=groups.get(rank.get(e.to));if(exit&&arr&&rank.get(exit.to)===rank.get(e.to)){const i=arr.findIndex(n=>n.id===e.to),j=arr.findIndex(n=>n.id===exit.to);if(i>j&&j>=0)[arr[i],arr[j]]=[arr[j],arr[i]];}}
 // Stable left-to-right order: sort by previous layer's predecessor average where possible.
 for(const n of nodes){if(n.lane&&n.excluded?.includes(n.lane))throw Error("Conflicting lane constraints: "+n.lane);if(!n.lane&&n.excluded?.length){const choices=g.lanes.filter(l=>!n.excluded.includes(l));if(choices.length===1)n.lane=choices[0];else if(!choices.length)g.warnings.push("No permitted declared lane for "+(n.label||n.type));else g.warnings.push("Ambiguous lane for "+(n.label||n.type)+"; supply inlane or metadata.");}}
 const initial=nodes.find(n=>n.type==="initial");if(initial&&!initial.lane){const next=edges.find(e=>e.from===initial.id);if(next)initial.lane=byId.get(next.to)?.lane||null;}
 const dims=g.dimensions||[];let columns=g.lanes?.length?[...g.lanes,...(nodes.some(n=>!n.lane)?["Unassigned"]:[])]:[];
 let laneKey=n=>n.lane||"Unassigned",columnLabels=new Map();
 if(dims.length){
 for(const n of nodes)for(const [dim,values] of dims){const excluded=n.dimensionExclusions?.[dim]||[];if(n.memberships[dim]&&excluded.includes(n.memberships[dim]))throw Error("Conflicting named partition: "+dim);if(!n.memberships[dim]){const choices=values.filter(v=>!excluded.includes(v));if(choices.length===1)n.memberships[dim]=choices[0];else if(excluded.length)g.warnings.push("Unresolved partition in "+dim+" for "+(n.label||n.type));}}
 if(initial){const e=edges.find(e=>e.from===initial.id);const n=e&&byId.get(e.to);if(n)initial.memberships={...n.memberships};}
 const tuple=n=>[...(g.lanes.length?[n.lane||"Unassigned"]:[]),...dims.map(([d])=>n.memberships[d]||null)];
 laneKey=n=>JSON.stringify(tuple(n));columns=[...new Set(nodes.map(laneKey))];
 const order=(key)=>JSON.parse(key).map((v,i)=>{const values=g.lanes.length&&i===0?g.lanes:dims[i-(g.lanes.length?1:0)][1];const idx=values.indexOf(v);return idx<0?values.length:idx;});
 columns.sort((a,b)=>{const aa=order(a),bb=order(b);for(let i=0;i<aa.length;i++)if(aa[i]!==bb[i])return aa[i]-bb[i];return 0;});
 for(const key of columns){const parts=JSON.parse(key);columnLabels.set(key,[...(g.lanes.length?[parts.shift()]:[]),...dims.map(([d],i)=>d+": "+(parts[i]??"Unassigned"))]);}
 }
 const headerHeight=dims.length?Math.max(36,(dims.length+(g.lanes.length?1:0))*32):36;
 const laneWidths=columns.map(l=>Math.max(250,...(columnLabels.get(l)||[l]).map(s=>ActivityText.measure(s)+28),...[...groups.values()].map(ns=>ns.filter(n=>laneKey(n)===l).length*230+30)));
 const width=columns.length?Math.max(500,laneWidths.reduce((a,b)=>a+b,0)+100):Math.max(500,...[...groups.values()].map(ns=>ns.length*230+100));
 let y=columns.length?84+headerHeight:65;
 const swimlanes=[];let lx=50;
 for(let j=0;j<columns.length;j++){swimlanes.push({key:columns[j],label:columnLabels.get(columns[j])?.join(" / ")||columns[j],headers:columnLabels.get(columns[j]),headerHeight,x:lx,y:25,w:laneWidths[j],h:0});lx+=laneWidths[j];}
 for(const [r,ns] of [...groups.entries()].sort((a,b)=>a[0]-b[0])){
 for(const n of ns){let w=210,h=60;if(["initial","activityFinal","flowFinal"].includes(n.type))w=h=24;else if(["decision","merge"].includes(n.type))w=h=42;else if(["fork","join"].includes(n.type))w=110,h=8;else h=Math.max(60,ActivityText.wrap((n.type==="centralBuffer"?"«centralBuffer»\n":n.type==="dataStore"?"«datastore»\n":n.type==="raise"?"«raiseException»\n":"")+n.label,w-(["accept","send"].includes(n.type)?48:28)).length*19+ (n.type==="call"?36:24));n.w=w;n.h=h;}
 const rh=Math.max(...ns.map(n=>n.h));
 const place=(arr,left,total)=>{arr.forEach((n,i)=>{n.x=left+total*(i+.5)/arr.length;n.y=y+rh/2;});};
 if(columns.length)for(const l of swimlanes)place(ns.filter(n=>laneKey(n)===l.key),l.x,l.w);else place(ns,50,width-100);
 y+=rh+78;
 }
 const height=Math.max(220,y-35);for(const l of swimlanes)l.h=height-50;
 // Spread the fork/join endpoints across the bar; use simple orthogonal routes.
 const ports=new Map();for(const n of nodes){for(const dir of ["from","to"]){const arr=edges.filter(e=>e[dir]===n.id&&!e.back).sort((a,b)=>byId.get(a[dir==="from"?"to":"from"]).x-byId.get(b[dir==="from"?"to":"from"]).x);arr.forEach((e,i)=>{if(["fork","join"].includes(n.type))ports.set(e[dir]+":"+dir+":"+edges.indexOf(e),n.x+(i-(arr.length-1)/2)*Math.min(26,(n.w-12)/Math.max(1,arr.length-1)));});}}
 const diamondPorts=new Map();
 for(const n of nodes.filter(n=>["decision","merge"].includes(n.type))){
 const dir=n.type==="decision"?"from":"to",other=dir==="from"?"to":"from";
 const list=edges.filter(e=>e[dir]===n.id&&!e.back).sort((a,b)=>byId.get(a[other]).x-byId.get(b[other]).x);
 if(list.length>1)list.forEach((e,j)=>{const t=(j+1)/(list.length+1)*2-1;const dx=t*n.w/2;const dy=(1-Math.abs(t))*n.h/2*(dir==="from"?1:-1);diamondPorts.set(e[dir]+":"+dir+":"+edges.indexOf(e),[n.x+dx,n.y+dy]);});
 }
 let backNo=0;
 for(const [i,e] of edges.entries()){const a=byId.get(e.from),b=byId.get(e.to);const ax=ports.get(a.id+":from:"+i)??a.x,bx=ports.get(b.id+":to:"+i)??b.x;
 if(e.back){
 // Return along the outer margin on the source's side, using a clear horizontal channel below the source row.
 const side=a.x>=width/2?1:-1,x=side===1?width-18-(backNo++%3)*8:18+(backNo++%3)*8;
 const sy=Math.max(...nodes.filter(n=>Math.abs(n.y-a.y)<.01).map(n=>n.y+n.h/2))+19;
 const ty=b.y,tx=b.x+side*b.w/2;
 e.points=[[a.x,a.y+a.h/2],[a.x,sy],[x,sy],[x,ty],[tx,ty]];
 // If the final horizontal run would cross a peer, enter from above via the gap instead.
 const blocks=nodes.some(n=>n.id!==b.id&&n.id!==a.id&&ty>n.y-n.h/2&&ty<n.y+n.h/2&&Math.max(Math.min(x,tx),n.x-n.w/2)<Math.min(Math.max(x,tx),n.x+n.w/2));
 if(blocks){const channel=Math.min(...nodes.filter(n=>Math.abs(n.y-b.y)<.01).map(n=>n.y-n.h/2))-20;e.points=[[a.x,a.y+a.h/2],[a.x,sy],[x,sy],[x,channel],[b.x,channel],[b.x,b.y-b.h/2]];}
 e.labelAt=[side===1?x-12:x+12,(sy+ty)/2];
 }
 else{const ap=diamondPorts.get(a.id+":from:"+i)||[ax,a.y+a.h/2],bp=diamondPorts.get(b.id+":to:"+i)||[bx,b.y-b.h/2-(e.exceptionPin?12:0)];
 const [sx,ay]=ap,[tx,by]=bp,mid=ay+(by-ay)*.48;
 e.points=Math.abs(sx-tx)<.5?[[sx,ay],[tx,by]]:[[sx,ay],[sx,mid],[tx,mid],[tx,by]];
 e.labelAt=[(sx+tx)/2+8,Math.abs(sx-tx)<.5?(ay+by)/2-6:mid-9];}}
 const regions=(g.regionSpecs||[]).map(r=>{const members=r.members.map(id=>byId.get(id)).filter(Boolean);if(!members.length)return null;const left=Math.max(4,Math.min(...members.map(n=>n.x-n.w/2))-24),top=Math.max(4,Math.min(...members.map(n=>n.y-n.h/2))-28),right=Math.max(...members.map(n=>n.x+n.w/2))+24,bottom=Math.max(...members.map(n=>n.y+n.h/2))+24;return {type:r.type,label:r.label,x:left,y:top,w:right-left,h:bottom-top,members:r.members};}).filter(Boolean);
 for(const r of regions){if(nodes.some(n=>!r.members.includes(n.id)&&n.x>r.x&&n.x<r.x+r.w&&n.y>r.y&&n.y<r.y+r.h))g.warnings.push("Region bounds contain unrelated nodes; use positioned JSON for exact geometry.");}
 const partitionHeaders=[];
 if(dims.length&&swimlanes.length){const rows=swimlanes[0].headers.length,hh=headerHeight/rows;
 for(let row=0;row<rows;row++){let i=0;while(i<swimlanes.length){const first=swimlanes[i],prefix=JSON.stringify(first.headers.slice(0,row+1));let j=i+1;while(j<swimlanes.length&&JSON.stringify(swimlanes[j].headers.slice(0,row+1))===prefix)j++;
 const last=swimlanes[j-1];partitionHeaders.push({label:first.headers[row],x:first.x,y:first.y+row*hh,w:last.x+last.w-first.x,h:hh});i=j;}}
 }
 return {...g,width,height,swimlanes,regions,partitionHeaders};
}
root.ActivityPA={parse,graph,layout,compile:(s,d)=>layout(graph(parse(s),d))};
})(typeof globalThis!=="undefined"?globalThis:window);
