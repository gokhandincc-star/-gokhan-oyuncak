(function () {

"use strict";
function cells(x,y,w,d){return Array.from({length:w*d},(_,i)=>[x+i%w,y+Math.floor(i/w)]);}
function heightMap(blocks){const map=Array.from({length:8},()=>Array(8).fill(0));for(const p of blocks)for(const [x,y] of cells(p.x,p.y,p.w,p.d))map[x][y]=Math.max(map[x][y],p.z+1);return map;}
function candidate(blocks,x,y,w,d,c){if(![x,y,w,d].every(Number.isInteger)||x<0||y<0||w<1||d<1||w>4||d>4||x+w>8||y+d>8)return null;const map=heightMap(blocks),z=map[x][y];if(z>=7||cells(x,y,w,d).some(([a,b])=>map[a][b]!==z))return null;return {x,y,w,d,z,c};}
function removable(blocks,x,y){const map=heightMap(blocks);const z=map[x][y]-1;const i=blocks.findIndex(p=>p.z===z&&x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.d);if(i<0)return -1;const p=blocks[i];return cells(p.x,p.y,p.w,p.d).every(([a,b])=>map[a][b]===p.z+1)?i:-1;}
const $=id=>document.getElementById(id);
const colors=[["Kırmızı","#ee4247","#b82538","#d93140"],["Sarı","#ffcf36","#d19a12","#e5ae20"],["Mavi","#378cef","#205bb5","#286ed0"],["Yeşil","#54c76d","#298644","#3caa55"],["Pembe","#ff80bb","#c7468b","#e95ca2"],["Mor","#a084f3","#6950b6","#8567d8"],["Turuncu","#ff9851","#c66322","#e57e36"],["Beyaz","#fffdf1","#b7bcc7","#dbe0e6"]];
const sizes=[[1,1],[1,2],[2,2],[1,4],[2,3]];
let blocks=[],undoStack=[],selected=0,w=1,d=1,mode="add",cx=0,cy=0;
const ns="http://www.w3.org/2000/svg", board=$("board");
function point(x,y,z){return [320+(x-y)*35,185+(x+y)*18-z*21];}
function node(tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;}
function poly(points,fill,stroke,x,y){const p=node("polygon",{points:points.map(a=>a.join(",")).join(" "),fill,stroke,"stroke-width":1,"stroke-linejoin":"round"});if(x!==undefined){p.dataset.x=x;p.dataset.y=y;p.classList.add("cell");}board.append(p);return p;}
function tileTop(x,y,z){return [point(x,y,z),point(x+1,y,z),point(x+1,y+1,z),point(x,y+1,z)];}
function stud(x,y,z,fill){const [a,b]=point(x+.5,y+.5,z);board.append(node("ellipse",{cx:a,cy:b+2,rx:13,ry:7,fill:"#000",opacity:.18,"pointer-events":"none"}));board.append(node("ellipse",{cx:a,cy:b-1,rx:12,ry:6,fill,stroke:"#ffffff88","stroke-width":1.1,"pointer-events":"none"}));}
function draw(){board.replaceChildren();const heights=heightMap(blocks);for(let n=0;n<15;n++)for(let x=0;x<8;x++){const y=n-x;if(y<0||y>7)continue;const a=tileTop(x,y,0);poly(a,(x+y)%2?"#8bd491":"#9cdfa2","#64b578",x,y);stud(x,y,0,"#a6e4aa");}
for(let n=0;n<15;n++)for(let x=0;x<8;x++){const y=n-x;if(y<0||y>7)continue;for(let z=0;z<heights[x][y];z++){const p=blocks.find(p=>p.z===z&&x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.d);if(!p)continue;const c=colors[p.c],t=tileTop(x,y,z+1),b=tileTop(x,y,z);poly([t[1],t[2],b[2],b[1]],c[2],"#0002",x,y);poly([t[2],t[3],b[3],b[2]],c[3],"#0002",x,y);poly(t,c[1],"#0002",x,y);if(z+1===heights[x][y])stud(x,y,z+1,c[1]);}}
const mark=node("polygon",{points:tileTop(cx,cy,heights[cx][cy]).map(a=>a.join(",")).join(" "),fill:"none",stroke:"#502276","stroke-width":3,"stroke-dasharray":"5 4","pointer-events":"none"});board.append(mark);$("count").textContent=blocks.length+" parça";$("undo").disabled=!undoStack.length;}
function say(s){$("status").textContent=s;}
function snapshot(){undoStack.push(blocks.map(p=>({...p})));if(undoStack.length>60)undoStack.shift();}
function act(x,y,erase=mode==="remove"){cx=x;cy=y;if(erase){const i=removable(blocks,x,y);if(i<0){say("Burada sökülebilecek üst parça yok.");draw();return;}snapshot();blocks.splice(i,1);say("Parça söküldü.");}else{const p=candidate(blocks,x,y,w,d,selected);if(!p){say("Bu parça sığmadı veya yüzey düz değil. Başka kare dene.");draw();return;}snapshot();blocks.push(p);say("Harika! Parça yerleşti.");}draw();}
function controls(){[...$("palette").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===selected)));[...$("sizes").children].forEach((b,i)=>b.setAttribute("aria-pressed",String((sizes[i][0]===w&&sizes[i][1]===d)||(sizes[i][1]===w&&sizes[i][0]===d))));$("rotate").textContent="↻ Döndür ("+w+"×"+d+")";$("add").setAttribute("aria-pressed",String(mode==="add"));$("remove").setAttribute("aria-pressed",String(mode==="remove"));}
colors.forEach((c,i)=>{const b=document.createElement("button");b.className="swatch";b.style.background=c[1];b.setAttribute("aria-label",c[0]);b.title=c[0];b.onclick=()=>{selected=i;mode="add";controls();say(c[0]+" seçildi.");};$("palette").append(b);});
sizes.forEach((s)=>{const b=document.createElement("button");b.className="btn";b.textContent=s.join("×");b.onclick=()=>{[w,d]=s;mode="add";controls();say(w+"×"+d+" parça seçildi.");};$("sizes").append(b);});
board.addEventListener("click",e=>{const t=e.target.closest("[data-x]");if(t)act(+t.dataset.x,+t.dataset.y);});
board.addEventListener("keydown",e=>{const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(move){e.preventDefault();cx=Math.max(0,Math.min(7,cx+move[0]));cy=Math.max(0,Math.min(7,cy+move[1]));draw();}else if(e.key==="Enter"||e.key===" "||e.key==="Delete"){e.preventDefault();act(cx,cy,e.key==="Delete"||mode==="remove");}});
$("rotate").onclick=()=>{[w,d]=[d,w];controls();say("Parça döndürüldü.");};$("add").onclick=()=>{mode="add";controls();say("Ekleme modu.");};$("remove").onclick=()=>{mode="remove";controls();say("Sökmek istediğin üst parçaya dokun.");};
$("undo").onclick=()=>{if(undoStack.length){blocks=undoStack.pop();draw();say("Son işlem geri alındı.");}};
$("clear").onclick=()=>{if(blocks.length&&!confirm("Yeni bir boş alan açılsın mı?"))return;snapshot();blocks=[];draw();say("Yeni tasarım hazır.");};
$("sample").onclick=()=>{if(blocks.length&&!confirm("Mevcut alan örnek evle değiştirilsin mi?"))return;snapshot();blocks=[];function add(x,y,a,b,c){const p=candidate(blocks,x,y,a,b,c);if(p)blocks.push(p);}for(let x=2;x<6;x++)for(let y=2;y<6;y++)add(x,y,1,1,7);for(let z=1;z<=3;z++)for(let x=2;x<6;x++)for(let y=2;y<6;y++)if((x===2||x===5||y===2||y===5)&&!(y===5&&x===3&&z<3))add(x,y,1,1,z===3?1:2);for(let x=2;x<6;x++)for(let y=2;y<6;y++)if(x===2||x===5||y===2||y===5)add(x,y,1,1,0);draw();say("Örnek ev hazır. Kendi parçalarını ekle!");};
$("save").onclick=()=>{try{localStorage.setItem("gokhan-blok-dunyasi-v1",JSON.stringify(blocks));say("Tasarım bu cihaza kaydedildi.");}catch{say("Tarayıcı kaydetmeye izin vermedi.");}};
$("load").onclick=()=>{try{const raw=localStorage.getItem("gokhan-blok-dunyasi-v1");if(raw===null){say("Henüz kayıt yok.");return;}const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||parsed.length>448)throw Error();const restored=[];for(const p of parsed){if(!Number.isInteger(p.c)||!colors[p.c])throw Error();const q=candidate(restored,p.x,p.y,p.w,p.d,p.c);if(!q||q.z!==p.z)throw Error();restored.push(q);}if(blocks.length&&!confirm("Kayıtlı tasarım açılsın mı?"))return;snapshot();blocks=restored;draw();say("Tasarım açıldı.");}catch{say("Kayıt açılamadı.");}};
controls();draw();

})();
