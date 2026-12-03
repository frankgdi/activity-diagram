(function(root){
"use strict";
function measure(s){return Array.from(s).reduce((w,c)=>w+(/[\u3000-\uFFFF]/u.test(c)?14:/[ilI.,'!|]/.test(c)?4:/[MW@]/.test(c)?12:8),0);}
function wrap(s,maxWidth){const result=[];for(const paragraph of String(s??"").split("\n")){let line="";for(const word of paragraph.split(/\s+/)){if(!word)continue;const candidate=line?line+" "+word:word;if(measure(candidate)<=maxWidth){line=candidate;continue;}if(line){result.push(line);line="";}for(const char of Array.from(word)){if(line&&measure(line+char)>maxWidth){result.push(line);line="";}line+=char;}}result.push(line);}for(let i=1;i<result.length;i++){const a=Array.from(result[i-1]),b=Array.from(result[i]);if(!a.length||!b.length)continue;while(b.length&&/^[，。！？；：、）】》」』％…,.!?;:)\]}]$/u.test(b[0])){if(measure(a.join("")+b[0])<=maxWidth)a.push(b.shift());else{const last=a.pop();if(!last)break;b.unshift(last);break;}}while(a.length>1&&/^[（【《「『(\[{]$/u.test(a[a.length-1]))b.unshift(a.pop());result[i-1]=a.join("");result[i]=b.join("");}return result.filter((s,i)=>s!==""||i===0);}
root.ActivityText={measure,wrap};
})(typeof globalThis!=="undefined"?globalThis:window);
