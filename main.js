"use strict";
const $=id=>document.getElementById(id);
const samples=[
{title:"01 · Sequential flow",source:"i1 . i2 . i3 . ◉",defs:{i1:"Receive order",i2:"Validate order",i3:"Ship product"}},
{title:"02 · Guarded decision",source:"i1 . ((i2 . C) alt [valid, else] (i3 . C)) >> (i4 . ◉)",defs:{i1:"Review application",i2:"Approve",i3:"Reject",i4:"Notify applicant"}},
{title:"03 · Parallel fork and join",source:"i1 . fork(i2 . C, i3 . C) >> join[all ready] >> (i4 . ◉)",defs:{i1:"Receive order",i2:"Pack product",i3:"Prepare invoice",i4:"Dispatch shipment"}},
{title:"04 · Loop",source:"(loop[not ready]: i1 . C) >> (i2 . ◉)",defs:{i1:"Check status",i2:"Continue processing"}},
{title:"05 · Swimlanes",source:'([swimlanes["Customer","Warehouse"]]: ([inlane["Customer"]]: i1 . C) >> ([inlane["Warehouse"]]: i2 . i3 . C) >> ([inlane["Customer"]]: i4 . ◉))',defs:{i1:"Submit order",i2:"Pick product",i3:"Ship order",i4:"Receive product"}},
{title:"06 · Flow and activity finals",source:"fork(i1 . 0, i2 . ◉)",defs:{i1:"Write log",i2:"Finish activity"}},
{title:"07 · Call, accept and signal",source:"ref Validate >> (i1 . i2 . ◉)",defs:{i1:{label:"Receive confirmation",type:"accept"},i2:{label:"Send notification",type:"send"}}}
];
const gallery={title:"Positioned UML symbol examples",width:940,height:700,swimlanes:[{label:"Receiving",x:28,y:25,w:430,h:645},{label:"Processing",x:458,y:25,w:454,h:645}],regions:[{type:"interruptible",label:"«interruptible»",x:54,y:200,w:375,h:300}],nodes:[
{id:"a",type:"initial",x:240,y:96,w:24,h:24,label:""},
{id:"b",type:"accept",x:240,y:155,w:180,h:48,label:"Receive request"},
{id:"c",type:"action",x:240,y:259,w:180,h:54,label:"Read request",pins:[{side:"right",label:"request",offset:0}]},
{id:"d",type:"object",x:695,y:259,w:160,h:48,label:"Request : Data"},
{id:"e",type:"call",x:240,y:365,w:180,h:54,label:"Validate"},
{id:"f",type:"dataStore",x:695,y:365,w:180,h:64,label:"Request history"},
{id:"g",type:"send",x:240,y:460,w:180,h:48,label:"Send notification"},
{id:"h",type:"accept",x:695,y:460,w:180,h:48,label:"Cancel"},
{id:"i",type:"activityFinal",x:240,y:590,w:24,h:24,label:""},
{id:"j",type:"flowFinal",x:695,y:590,w:24,h:24,label:""}
],edges:[
{from:"a",to:"b",points:[[240,108],[240,131]]},
{from:"b",to:"c",points:[[240,179],[240,232]]},
{from:"c",to:"d",type:"object",points:[[342,259],[615,259]]},
{from:"c",to:"e",points:[[240,286],[240,338]]},
{from:"d",to:"f",type:"object",points:[[695,283],[695,333]]},
{from:"e",to:"g",points:[[240,392],[240,436]]},
{from:"g",to:"i",points:[[240,484],[240,578]]},
{from:"e",to:"h",type:"interrupt",points:[[330,365],[480,365],[480,460],[605,460]],label:"cancel",labelAt:[535,449]},
{from:"h",to:"j",points:[[695,484],[695,578]]}
]};
samples.push({title:"08 · Positioned symbols / regions",mode:"json",source:JSON.stringify(gallery,null,2),defs:{}});
samples.push(
{title:"09 · Interruptible region",source:'([interrupt[i2:i3 . ◉]]: i1 . C) >> (i4 . ◉)',defs:{i1:"Process request",i2:"Cancel event",i3:"Cancel request",i4:"Complete request"}},
{title:"10 · Exception handler",source:'([catch["Invalid":i2 . ◉]]: i1 . raise["Invalid"])',defs:{i1:"Validate input",i2:"Report invalid input"}},
{title:"11 · Accept event",source:'([accept[i2:i3 . ◉]]: i1 . ◉)',defs:{i1:"Normal processing",i2:"Receive notification",i3:"Handle notification"}},
{title:"12 · Long multilingual labels",source:"i1 . i2 . ◉",defs:{i1:"Validate customer order and verify all required shipment information",i2:"檢查所有訂單資料與付款資訊，確認庫存以及物流配送地址正確"}}
);
samples.push({title:"13 · Composite order workflow",source:'([swimlanes["Customer","Warehouse"]]: ([inlane["Customer"]]: i1 . C) >> ([inlane["Warehouse"]]: ((i2 . C) alt [available, else] (i3 . C)) >> fork(i4 . C,i5 . C) >> join >> (i6 . C)) >> ([inlane["Customer"]]: i7 . ◉))',defs:{i1:"Submit order",i2:"Reserve stock",i3:"Arrange restocking",i4:"Pack product",i5:"Prepare invoice",i6:"Dispatch",i7:"Receive order"}});
samples.push({title:"14 · Excluded swimlane",source:'([swimlanes["Customer","Warehouse"]]: ([notinlane["Warehouse"]]: i1 . C) >> ([inlane["Warehouse"]]: i2 . ◉))',defs:{i1:"Submit request",i2:"Process request"}});
samples.push({title:"15 · Named partition dimensions",source:'([swimlanes["Role":"Customer","Warehouse"],swimlanes["Phase":"Planning","Delivery"]]: ([inlane["Role":"Customer"],inlane["Phase":"Planning"]]: i1 . C) >> ([inlane["Role":"Warehouse"],inlane["Phase":"Planning"]]: i2 . C) >> ([inlane["Role":"Warehouse"],inlane["Phase":"Delivery"]]: i3 . ◉))',defs:{i1:"Submit order",i2:"Reserve stock",i3:"Dispatch shipment"}});
samples.push({title:"16 · Named partition exclusion",source:'([swimlanes["Role":"Customer","Warehouse"]]: ([notinlane["Role":"Warehouse"]]: i1 . C) >> ([inlane["Role":"Warehouse"]]: i2 . ◉))',defs:{i1:"Submit request",i2:"Process request"}});
let current=null,zoom=1;
function setZoom(value){if(!current)return;zoom=Math.max(.02,Math.min(3,value));const svg=$("diagram");svg.style.width=current.width*zoom+"px";svg.style.height=current.height*zoom+"px";$("zoomValue").textContent=Math.round(zoom*100)+"%";}
function fit(){if(!current)return;const v=$("viewport"),box=v.getBoundingClientRect();const available=Math.max(160,Math.min(window.innerHeight*.85,window.innerHeight-box.top-18));setZoom(Math.min(1,(v.clientWidth-30)/current.width,(available-30)/current.height));v.scrollTop=0;v.scrollLeft=0;}
$("minus").addEventListener("click",()=>setZoom(zoom/1.2));$("plus").addEventListener("click",()=>setZoom(zoom*1.2));$("fit").addEventListener("click",fit);
function show(){const status=$("status");try{const source=$("source").value;current=$("mode").value==="json"?JSON.parse(source):ActivityPA.compile(source,JSON.parse($("metadata").value||"{}"));ActivitySVG.render($("diagram"),current);fit();status.className="";status.textContent=current.nodes.length+" nodes · "+current.edges.length+" edges"+(current.warnings?.length?"\n"+current.warnings.join("\n"):"");$("download").disabled=false;$("png").disabled=false;$("print").disabled=false;}catch(e){current=null;$("diagram").replaceChildren();status.className="error";status.textContent="Error: "+e.message;$("download").disabled=true;$("png").disabled=true;$("print").disabled=true;}}
function sample(i){const s=samples[i];$("mode").value=s.mode||"algebra";$("source").value=s.source;$("metadata").value=JSON.stringify(s.defs,null,2);$("metadata").disabled=$("mode").value==="json";show();}
for(const [i,s] of samples.entries()){$("example").add(new Option(s.title,i));}
$("example").addEventListener("change",()=>sample(Number($("example").value)));$("mode").addEventListener("change",()=>{$("metadata").disabled=$("mode").value==="json";});$("render").addEventListener("click",show);
$("download").addEventListener("click",()=>{if(!current)return;const exported=$("diagram").cloneNode(true);exported.removeAttribute("style");const data=new XMLSerializer().serializeToString(exported);const url=URL.createObjectURL(new Blob([data],{type:"image/svg+xml;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="activity-diagram.svg";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$("png").addEventListener("click",()=>{if(!current)return;const model=current,svg=$("diagram").cloneNode(true);svg.removeAttribute("style");const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml;charset=utf-8"}));const image=new Image();image.onload=()=>{try{const scale=Math.min(2,8192/Math.max(model.width,model.height)),canvas=document.createElement("canvas");canvas.width=Math.ceil(model.width*scale);canvas.height=Math.ceil(model.height*scale);const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(!blob){$("status").textContent="PNG export failed";return;}const href=URL.createObjectURL(blob),a=document.createElement("a");a.href=href;a.download="activity-diagram.png";a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);},"image/png");}catch(e){$("status").textContent="PNG export: "+e.message;}finally{URL.revokeObjectURL(url);}};image.onerror=()=>{URL.revokeObjectURL(url);$("status").textContent="PNG export failed";};image.src=url;});
$("print").addEventListener("click",()=>{if(current)window.print();});
sample(0);
