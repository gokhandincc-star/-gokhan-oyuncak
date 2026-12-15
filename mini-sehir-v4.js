(function miniCity(doc,store,ask){
"use strict";
const $=id=>doc.getElementById(id);
const N=8,NS="http://www.w3.org/2000/svg";
const colors=[["Kırmızı","#f34d57","#c52c3b","#a91f32"],["Sarı","#ffd54a","#e9ae22","#be851a"],["Mavi","#439cf3","#2475d1","#1653a3"],["Yeşil","#58c97e","#329d5c","#207947"],["Pembe","#ff8ac0","#e85e9b","#c34582"],["Mor","#a68bf7","#8767df","#6550b8"],["Turuncu","#ff9f4d","#e77a2e","#b95a22"],["Beyaz","#fff9e9","#d9dfeb","#a8b4c6"]];
const parts=[["block","🧱","Blok",1,1],["long","▰","Uzun blok",2,1],["wide","▦","Geniş blok",2,2],["roof","🏠","Çatı",2,2],["door","🚪","Kapı",1,1],["window","🪟","Pencere",1,1],["car","🚗","Araba",2,1],["wheel","🛞","Teker",1,1],["tree","🌳","Ağaç",1,1],["flower","🌷","Çiçek",1,1],["road","🛣️","Yol",1,1],["grass","🌿","Çimen",1,1],["person","🧍","Figür",1,1],["fence","🪵","Çit",1,1]];
const known=new Set(parts.map(p=>p[0]));const stackable=new Set(["block","long","wide"]);const ground=new Set(["car","wheel","tree","flower","road","grass","person","fence"]);const board=$("board");
let pieces=[],undos=[],redos=[],sel="block",col=0,rot=0,erase=false,driving=false,theme="park",cx=3,cy=3;
function spec(k){return parts.find(p=>p[0]===k);}
function cells(p){const a=[];for(let x=p.x;x<p.x+p.w;x++)for(let y=p.y;y<p.y+p.d;y++)a.push([x,y]);return a;}
function at(arr,x,y){return arr.filter(p=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.d).sort((a,b)=>b.z-a.z)[0];}
function propose(arr,k,x,y,c,r,w0,d0){
 const def=spec(k);if(!def||!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(c)||!colors[c]||![0,1].includes(r))return null;
 const w=w0??(r?def[4]:def[3]),d=d0??(r?def[3]:def[4]);
 if(!Number.isInteger(w)||!Number.isInteger(d)||w<1||d<1||w>4||d>4||x<0||y<0||x+w>N||y+d>N)return null;
 if(!stackable.has(k)&&(w!==(r?def[4]:def[3])||d!==(r?def[3]:def[4])))return null;
 const p={k,x,y,w,d,c,r,z:0};const under=cells(p).map(([a,b])=>at(arr,a,b));
 if(ground.has(k)){if(k==="car"&&under.every(t=>t&&t.k==="road"&&t.z===0)){p.z=1;return p;}if(under.some(Boolean))return null;return p;}
 const z=under[0]?under[0].z+1:0;
 if(z>=7||under.some(t=>(t?t.z+1:0)!==z||t&&!stackable.has(t.k)))return null;
 p.z=z;return p;
}
function canRemove(p){return cells(p).every(([x,y])=>at(pieces,x,y)===p);}
function el(tag,attrs={},parent=board){const n=doc.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));parent.append(n);return n;}
function P(x,y,z=0){return [320+(x-y)*35,184+(x+y)*17-z*28];}
function pts(a){return a.map(p=>p.join(",")).join(" ");}
function polygon(g,a,fill,stroke="#26384a33"){return el("polygon",{points:pts(a),fill,stroke,"stroke-width":1.2,"stroke-linejoin":"round"},g);}
function ellipse(g,x,y,rx,ry,fill,stroke="none"){return el("ellipse",{cx:x,cy:y,rx,ry,fill,stroke,"stroke-width":1.3},g);}
function line(g,a,b,stroke,width=2){return el("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke,"stroke-width":width,"stroke-linecap":"round"},g);}
function rect(g,x,y,w,h,fill,rx=0,stroke="none"){return el("rect",{x,y,width:w,height:h,fill,rx,stroke,"stroke-width":1.3},g);}
function diamond(x,y,z=0,w=1,d=1){return [P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)];}
function cuboid(g,x,y,z,w,d,h,c){const a=diamond(x,y,z,w,d),t=diamond(x,y,z+h,w,d);polygon(g,[t[1],t[2],a[2],a[1]],c[2]);polygon(g,[t[2],t[3],a[3],a[2]],c[3]);polygon(g,t,c[1]);return t;}
function stud(g,x,y,z,c){const [a,b]=P(x+.5,y+.5,z);ellipse(g,a,b+2,11,5,c[3]);ellipse(g,a,b-1,11,5,c[1],"#ffffff99");}
function roof(g,p,c){const {x,y,z,w,d,r}=p,b=diamond(x,y,z,w,d),a=r?P(x+w/2,y,z+1.5):P(x,y+d/2,z+1.5),e=r?P(x+w/2,y+d,z+1.5):P(x+w,y+d/2,z+1.5);
 if(r){polygon(g,[b[0],b[1],a],c[3]);polygon(g,[b[1],b[2],e,a],c[2]);polygon(g,[b[2],b[3],e],c[3]);polygon(g,[b[3],b[0],a,e],c[1]);}else{polygon(g,[b[0],b[1],e,a],c[1]);polygon(g,[b[1],b[2],e],c[3]);polygon(g,[b[2],b[3],a,e],c[2]);}
 line(g,a,e,c[3],3);}
function drawPiece(p,i,parent=board,preview=false){const {x,y,z,w,d,k,r}=p,c=colors[p.c],g=el("g",preview?{}:{"data-piece":i,"data-x":x,"data-y":y,class:"piece",role:"img","aria-label":spec(k)[2]},parent);const [a,b]=P(x+w/2,y+d/2,z);
 if(stackable.has(k)){cuboid(g,x,y,z,w,d,1,c);for(const [u,v] of cells(p))if(preview||at(pieces,u,v)===p)stud(g,u,v,z+1,c);}
 else if(k==="roof"){roof(g,p,c);}
 else if(k==="road"||k==="grass"){polygon(g,diamond(x,y,z),k==="road"?"#687786":"#4eaf61");if(k==="road"){line(g,P(x+(r?.5:.15),y+(r?.15:.5),.03),P(x+(r?.5:.85),y+(r?.85:.5),.03),"#ffdf75",3);}else{for(let j=0;j<3;j++){line(g,[a-10+j*10,b+4],[a-13+j*10,b-4],"#d4f7a3",2);}}}
 else if(k==="tree"){ellipse(g,a,b,22,9,"#326c5430");rect(g,a-5,b-36,10,39,"#97623b",3);ellipse(g,a-12,b-43,17,20,"#37a963");ellipse(g,a+12,b-43,18,22,"#268d55");ellipse(g,a,b-61,20,23,"#68cf7b");ellipse(g,a-6,b-67,8,7,"#a4e7a1");}
 else if(k==="flower"){ellipse(g,a,b,17,7,"#338e4d44");line(g,[a,b],[a,b-26],"#288d50",4);ellipse(g,a-7,b-9,8,3,"#55b96a");ellipse(g,a+7,b-14,8,3,"#55b96a");for(let j=0;j<5;j++){const t=j*Math.PI*2/5;ellipse(g,a+Math.cos(t)*8,b-28+Math.sin(t)*8,6,6,c[1]);}ellipse(g,a,b-28,5,5,"#ffd744");}
 else if(k==="wheel"){ellipse(g,a,b-10,15,17,"#26303b");ellipse(g,a,b-10,9,10,"#91a4b7");ellipse(g,a,b-10,4,5,"#e7edf4");}
 else if(k==="car"){const [u,v]=P(x+w/2,y+d/2,0);ellipse(g,u,v+5,45,14,"#34404c30");const wheel=(xx,yy)=>{ellipse(g,xx,yy,9,11,"#26313e");ellipse(g,xx,yy,4,5,"#c0d0df");};const dx=r?-1:1;
 wheel(u-dx*25,v-1);wheel(u+dx*25,v+5);cuboid(g,x+.06,y+.06,.3,w-.12,d-.12,.50,c);cuboid(g,x+(r?.12:.65),y+(r?.65:.12),.8,r?.76:.85,r?.85:.76,.48,["cam","#bfe9ff","#70b6db","#4188b6"]);wheel(u-24,v+9);wheel(u+18,v+17);ellipse(g,u+dx*31,v-2,4,3,"#fff8c0");}
 else if(k==="door"||k==="window"){const isDoor=k==="door",h=isDoor?1.55:1.0;const edge=preview?.5:.03;const side=r?[[x+edge,y],[x+edge,y+1]]:[[x,y+edge],[x+1,y+edge]];const lift=isDoor?0:.65;const q=side.map(v=>P(v[0],v[1],z+lift));const t=side.map(v=>P(v[0],v[1],z+lift+h));polygon(g,[q[0],q[1],t[1],t[0]],c[3]);const lerp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];polygon(g,[lerp(q[0],q[1],.13),lerp(q[0],q[1],.87),lerp(t[0],t[1],.87),lerp(t[0],t[1],.13)],isDoor?c[1]:"#bde8ff");if(isDoor){const m=lerp(q[0],q[1],.72);ellipse(g,m[0],m[1]-14,3,3,"#ffdf66");}else{line(g,lerp(q[0],q[1],.5),lerp(t[0],t[1],.5),c[3],3);line(g,lerp(q[0],t[0],.5),lerp(q[1],t[1],.5),c[3],3);}}
 else if(k==="person"){ellipse(g,a,b,11,5,"#56616a44");rect(g,a-8,b-17,7,17,"#325ba0",3);rect(g,a+1,b-17,7,17,"#325ba0",3);rect(g,a-11,b-33,22,19,c[1],5);line(g,[a-12,b-27],[a-17,b-17],"#f0b481",6);line(g,[a+12,b-27],[a+17,b-17],"#f0b481",6);ellipse(g,a,b-43,10,11,"#f5c295");ellipse(g,a,b-49,10,5,"#68422d");ellipse(g,a-3,b-43,1.3,1.5,"#3d2927");ellipse(g,a+3,b-43,1.3,1.5,"#3d2927");}
 else if(k==="fence"){const q=r?[P(x+.5,y),P(x+.5,y+1)]:[P(x,y+.5),P(x+1,y+.5)];for(const t of q)line(g,t,[t[0],t[1]-22],c[3],7);for(const h of [7,15])line(g,[q[0][0],q[0][1]-h],[q[1][0],q[1][1]-h],c[1],6);}
 // Invisible hit area for thin flat objects only; tall objects are clickable on their visible shapes.
 if(k==="road"||k==="grass")polygon(g,diamond(x,y,z),"transparent","transparent");
 if(!preview&&stackable.has(k))for(const [u,v] of cells(p)){const hit=polygon(g,diamond(u,v,z+1),"transparent","transparent");hit.setAttribute("data-x",u);hit.setAttribute("data-y",v);hit.setAttribute("data-piece",i);}
}
function taskState(){return [pieces.some(p=>p.k==="roof")&&pieces.some(p=>p.k==="door")&&pieces.some(p=>p.k==="window"),pieces.some(p=>p.k==="car")&&pieces.filter(p=>p.k==="road").length>=3,pieces.some(p=>p.k==="tree")&&pieces.filter(p=>p.k==="flower").length>=3];}
function draw(){board.replaceChildren();const sky=el("g",{"pointer-events":"none"});const defs=el("defs",{},sky);const grad=el("linearGradient",{id:"sceneSky",x1:"0",y1:"0",x2:"0",y2:"1"},defs);el("stop",{offset:"0%","stop-color":theme==="beach"?"#83d8f6":"#a1d6f9"},grad);el("stop",{offset:"100%","stop-color":theme==="town"?"#e8e8f7":"#e7faee"},grad);rect(sky,0,0,640,480,"url(#sceneSky)");ellipse(sky,550,60,30,30,"#fff1a0");for(const [x,y] of [[85,68],[250,42],[435,84]]){ellipse(sky,x,y,32,12,"#fff");ellipse(sky,x+17,y-8,20,17,"#fff");ellipse(sky,x+43,y,28,12,"#fff");}if(theme==="beach"){polygon(sky,[[0,270],[640,110],[640,480],[0,480]],"#79cfea");for(let j=0;j<4;j++)line(sky,[10,330+j*27],[150,300+j*27],"#d7f8ff",3);}else if(theme==="town"){for(let j=0;j<8;j++){const h=35+(j*29)%65;rect(sky,j*85,180-h,65,h,"#9eb7d5",5);for(let n=0;n<3;n++)rect(sky,j*85+10+n*17,190-h,8,11,"#e7efff",2);}}else{polygon(sky,[[0,200],[80,118],[160,185],[250,122],[345,185],[460,110],[640,185],[640,480],[0,480]],"#c0e8c5");}ellipse(sky,320,425,285,38,"#325c6430");const land=theme==="beach"?["#f0cf83","#ffe4aa"]:theme==="town"?["#bacbd6","#d9e3e8"]:["#7bca90","#99dca1"];
 const base=diamond(0,0,0,N,N);polygon(board,[base[1],base[2],[base[2][0],base[2][1]+10],[base[1][0],base[1][1]+10]],"#4c876f");polygon(board,[base[2],base[3],[base[3][0],base[3][1]+10],[base[2][0],base[2][1]+10]],"#3e735b");
 for(let n=0;n<15;n++)for(let x=0;x<N;x++){const y=n-x;if(y<0||y>=N)continue;const g=el("g",{"data-x":x,"data-y":y,class:"cell"});polygon(g,diamond(x,y),land[(x+y)%2],"#ffffff66");const [a,b]=P(x+.5,y+.5);ellipse(g,a,b,5,2.7,"#ffffff55");}
 pieces.map((p,i)=>({p,i})).sort((a,b)=>(a.p.x+a.p.y+a.p.w+a.p.d)-(b.p.x+b.p.y+b.p.w+b.p.d)||a.p.z-b.p.z).forEach(o=>drawPiece(o.p,o.i));
 const q=at(pieces,cx,cy),z=q?q.z+1:0;polygon(board,diamond(cx,cy,z),"none","#5636a6").setAttribute("pointer-events","none");
 $("count").textContent=pieces.length+" parça";$("undo").disabled=!undos.length;$("redo").disabled=!redos.length;
 const tasks=taskState();$("stars").textContent=tasks.map(t=>t?"★":"☆").join(" ");["house","drive","garden"].forEach((k,i)=>{$("task-"+k).textContent=(tasks[i]?"✓ ":"○ ")+["Çatılı, kapılı ve pencereli ev","Araba ve 3 yol parçası","1 ağaç ve 3 çiçek"][i];});
}
function say(s){$("status").textContent=s;}
function snapshot(){return {pieces:pieces.map(p=>({...p})),theme};}
function snap(){undos.push(snapshot());redos=[];if(undos.length>60)undos.shift();}
function act(x,y,index){cx=x;cy=y;if(driving){const car=pieces.find(p=>p.k==="car");if(!car){say("Önce bir araba ekle.");return;}const others=pieces.filter(p=>p!==car);const next=[car.r,1-car.r].map(r=>propose(others,"car",x,y,car.c,r)).find(p=>p&&p.z===1);if(!next){say("Araba için yan yana iki boş yol karesi seç.");return;}snap();pieces=others.concat(next);driving=false;controls();draw();say("Araban yeni yerine ulaştı!");return;}if(erase){const p=index!==undefined?pieces[index]:at(pieces,x,y);if(!p||!canRemove(p)){say("Önce üstteki parçayı sök.");return;}snap();pieces.splice(pieces.indexOf(p),1);say("Parça söküldü.");}else{const p=propose(pieces,sel,x,y,col,rot);if(!p){say("Parça buraya sığmıyor. Boş ya da düz bir yer seç.");return;}snap();pieces.push(p);say("Harika! "+spec(sel)[2]+" yerleşti.");}draw();}
function controls(){[...$("parts").children].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.k===sel)));[...$("palette").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===col)));$("add").setAttribute("aria-pressed",String(!erase));$("remove").setAttribute("aria-pressed",String(erase));$("rotate").textContent="↻ Döndür "+(rot?"90°":"0°");$("selected").textContent=spec(sel)[1]+" "+spec(sel)[2]+" · "+colors[col][0];$("theme").value=theme;$("drive").setAttribute("aria-pressed",String(driving));$("add").setAttribute("aria-pressed",String(!erase&&!driving));}
function template(kind){const out=[];const add=(k,x,y,c=0,r=0)=>{const p=propose(out,k,x,y,c,r);if(!p)throw Error("template "+k);out.push(p);};
 if(kind==="city"||kind==="house"){add("wide",1,1,7);add("wide",1,1,1);add("roof",1,1,0);add("door",1,3,6);add("window",2,3,2);add("fence",0,3,6);}
 if(kind==="city"||kind==="car"){for(let x=3;x<8;x++)add("road",x,5,7);add("car",4,5,2);if(kind==="car") {add("wheel",4,3,0);add("wheel",5,3,0);}}
 if(kind==="city"||kind==="garden"){add("tree",5,1,3);add("tree",6,2,3);add("flower",4,1,4);add("flower",4,2,1);add("flower",4,3,5);add("grass",5,2,3);add("person",6,3,5);}
 return out;}
 function applyTemplate(k){driving=false;erase=false;controls();if(pieces.length&&!ask("Mevcut sahne örnekle değiştirilsin mi?"))return;snap();pieces=template(k);draw();say("Örnek hazır! İstediğin parçayı değiştir.");}
 function validate(parsed){const list=Array.isArray(parsed)?parsed:parsed.pieces;if(!Array.isArray(list)||list.length>448)throw Error("save");const out=[];for(const p of list){const k=p.k||"block";if(!known.has(k))throw Error("type");const q=propose(out,k,p.x,p.y,p.c,p.r??0,p.w,p.d);if(!q||q.z!==p.z)throw Error("placement");out.push(q);}return out;}
 colors.forEach((c,i)=>{const b=doc.createElement("button");b.className="swatch";b.style.background=c[1];b.setAttribute("aria-label",c[0]);b.title=c[0];b.onclick=()=>{col=i;erase=false;driving=false;controls();};$("palette").append(b);});
 parts.forEach(p=>{const b=doc.createElement("button");b.className="part";b.dataset.k=p[0];const thumb=el("svg",{viewBox:"235 83 170 180","aria-hidden":"true",class:"part-art"},b);drawPiece({k:p[0],x:0,y:0,z:0,w:p[3],d:p[4],r:0,c:({roof:0,car:2,tree:3,flower:4,door:6,window:2,fence:6,person:5,road:7,grass:3})[p[0]]??1},-1,thumb,true);const name=doc.createElement("span");name.textContent=p[2];b.append(name);b.onclick=()=>{sel=p[0];rot=0;erase=false;driving=false;controls();say("Şimdi oyun alanına dokun.");};$("parts").append(b);});
 board.addEventListener("click",e=>{const t=e.target.closest("[data-x]");if(t){let x=+t.dataset.x,y=+t.dataset.y,index=t.dataset.piece===undefined?undefined:+t.dataset.piece;act(x,y,index);}});
 board.addEventListener("keydown",e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();cx=Math.max(0,Math.min(7,cx+d[0]));cy=Math.max(0,Math.min(7,cy+d[1]));draw();}else if(["Enter"," ","Delete"].includes(e.key)){e.preventDefault();const old=erase,oldDrive=driving;if(e.key==="Delete"){erase=true;driving=false;}act(cx,cy);if(e.key==="Delete"){erase=old;driving=oldDrive;controls();}}});
 $("rotate").onclick=()=>{rot=1-rot;controls();};$("add").onclick=()=>{erase=false;driving=false;controls();say("Parça ekleme modu.");};$("remove").onclick=()=>{erase=true;driving=false;controls();say("Sökmek istediğin parçaya dokun.");};$("drive").onclick=()=>{driving=!driving;erase=false;controls();say(driving?"Arabanı taşımak için iki boş yol karesi olan yere dokun.":"Parça ekleme modu.");};$("undo").onclick=()=>{if(undos.length){const a=undos.pop();redos.push(snapshot());pieces=a.pieces;theme=a.theme;controls();draw();say("Son işlem geri alındı.");}};$("redo").onclick=()=>{if(redos.length){const a=redos.pop();undos.push(snapshot());pieces=a.pieces;theme=a.theme;controls();draw();say("İşlem tekrar uygulandı.");}};$("clear").onclick=()=>{if(pieces.length&&!ask("Yeni boş şehir açılsın mı?"))return;snap();pieces=[];draw();say("Yeni şehir hazır.");};
 $("theme").onchange=()=>{snap();theme=$("theme").value;draw();};["city","house","car","garden"].forEach(k=>$("sample-"+k).onclick=()=>applyTemplate(k));
 $("save").onclick=()=>{try{store.setItem("gokhan-mini-sehir-v2",JSON.stringify({pieces,theme}));say("Şehrin bu cihazda kaydedildi.");}catch{say("Tarayıcı kaydetmeye izin vermedi.");}};
 $("load").onclick=()=>{try{const raw=store.getItem("gokhan-mini-sehir-v2")||store.getItem("gokhan-blok-dunyasi-v1");if(!raw){say("Henüz kayıt yok.");return;}const parsed=JSON.parse(raw),next=validate(parsed);if(pieces.length&&!ask("Kayıtlı şehir açılsın mı?"))return;snap();pieces=next;theme=["park","town","beach"].includes(parsed.theme)?parsed.theme:"park";controls();draw();say("Şehrin açıldı.");}catch{say("Kayıt açılamadı.");}};
 // Show a colorful, editable starter scene on first visit, with no tracking.
 pieces=template("city").filter(p=>!(p.k==="flower"&&p.y!==1)&&!(p.k==="road"&&p.x!==4&&p.x!==5));controls();draw();
 return {propose,template,validate,taskState,get pieces(){return pieces;},get theme(){return theme;},act};
})(document, {getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}, message=>window.confirm(message));
