/* Static SVG primitives. Geometry is supplied by the diagram model. */
(function(root){
"use strict";
const NS="http://www.w3.org/2000/svg";
const allowed=new Set(["action","initial","activityFinal","flowFinal","decision","merge","fork","join","object","call","accept","send","raise","centralBuffer","dataStore"]);
function element(tag,attrs={},parent){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))if(v!==undefined&&v!==null)el.setAttribute(k,String(v));if(parent)parent.appendChild(el);return el;}
function text(p,x,y,value,attrs={}){const t=element("text",{x,y,fill:"#000",stroke:"none","font-family":"Arial, Noto Sans TC, sans-serif","font-size":14,"text-anchor":"middle",...attrs},p);t.textContent=String(value);return t;}
function lines(p,x,y,value,w,h){const arr=[];let line="";const chars=Array.from(String(value));const cap=Math.max(4,Math.floor((w-24)/8));for(const c of chars){if(c==="\n"||line.length>=cap){arr.push(line);line="";if(c==="\n")continue;}line+=c;}if(line||!arr.length)arr.push(line);const max=Math.max(1,Math.floor((h-12)/17));if(arr.length>max){arr.length=max;arr[max-1]=arr[max-1].slice(0,-1)+"…";}arr.forEach((s,i)=>text(p,x,y+(i-(arr.length-1)/2)*17+5,s));}
function validate(m){if(!m||!Array.isArray(m.nodes)||!Array.isArray(m.edges)||m.nodes.length>500||m.edges.length>1500)throw Error("Invalid diagram model");
 const number=v=>typeof v==="number"&&Number.isFinite(v);if(!number(m.width)||!number(m.height)||m.width<=0||m.height<=0||m.width>30000||m.height>30000)throw Error("Invalid canvas dimensions");
 const ids=new Set();for(const n of m.nodes){if(typeof n.id!=="string"||ids.has(n.id)||!allowed.has(n.type)||![n.x,n.y,n.w,n.h].every(number)||n.w<=0||n.h<=0)throw Error("Invalid node: "+n.id);ids.add(n.id);}
 for(const e of m.edges){if(!ids.has(e.from)||!ids.has(e.to)||!Array.isArray(e.points)||e.points.length<2||e.points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(number)))throw Error("Invalid edge "+e.from+" → "+e.to);}
 for(const r of [...(m.swimlanes||[]),...(m.regions||[])])if(![r.x,r.y,r.w,r.h].every(number)||r.w<=0||r.h<=0)throw Error("Invalid region geometry");
}
function render(svg,m){validate(m);svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+m.width+" "+m.height);svg.setAttribute("width",m.width);svg.setAttribute("height",m.height);svg.setAttribute("xmlns",NS);
 element("rect",{x:0,y:0,width:m.width,height:m.height,fill:"#fff"},svg);
 const title=element("title",{},svg);title.textContent=m.title||"UML Activity Diagram";
 const defs=element("defs",{},svg);const arrow=element("marker",{id:"adArrow",viewBox:"0 0 12 12",refX:11,refY:6,markerWidth:12,markerHeight:12,markerUnits:"userSpaceOnUse",orient:"auto"},defs);element("path",{d:"M 1 1 L 11 6 L 1 11",fill:"none",stroke:"#000","stroke-width":1.4,"stroke-linejoin":"round"},arrow);
 const base={stroke:"#000","stroke-width":1.5,fill:"#fff","stroke-linejoin":"round"};
 const bg=element("g",{},svg),eg=element("g",{},svg),ng=element("g",{},svg),lg=element("g",{},svg);
 for(const l of m.swimlanes||[]){element("rect",{...base,x:l.x,y:l.y,width:l.w,height:l.h},bg);element("line",{x1:l.x,y1:l.y+36,x2:l.x+l.w,y2:l.y+36,stroke:"#000","stroke-width":1.2},bg);text(bg,l.x+l.w/2,l.y+23,l.label,{"font-weight":"bold"});}
 for(const r of m.regions||[]){element("rect",{...base,fill:"none",x:r.x,y:r.y,width:r.w,height:r.h,rx:12,"stroke-dasharray":r.type==="interruptible"?"7 5":undefined},bg);if(r.label)text(bg,r.x+10,r.y+19,r.label,{"text-anchor":"start","font-size":12});}
 for(const e of m.edges){const points=e.points.map(p=>p.join(",")).join(" ");element("polyline",{points,fill:"none",stroke:"#000","stroke-width":1.45,"stroke-linejoin":"round","marker-end":"url(#adArrow)","stroke-dasharray":e.type==="exception"?"6 4":undefined},eg);
 if(e.type==="interrupt"||e.type==="exception"){const i=Math.max(0,Math.floor(e.points.length/2)-1),a=e.points[i],b=e.points[i+1];const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;element("path",{d:"M -10 0 L -2 -7 L 2 7 L 10 0",transform:"translate("+x+" "+y+") rotate("+angle+")",fill:"none",stroke:"#000","stroke-width":1.6},lg);}
 if(e.label){const a=e.labelAt||[(e.points[0][0]+e.points[1][0])/2+8,(e.points[0][1]+e.points[1][1])/2-8];const t=text(lg,a[0],a[1],e.label,{"font-size":12,"paint-order":"stroke","stroke":"#fff","stroke-width":4,"stroke-linejoin":"round"});}}
 for(const n of m.nodes){const {x,y,w,h,type}=n,l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2;const g=element("g",{"data-node":n.id},ng);const tip=element("title",{},g);tip.textContent=n.label||type;
 if(type==="initial"){element("circle",{cx:x,cy:y,r:Math.min(w,h)/2,fill:"#000"},g);}
 else if(type==="activityFinal"||type==="flowFinal"){const rad=Math.min(w,h)/2;element("circle",{...base,cx:x,cy:y,r:rad},g);if(type==="activityFinal")element("circle",{cx:x,cy:y,r:rad-4,fill:"#000"},g);else element("path",{d:"M "+(x-5)+" "+(y-5)+" L "+(x+5)+" "+(y+5)+" M "+(x+5)+" "+(y-5)+" L "+(x-5)+" "+(y+5),stroke:"#000","stroke-width":1.5},g);}
 else if(type==="decision"||type==="merge"){element("polygon",{...base,points:[[x,t],[r,y],[x,b],[l,y]].map(p=>p.join(",")).join(" ")},g);}
 else if(type==="fork"||type==="join"){element("rect",{x:l,y:t,width:w,height:h,fill:"#000"},g);}
 else if(type==="accept"||type==="send"){const ps=type==="accept"?[[l,t],[r,t],[r,b],[l,b],[l+15,y]]:[[l,t],[r-15,t],[r,y],[r-15,b],[l,b]];element("polygon",{...base,points:ps.map(p=>p.join(",")).join(" ")},g);lines(g,x,y,n.label,w-20,h);}
 else{const square=["object","centralBuffer","dataStore"].includes(type);element("rect",{...base,x:l,y:t,width:w,height:h,rx:square?0:12},g);const prefix=type==="centralBuffer"?"«centralBuffer»\n":type==="dataStore"?"«datastore»\n":type==="raise"?"«raiseException»\n":"";lines(g,x,y,prefix+n.label,w,type==="call"?h-12:h);
 if(type==="call"){element("path",{d:"M "+(r-22)+" "+(b-8)+" h 8 m -4 0 v -6 m 0 6 l -5 5 m 5 -5 l 5 5",fill:"none",stroke:"#000","stroke-width":1.2},g);}}
 if(n.condition)text(lg,r+8,y-8,type==="join"?"{joinSpec = "+n.condition+"}":n.condition,{"text-anchor":"start","font-size":12,"paint-order":"stroke",stroke:"#fff","stroke-width":3});
 for(const [i,p] of (n.pins||[]).entries()){const side=p.side||"left",off=Number.isFinite(p.offset)?p.offset:(i-(n.pins.length-1)/2)*18;const px=side==="left"?l-6:side==="right"?r+6:x+off,py=side==="top"?t-6:side==="bottom"?b+6:y+off;element("rect",{...base,x:px-6,y:py-6,width:12,height:12},g);if(p.label)text(lg,side==="left"?px-10:side==="right"?px+10:px,side==="top"?py-10:side==="bottom"?py+18:py+4,p.label,{"font-size":11,"text-anchor":side==="left"?"end":side==="right"?"start":"middle","paint-order":"stroke",stroke:"#fff","stroke-width":3});}
 }
 return svg;
}
root.ActivitySVG={render,validate};
})(typeof globalThis!=="undefined"?globalThis:window);
