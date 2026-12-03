/* Static SVG primitives. Geometry is supplied by the diagram model. */
(function(root){
"use strict";
const NS="http://www.w3.org/2000/svg";
const allowed=new Set(["action","initial","activityFinal","flowFinal","decision","merge","fork","join","object","call","accept","send","raise","centralBuffer","dataStore"]);
function element(tag,attrs={},parent){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))if(v!==undefined&&v!==null)el.setAttribute(k,String(v));if(parent)parent.appendChild(el);return el;}
function text(p,x,y,value,attrs={}){const t=element("text",{x,y,fill:"#000",stroke:"none","font-family":"Arial, Noto Sans TC, sans-serif","font-size":14,"text-anchor":"middle",...attrs},p);t.textContent=String(value);return t;}
function lines(p,x,y,value,w,h){const arr=ActivityText.wrap(value,w-24);const max=Math.max(1,Math.floor((h-12)/19));if(arr.length>max){arr.length=max;while(arr[max-1]&&ActivityText.measure(arr[max-1]+"…")>w-24)arr[max-1]=Array.from(arr[max-1]).slice(0,-1).join("");arr[max-1]+="…";}arr.forEach((s,i)=>text(p,x,y+(i-(arr.length-1)/2)*19+5,s));}
function validate(m){if(!m||!Array.isArray(m.nodes)||!Array.isArray(m.edges)||m.nodes.length>500||m.edges.length>1500)throw Error("Invalid diagram model");
 const number=v=>typeof v==="number"&&Number.isFinite(v);if(!number(m.width)||!number(m.height)||m.width<=0||m.height<=0||m.width>30000||m.height>30000)throw Error("Invalid canvas dimensions");
 const ids=new Set();for(const n of m.nodes){if(typeof n.id!=="string"||ids.has(n.id)||!allowed.has(n.type)||![n.x,n.y,n.w,n.h].every(number)||n.w<=0||n.h<=0)throw Error("Invalid node: "+n.id);ids.add(n.id);}
 for(const e of m.edges){if(!ids.has(e.from)||!ids.has(e.to)||!Array.isArray(e.points)||e.points.length<2||e.points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(number)))throw Error("Invalid edge "+e.from+" → "+e.to);}
 for(const r of [...(m.swimlanes||[]),...(m.regions||[]),...(m.partitionHeaders||[])])if(![r.x,r.y,r.w,r.h].every(number)||r.w<=0||r.h<=0)throw Error("Invalid region geometry");
}
function render(svg,m){validate(m);svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+m.width+" "+m.height);svg.setAttribute("width",m.width);svg.setAttribute("height",m.height);svg.setAttribute("xmlns",NS);
 element("rect",{x:0,y:0,width:m.width,height:m.height,fill:"#fff"},svg);
 const title=element("title",{},svg);title.textContent=m.title||"UML Activity Diagram";
 const defs=element("defs",{},svg);const arrow=element("marker",{id:"adArrow",viewBox:"0 0 12 12",refX:11,refY:6,markerWidth:12,markerHeight:12,markerUnits:"userSpaceOnUse",orient:"auto"},defs);element("path",{d:"M 1 1 L 11 6 L 1 11",fill:"none",stroke:"#000","stroke-width":1.4,"stroke-linejoin":"round"},arrow);
 const base={stroke:"#000","stroke-width":1.5,fill:"#fff","stroke-linejoin":"round"};
 const bg=element("g",{},svg),eg=element("g",{},svg),ng=element("g",{},svg),lg=element("g",{},svg);
 for(const l of m.swimlanes||[]){element("rect",{...base,x:l.x,y:l.y,width:l.w,height:l.h},bg);if(m.partitionHeaders?.length)continue;const labels=l.headers||[l.label],hh=(l.headerHeight||36)/labels.length;labels.forEach((label,i)=>{const y=l.y+hh*(i+1);element("line",{x1:l.x,y1:y,x2:l.x+l.w,y2:y,stroke:"#000","stroke-width":1.2},bg);text(bg,l.x+l.w/2,y-hh/2+5,label,{"font-weight":"bold","font-size":13});});}
 for(const h of m.partitionHeaders||[]){element("rect",{...base,x:h.x,y:h.y,width:h.w,height:h.h},bg);text(bg,h.x+h.w/2,h.y+h.h/2+5,h.label,{"font-weight":"bold","font-size":13});}
 for(const r of m.regions||[]){element("rect",{...base,fill:"none",x:r.x,y:r.y,width:r.w,height:r.h,rx:12,"stroke-dasharray":r.type==="interruptible"?"7 5":undefined},bg);if(r.label)text(bg,r.x+10,r.y+19,r.label,{"text-anchor":"start","font-size":12});}
 for(const e of m.edges){
 let pts=e.points.map(p=>[...p]);let mark=null;
 if(e.type==="interrupt"||e.type==="exception"){
 const candidates=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len>=30)candidates.push({i,a,b,len});}
 candidates.sort((a,b)=>b.len-a.len);let chosen=candidates[0],fraction=.5;
 if(e.type==="interrupt"){for(const c of candidates){const {a,b}=c;for(const r of m.regions||[]){if(r.type!=="interruptible")continue;if(r.members&&(!r.members.includes(e.from)||r.members.includes(e.to)))continue;const inside=p=>p[0]>=r.x&&p[0]<=r.x+r.w&&p[1]>=r.y&&p[1]<=r.y+r.h;if(!inside(a)||inside(b))continue;
 const dx=b[0]-a[0],dy=b[1]-a[1],cuts=[];if(dx>0)cuts.push((r.x+r.w-a[0])/dx);if(dx<0)cuts.push((r.x-a[0])/dx);if(dy>0)cuts.push((r.y+r.h-a[1])/dy);if(dy<0)cuts.push((r.y-a[1])/dy);const t=Math.min(...cuts.filter(v=>v>=0));if(t*c.len>=12&&(1-t)*c.len>=12){chosen=c;fraction=t;break;}}
 if(fraction!==.5)break;}}
 if(chosen){const {i,a,b,len}=chosen,ux=(b[0]-a[0])/len,uy=(b[1]-a[1])/len,x=a[0]+(b[0]-a[0])*fraction,y=a[1]+(b[1]-a[1])*fraction;const point=(u,v)=>[x+u*ux-v*uy,y+u*uy+v*ux];pts.splice(i+1,0,point(-11,0),point(-3,-6),point(3,6),point(11,0));mark={x,y,ux,uy};}
 }
 element("polyline",{points:pts.map(p=>p.join(",")).join(" "),fill:"none",stroke:"#000","stroke-width":1.45,"stroke-linejoin":"round","marker-end":"url(#adArrow)"},eg);
 if(e.label){let a=e.labelAt||[(e.points[0][0]+e.points[1][0])/2+8,(e.points[0][1]+e.points[1][1])/2-8];if(mark)a=[mark.x+22,mark.y-12];text(lg,a[0],a[1],e.label,{"font-size":12,"text-anchor":mark?"start":"middle","paint-order":"stroke","stroke":"#fff","stroke-width":4,"stroke-linejoin":"round"});}
 }
 for(const n of m.nodes){const {x,y,w,h,type}=n,l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2;const g=element("g",{"data-node":n.id},ng);const tip=element("title",{},g);tip.textContent=n.label||type;
 if(type==="initial"){element("circle",{cx:x,cy:y,r:Math.min(w,h)/2,fill:"#000"},g);}
 else if(type==="activityFinal"||type==="flowFinal"){const rad=Math.min(w,h)/2;element("circle",{...base,cx:x,cy:y,r:rad},g);if(type==="activityFinal")element("circle",{cx:x,cy:y,r:rad-4,fill:"#000"},g);else element("path",{d:"M "+(x-5)+" "+(y-5)+" L "+(x+5)+" "+(y+5)+" M "+(x+5)+" "+(y-5)+" L "+(x-5)+" "+(y+5),stroke:"#000","stroke-width":1.5},g);}
 else if(type==="decision"||type==="merge"){element("polygon",{...base,points:[[x,t],[r,y],[x,b],[l,y]].map(p=>p.join(",")).join(" ")},g);}
 else if(type==="fork"||type==="join"){element("rect",{x:l,y:t,width:w,height:h,fill:"#000"},g);}
 else if(type==="accept"||type==="send"){const ps=type==="accept"?[[l,t],[r,t],[r,b],[l,b],[l+15,y]]:[[l,t],[r-15,t],[r,y],[r-15,b],[l,b]];element("polygon",{...base,points:ps.map(p=>p.join(",")).join(" ")},g);lines(g,x,y,n.label,w-20,h);}
 else{const square=["object","centralBuffer","dataStore"].includes(type);element("rect",{...base,x:l,y:t,width:w,height:h,rx:square?0:12},g);const prefix=type==="centralBuffer"?"«centralBuffer»\n":type==="dataStore"?"«datastore»\n":type==="raise"?"«raiseException»\n":"";lines(g,x,y,prefix+n.label,w,type==="call"?h-12:h);
 if(type==="call"){element("path",{d:"M "+(r-22)+" "+(b-8)+" h 8 m -4 0 v -6 m 0 6 l -5 5 m 5 -5 l 5 5",fill:"none",stroke:"#000","stroke-width":1.2},g);}}
 if(n.condition)text(lg,r+8,y-8,type==="join"?"{joinSpec = "+n.condition+"}":n.condition,{"text-anchor":"start","font-size":12,"paint-order":"stroke",stroke:"#fff","stroke-width":3});
 for(const [i,p] of (n.pins||[]).entries()){const side=p.side||"left",off=Number.isFinite(p.offset)?p.offset:(i-(n.pins.length-1)/2)*18;const px=side==="left"?l-6:side==="right"?r+6:x+off,py=side==="top"?t-6:side==="bottom"?b+6:y+off;element("rect",{...base,x:px-6,y:py-6,width:12,height:12},g);if(p.exception)element("polygon",{points:[[px-4,py-3],[px+4,py-3],[px,py+4]].map(q=>q.join(",")).join(" "),fill:"#000"},g);if(p.label&&!p.exception)text(lg,side==="left"?px-10:side==="right"?px+10:px,side==="top"?py-10:side==="bottom"?py+18:py+4,p.label,{"font-size":11,"text-anchor":side==="left"?"end":side==="right"?"start":"middle","paint-order":"stroke",stroke:"#fff","stroke-width":3});}
 }
 return svg;
}
root.ActivitySVG={render,validate};
})(typeof globalThis!=="undefined"?globalThis:window);
