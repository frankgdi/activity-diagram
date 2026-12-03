(function(root){
"use strict";
function measure(s){return Array.from(s).reduce((w,c)=>w+(/[\u3000-\uFFFF]/u.test(c)?14:/[ilI.,'!|]/.test(c)?4:/[MW@]/.test(c)?12:8),0);}
function wrap(s,maxWidth){const result=[];for(const paragraph of String(s??"").split("\n")){let line="";for(const word of paragraph.split(/\s+/)){if(!word)continue;const candidate=line?line+" "+word:word;if(measure(candidate)<=maxWidth){line=candidate;continue;}if(line){result.push(line);line="";}for(const char of Array.from(word)){if(line&&measure(line+char)>maxWidth){result.push(line);line="";}line+=char;}}result.push(line);}return result;}
root.ActivityText={measure,wrap};
})(typeof globalThis!=="undefined"?globalThis:window);
