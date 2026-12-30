// Floor 01. The scene uses original pixel artwork and an optional seating plan.
const $=id=>document.getElementById(id);
const colors=new Map(Object.entries({
  dormant:"#a2b2cf", assigned:"#ffd26e", "working-observed":"#60e9cb",
  submitted:"#74bdff", review:"#c6a8ff", blocked:"#ff8389", accepted:"#97e38c",
  observed:"#ff9cd0", pending:"#f6bc96", superseded:"#b9afc9", unknown:"#d7d4da"
}));
const color=s=>colors.get(s)||colors.get("unknown");
const title=s=>escapeText(s==="working-observed"?"Work observed":s);
const icons={
 person:"M3 9 12 4 21 9 12 14Z M3 13l9 5 9-5 M3 17l9 5 9-5",
 tasks:"M3 6l2 2 4-5 M12 6h9 M3 16l2 2 4-5 M12 16h9",
 events:"M4 11a8 8 0 1 1 2 7 M4 5v6h6 M12 8v5l3 2",
 minus:"M5 12h14",plus:"M5 12h14 M12 5v14",fit:"M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
 pause:"M8 5v14 M16 5v14",play:"M6 4l13 8-13 8Z",stop:"M5 5h14v14H5Z",
 shield:"M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z M8 12l3 3 5-6"
};
function icon(key){
 return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>';
}
// Original vector tile kit. The back wall is 80 units above a slanted floor.
const ink="#202039", timber="#885447", cream="#fff2ce";
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const group=(x,y,s,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const escapeText=value=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const label=(x,y,t,c,size=17)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Trebuchet MS,sans-serif" font-size="${size}" font-weight="bold" fill="${c}">${escapeText(t)}</text>`;
const star=path("M-1 -6h2v5h5v2H1v5h-2V1h-5v-2h5Z","#ffe5b0");
const sky=repeat(155,i=>group((i*677)%1200,(i*i*31+i*13)%740,i%13?rect(0,0,2,2,"#acb8ed"):star))+
 oval(106,174,42,42,"#ffdf9c19")+oval(106,174,32,32,"#ffdf9c24")+oval(106,174,24,24,"#ffdc98")+
 repeat(2,l=>repeat(26,i=>{
 let h=115+(i*173+l*49)%245-l*70,x=i*50-16,y=810-h;
 return group(x,y,rect(7,-13,28,15,l?"#151e37":"#323659")+rect(1,0,51,h+90,l?"#151e37":"#323659")+
 repeat(30,j=>j*13%17>8&&Math.floor(j/3)*22<h?rect(8+j%3*13,9+Math.floor(j/3)*22,6,9,(i+j)%3?"#7377a9":"#ffc488"):""));
 }));
function plant(x,y,k=1){
 return group(x,y,oval(0,1,27,9,"#432f4940")+rect(-3,-49,6,42,"#386456")+
 path("M0 -19Q-50 -31 -28 -55Q-5 -56 0 -19M2 -28Q-6 -63 25 -58Q30 -29 2 -28","#298071")+
 path("M0 -27Q-29 -60 -6 -75Q15 -61 0 -27M0 -21Q21 -52 34 -38Q31 -20 0 -21M-1 -19Q-38 -13 -32 -37Q-12 -44 -1 -19","#69bf78")+
 path("M-9 -42Q-20 -67 -6 -75L1 -64Z M10 -29L34 -38L23 -28Z","#b9dc76")+
 path("M-17 -22H17L12 0H-12Z","#b86c59")+rect(-18,-24,36,7,"#ffdfac",2)+rect(-10,-17,13,14,"#ea9e70"),k);
}
function windowTile(x){
 return group(x,14,rect(0,0,78,58,ink,3)+rect(4,4,70,47,"url(#glass)")+
 repeat(6,i=>rect(4+i*12,23+(i*7)%15,10,28-i*7%15,"#5b557e")+rect(7+i*12,26+i*7%15,3,4,"#ffd28f"))+
 rect(37,1,4,53,ink)+rect(3,19,71,3,ink)+rect(-3,53,84,6,"#f2c48a",1));
}
function shelf(x,y){
 return group(x,y,rect(0,0,78,62,"#774555")+repeat(2,i=>rect(5,4+i*29,68,24,ink)+
 repeat(7,j=>rect(7+j*9,8+i*29+j%3*3,7,20-j%3*3,["#79bdb4","#ce7760","#ffd28a","#a693bb"][(j+i)%4])))+rect(-3,-3,84,6,"#ffce90"));
}
function couch(x,y,c){
 return group(x,y,oval(0,2,55,12,"#24204040")+rect(-47,-51,100,55,ink,10)+rect(-44,-48,94,44,c,8)+
 rect(-44,-27,94,21,"#31234454",7)+rect(-51,-22,100,23,ink,6)+rect(-47,-20,92,15,c,5)+
 rect(-52,-31,13,30,c,4)+rect(39,-31,13,30,c,4)+rect(-30,-42,25,20,cream,4)+rect(12,-42,19,20,"#f7a274",4));
}
// Each portrait has its own palette, hairstyle and accessory.
const palette=[
  [2, "332539", "eea24d", 1, "crown"],
  [1, "6c4268", "54b6ac", 4, "clip"],
  [3, "271e34", "7897ce", 2, "specs"],
  [0, "975e44", "a886c8", 3, "specs"],
  [2, "3c334c", "3c9382", 0, "phones"],
  [1, "963956", "cb6156", 5, "specs"],
  [0, "d27042", "d14e70", 1, "cap"],
  [3, "372941", "6a81bd", 0, "visor"],
  [2, "552946", "eb7967", 4, "specs"],
  [1, "938595", "428ea2", 3, "specs"],
  [3, "372334", "d57948", 3, "cap"],
  [1, "382c57", "2bbca9", 2, "phones"],
  [0, "985135", "578ac9", 0, "specs"],
  [2, "262740", "7076af", 3, "visor"],
  [3, "432847", "cb5b88", 5, "clip"],
  [0, "914446", "46a192", 1, "clip"],
  [1, "306654", "9ebf54", 2, "sprig"],
  [2, "543c69", "db73a1", 4, "phones"],
  [0, "503c50", "777dd6", 0, "cap"],
  [1, "473450", "9a79d3", 1, "specs"],
  [3, "202035", "459392", 2, "visor"],
  [2, "673540", "d65858", 3, "specs"],
  [0, "b8505b", "8b76cc", 5, "clip"],
  [3, "42293e", "489baf", 4, "phones"],
  [1, "354b68", "eb8b49", 2, "cap"],
  [2, "513544", "697f99", 0, "specs"]];
function portraitStyle(id){
 const pick=current.floor?.portraits?.[id];
 if(Number.isInteger(pick) && palette[pick])return palette[pick];
 const i=current.employees.findIndex(p=>p.id===id);
 return palette[1+i%(palette.length-1)];
}
function sprite(id){
 const [tone,h,c,hair,a]=portraitStyle(id),skin=["#ffdfb1","#fbb584","#cd815a","#99513e"][tone],coat="#"+c,locks="#"+h;
 const hairdo=[
 "M-6 -4v-5h3v-2h3v2h5v2h2v5H4v-3H0v1Z",
 "M-7 -2v-6h2v-2h7v1h3v2h2v6H4v-4H1v1h-5v2Z",
 "M-7 -1v-5h-1v-2h3v-2h2v1h2v-2h4v2h3v2h2v3H5v-1H2v1h-6v3Z",
 "M-6 -3v-5h2v-1h8v1h2v5H4v-3h-8v3Z",
 "M-6 -1v-7h2v-2h2v-3h5v4h2v2h2v7H5v-4H2v-1h-5v2h-2v2Z",
 "M-7 0v-7h2v-2h3v-1h5v2h3v2h1v7H5v-3H2v-2H0v-1h-4v5Z"
 ];
 let s=rect(-6,-7,12,11,ink)+rect(-5,-8,10,13,ink)+
 (hair===1||hair>=4?rect(-7,-5,14,13,locks):"")+
 rect(-5,5,10,6,ink)+rect(-6,6,12,4,ink)+rect(-5,6,10,4,coat)+rect(-4,5,8,6,coat)+
 rect(-1,5,2,3,cream)+rect(-6,8,2,2,skin)+rect(4,8,2,2,skin)+
 rect(-5,-5,10,8,skin)+rect(-4,3,8,1,skin)+rect(-6,0,12,2,skin)+
 path(hairdo[hair],locks)+rect(-3,-1,1.5,2,ink)+rect(2,-1,1.5,2,ink)+
 rect(-1,2,2,0.7,"#823e47")+rect(-5,1,2,1,"#df746980")+rect(4,1,1,1,"#df746980");
 if(hair===3)s+=path("M-5 1h1v1h1v1h6v-1h1v-1h1v3H3v1h-6V4h-2Z",locks);
 const addons={
 crown:path("M-6 -7v-6l4 3 2-5 3 5 3-3v6Z","#ffc247")+rect(-1,-10,2,2,"#f45151"),
 specs:'<path d="M-5 -2h4v3h-4ZM1 -2h4v3H1ZM-1 -1h2" stroke="#27263c" stroke-width="0.8" fill="none"/>',
 visor:rect(-6,-2,12,3,ink)+rect(-4,-1,8,1,"#75f6ef"),
 phones:'<path d="M-7 0v-7l3-3h8l3 3v7" stroke="'+coat+'" fill="none" stroke-width="1.5"/>'+rect(-8,-3,3,5,coat)+rect(6,-3,3,5,coat)+rect(-8,-2,1,3,cream),
 cap:rect(-6,-10,12,5,coat)+rect(-5,-6,13,2,"#ffcf7c"),
 clip:rect(3,-7,4,2,"#ffcb70")+rect(4,-8,2,4,"#fff09a"),
 sprig:path("M0 -9v-3h-3v-3h3v2h1v-2h4v3H2v3Z","#a5df68")
 };
 return s+addons[a];
}
function desk(id,c){
 return oval(0,-8,56,14,"#40294850")+rect(-12,-69,54,51,ink,7)+rect(-8,-65,46,45,"#465070",6)+
 group(15,-56,sprite(id),3.15)+rect(-44,-20,8,20,ink)+rect(33,-20,8,20,ink)+
 rect(-49,-24,96,17,timber,2)+rect(-49,-23,96,5,"#f9b871")+
 path("M-49 -24l11 -14h94L47 -24Z","#ffe1a1")+rect(-42,-35,32,4,timber)+
 rect(-29,-51,5,18,ink)+rect(-46,-61,40,26,ink,3)+rect(-43,-58,34,20,"#465479",1)+
 path("M-42 -58h25l-18 20h-7Z","#586990")+rect(-28,-50,5,4,c)+
 path("M-4 -26h34l4 -6H0Z","#8e7a7c")+rect(37,-41,10,12,cream,2)+rect(45,-39,5,6,cream,2)+rect(38,-41,8,3,"#996454");
}

const themes=["#ffbf69","#79dfc4","#bcabff","#6bdeef","#f2a2cd","#f98974"];
let coords={},floorHeight=810, floorWidth=1390;
function layout(){
 const plan=(current.floor?.rooms||[]).map(([name,seats])=>[name,seats.slice()]);
 const homes=new Map();
 plan.forEach(([,seats],i)=>seats.forEach(id=>{if(id)homes.set(id,i)}));
 const byName=new Map(current.employees.map(p=>[p.name,p.id]));
 for(const p of current.employees){
   if(homes.has(p.id))continue;
   const parent=homes.get(byName.get(p.manager));
   const name=p.room || plan[parent]?.[0] || "STUDIO";
   let i=plan.findIndex(([room,seats])=>room===name && seats.includes(null));
   if(i<0)i=plan.push([name,Array(6).fill(null)])-1;
   const seats=plan[i][1];
   seats[seats.indexOf(null)]=p.id;
   homes.set(p.id,i);
 }
 const columns=Math.min(3,plan.length);
 floorWidth=columns*420+130;
 floorHeight=54+378*Math.ceil(plan.length/columns);
 return plan.map(([name,seats],i)=>{
   const row=Math.floor(i/columns), col=i%columns;
   const offset=32+Math.round(98*(1-row/Math.max(1,Math.ceil(plan.length/columns)-1)));
   let x=100+Math.round(offset/5)+420*col, w=412;
   if(current.floor?.bounds?.[i]) [x,w]=current.floor.bounds[i];
   return [x,32+row*378,w,themes[i%themes.length],name,Math.ceil(seats.length/2),seats];
 });
}
function equipment(x,y,c){
 return group(x,y,oval(0,0,40,10,"#22182750")+path("M-31 -72l11 -10h51v68L20 0h-51Z",ink)+
 path("M-29 -71l10 -8h47l-9 8Z","#7086a0")+rect(-27,-68,46,65,"#435979")+
 repeat(4,i=>rect(-24,-64+15*i,40,12,ink,2)+rect(-20,-60+15*i,16,3,"#66688a")+
 rect(4,-60+15*i,3,3,c)+rect(10,-60+15*i,3,3,"#ffc96b")));
}
let furnishings="";
function room(data,index){
 const [x,y,w,c,name,n,seats]=data;
 let art=path(`M-90 351H${w-90}L${w} 83v25l-90 268H-90Z`,ink)+rect(-87,351,w-6,20,"#574057")+
 rect(-85,356,w-11,4,c)+repeat(Math.floor(w/34),i=>rect(-76+i*33,363,16,5,"#322843"))+
 '<g transform="translate(0 82) skewX(-18.435)">'+rect(0,0,w,271,ink)+
 repeat(15,i=>rect(3,3+i*17.8,w-6,17.6,["#d59870","#e9af79","#e3a476","#eeb57e"][(i+index)%4])+
 repeat(Math.floor(w/100),j=>rect(13+(i*51+j*97)%(w-22),4+i*17.8,2,16,"#bb8065")))+
 rect(16,25,w-32,223,ink,9)+rect(19,28,w-38,217,c,7)+rect(24,33,w-48,207,"#52415c",6)+
 rect(29,38,w-58,197,"#ffffff10",4)+repeat(6,i=>rect(40+i*(w-70)/6,129,17,3,c))+"</g>"+
 rect(-3,-5,w+6,95,ink,3)+rect(1,0,w-2,82,"#865969")+rect(2,1,w-4,9,c)+
 repeat(Math.floor(w/18),i=>rect(3+i*18,10,3,71,"#744958"))+
 path("M-3 -5l-90 270v87l95 -267Z",ink)+path("M-4 9l-84 256v66L-4 81Z","#6c485d")+
 path("M-4 -6l-92 270h8L3 -6Z",c)+rect(-1,77,w,6,"#c48167");
 if(w>315)art+=windowTile(9)+(index%2?shelf(w-87,14):windowTile(w-87));
 else art+=plant(29,79,.65)+plant(w-27,79,.65);
 let sign=Math.min(186,w-184);
 if(w<315)sign=136;
 art+=rect(w/2-sign/2,19,sign,47,ink,5)+rect(w/2-sign/2+4,23,sign-8,39,c,3)+
 label(w/2,49,name,ink,name.length>12?16:18);
 const shell=group(x,y,art);
 art="";
 seats.forEach((id,i)=>{
  const row=Math.floor(i/n),cx=Math.round((w/n)*(i%n+.5)-35-row*40),cy=row?319:192;
  if(!id){
   art+=index===2&&i!==4?equipment(cx,cy-3,c):i===4||i===3&&index%2?couch(cx,cy-8,c):plant(cx,cy-5,1.18);
   return;
  }
  coords[id]={x:x+cx,y:y+cy,room:name,c};
  const person=people[id],display=id===current.floor?.chair?.id?person.name.split(" ")[0]+" ★":person.name;
  art+=`<g class="person" id="p-${id}" role="button" tabindex="0" transform="translate(${cx} ${cy})">
  <rect x="-55" y="-103" width="112" height="130" fill="transparent"/>
  <ellipse class="ring" cx="0" cy="-11" rx="55" ry="22" fill="#ffdb6330" stroke="#ffe27a" stroke-width="4"/>
  ${desk(id,c)}
  <path class="pointer" d="M-39 -87h26l-13 13Z" fill="#ffdf79" stroke="#352d49" stroke-width="3"/>
  <rect class="plate" x="-53" y="0" width="106" height="29" rx="7" fill="#1c2139" stroke="#665071" stroke-width="2"/>
  <circle class="flag" cx="-41" cy="14.5" r="5" fill="#fff"/>
  ${label(7,21,display.length>9?display.slice(0,7)+"…":display,cream,19)}
  </g>`;
 });
 if(w>340&&n===2)art+=plant(w/2-34,225,.84);
 furnishings+=group(x,y,art);
 return shell;
}
let current,people={},selected,zoom=1,scale=1;
let viewport,drawing,observer;
function build(initial){
 const focused=document.activeElement?.closest(".person")?.id;
 const plan=layout();
 coords={};furnishings="";
 $("find").options.length=0;

 drawing.setAttribute("viewBox","0 0 "+floorWidth+" "+floorHeight);
 drawing.setAttribute("aria-label",plan.length+" rooms");
 drawing.innerHTML='<defs><linearGradient id="glass" x2="0" y2="1"><stop stop-color="#595b9c"/><stop offset=".6" stop-color="#fa9187"/><stop offset="1" stop-color="#ffcf89"/></linearGradient></defs>'+
 oval(floorWidth/2,floorHeight-82,floorWidth*.46,73,"#070d2859")+plan.map(room).join("")+furnishings+
 '<g id="packet" visibility="hidden">'+oval(0,0,31,31,"#fce99333")+rect(-19,-14,38,28,ink,4)+rect(-16,-11,32,22,"#ffdb77",2)+path("M-16 -10L0 3l16 -13Z",ink)+path("M-15 -11L0 -1l15 -10Z",cream)+'</g>';
 for(const id of Object.keys(coords)){
  const node=$("p-"+id);
  const plate=node.querySelector("text");
  if(plate.getComputedTextLength()>82){
   plate.setAttribute("textLength","82");
   plate.setAttribute("lengthAdjust","spacingAndGlyphs");
  }
  node.addEventListener("focus",()=>choose(id,false));
  node.addEventListener("click",()=>choose(id,true));
  node.addEventListener("keydown",e=>{
   if(["Enter"," "].includes(e.key)){e.preventDefault();choose(id,true)}
  });
 }
 for(const p of Object.values(people).sort((a,b)=>a.name.localeCompare(b.name))){
  $("find").add(new Option(p.name,p.id));
 }
 $("mapInfo").textContent=current.employees.length+" staff · "+plan.length+" rooms";
 if(!initial&&zoom!==1)zoom=scale/fitScale();
 resize(initial);
 if(focused)($(focused)||$("p-"+selected)).focus({preventScroll:true});
}
function center(id){
 const p=coords[id];
 if(!p)return;
 viewport.scrollLeft=p.x*scale-viewport.clientWidth/2;
 viewport.scrollTop=(p.y-(p.y%378<275?12:60))*scale-viewport.clientHeight/2;
}
function fitScale(){return Math.min(viewport.clientWidth/floorWidth,viewport.clientHeight/floorHeight)}
function resize(initial=false){
 const fit=fitScale();
 if(initial)zoom=viewport.clientWidth<700?Math.max(1,Math.min(.9,viewport.clientHeight/395)/fit):1;
 zoom=Math.max(1,Math.min(zoom,Math.max(2,1.65/fit)));
 scale=fit*zoom;
 drawing.setAttribute("width",Math.floor(floorWidth*scale));
 drawing.setAttribute("height",Math.floor(floorHeight*scale));

 $("minus").disabled=zoom===1;
 $("plus").disabled=scale>=1.65;
 center(selected);
}
function bind(){
$("fit").onclick=()=>{zoom=1;resize()};
$("plus").onclick=()=>{zoom*=1.35;resize()};
$("minus").onclick=()=>{zoom/=1.35;resize()};
$("find").onchange=e=>{choose(e.target.value,false);center(selected)};
$("pause").onclick=()=>toggle(!paused);
$("replay").onclick=()=>animation?finish():play(record(current?.events.at(-1)),true);
}
const when=e=>new Date(e.utc).toISOString().slice(0,19).replace("T"," ")+" UTC";
const eventLabel=e=>escapeText(people[e.role_id].name)+" · "+title(e.state)+" · "+escapeText(e.task_id);
const findEvent=id=>current.events.slice().reverse().find(e=>e.role_id===id);
function status(id){
 const e=findEvent(id);
 if(e)return e.state;
 const state=people[id].registry;
 return state==="rehearsal-designated"?"unknown":(state||"unknown");
}
function markSelection(){
 document.querySelectorAll(".person").forEach(n=>{
  n.classList.toggle("chosen",n.id==="p-"+selected);
  n.setAttribute("aria-pressed",n.id==="p-"+selected);
 });
}
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
let paused=reduce.matches,animation=null;
function pauseLabel(){
 $("pause").innerHTML=icon(paused?"play":"pause")+"<span>"+(paused?"Resume":"Pause")+"</span>";
 $("pause").setAttribute("aria-pressed",paused);
 $("pause").title=paused?"Resume motion":"Pause motion";
 $("pause").setAttribute("aria-label",$("pause").title);
}
function stream(){
 const e=animation?.event||current.events.at(-1);
 $("replay").disabled=!e;
 $("replay").innerHTML=animation?icon("stop")+" End":icon("events")+" Replay";
 const heading=animation?(animation.replay?"Replay":"New record")+(!animation.event.movement?" · Static record":paused?" · Motion paused":""):"Last event";
 $("eventText").innerHTML=e?"<small>"+heading+" · "+when(e)+"</small>"+eventLabel(e):"No recorded events";
}
function finish(){
 if(!animation)return;
 cancelAnimationFrame(animation.frame);
 $("p-"+animation.event.role_id).classList.remove("mark");
 $("packet").setAttribute("visibility","hidden");
 animation=null;stream();
}
function tick(now){
 const a=animation;
 if(!a||paused||!a.event.movement)return;
 a.elapsed+=a.last===null?0:Math.min(now-a.last,100);
 a.last=now;
 const p=coords[a.event.role_id],t=Math.min(a.elapsed/1250,1);
 // A recorded envelope descends to one desk. No inferred sender or invented journey.
 const dy=31*(1-t)**3,dx=-28-21*Math.sin(Math.PI*t);
 $("packet").setAttribute("transform",`translate(${p.x+dx} ${p.y-74-dy}) scale(${1-.32*t})`);
 $("packet").setAttribute("visibility","visible");
 if(a.elapsed>=2450)finish();
 else a.frame=requestAnimationFrame(tick);
}
function play(event,replay){
 finish();
 if(!event)return;
 if(replay){
  choose(event.role_id,false);center(event.role_id);
  if(innerWidth<=910)$("viewport").scrollIntoView({block:"center"});
 }
 animation={event,replay,elapsed:0,last:null};
 stream();
 // Historical and inconsistent records can be read without suggesting a live delivery.
 if(!event.movement)return;
 $("p-"+event.role_id).classList.add("mark");
 if(!paused)animation.frame=requestAnimationFrame(tick);
}
function toggle(value){
 paused=value;pauseLabel();
 if(animation){
  cancelAnimationFrame(animation.frame);animation.last=null;
  if(!paused&&animation.event.movement)animation.frame=requestAnimationFrame(tick);
  stream();
 }
}

const dot = state => '<svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="'+color(state)+'"/></svg> ';
const action = (key,value,label) => '<button data-'+key+'="'+escapeText(value)+'">'+escapeText(label)+'</button>';
function choose(id,reveal){
 if(!people[id])return;
 if(animation && animation.event.role_id!==id)finish();
 selected=id;
 markSelection();
 $("find").value=id;
 const p=people[id],e=findEvent(id),t=current.tasks.find(row=>row.task===e?.task_id);
 const chair=current.floor?.chair?.id===id;
 $("details").innerHTML='<div class="line caps">Desk details <span>'+escapeText(id)+'</span></div>'+
 '<div class="identity"><svg class="portrait" viewBox="-14 -17 28 29" aria-hidden="true">'+rect(-14,-17,28,29,coords[id].c+"33")+sprite(id)+'</svg>'+
 '<div><h2>'+escapeText(p.name)+'</h2><p>'+escapeText(p.position)+'</p>'+
 (chair?'':dot(status(id))+title(status(id)))+'</div></div>'+
 (chair?'':'<div class="actions">'+action("thread",id,"Open thread")+action("prepare",id,"Draft handoff")+'</div>')+
 '<dl><dt>Room</dt><dd>'+escapeText(coords[id].room)+'</dd><dt>Reports to</dt><dd>'+escapeText(p.manager)+'</dd>'+
 (p.registry?'<dt>Registry</dt><dd>'+escapeText(p.registry)+'</dd>':'')+
 (t?'<dt>Last task</dt><dd>'+escapeText(t.task)+'</dd><dt>Task status</dt><dd>'+title(t.state)+'</dd>':'')+'</dl>'+
 '<div class="caps">Last observation</div>'+
 (e?'<p>'+escapeText(e.kind)+' · '+title(e.state)+'</p><small>'+escapeText(e.id)+' · '+when(e)+'</small>'+
 '<div class="actions">'+action("task",e.task_id,"Open task")+action("play",e.id,"Replay record")+'</div>':'<p>No record for this desk.</p>')+
 '<small>Desk colors reflect the latest observation or registry entry. Current activity is unverified.</small>';
 if(reveal && innerWidth<=910)$("details").scrollIntoView({block:"nearest"});
}
function motion(event,data){
 const latest=data.events.slice().reverse().find(e=>e.role_id===event.role_id);
 const t=data.tasks.find(row=>row.task===event.task_id);
 return latest===event && t?.state===event.state && t.queue!=="check queue" &&
  ((event.kind==="assignment" && event.state==="assigned") ||
   (event.kind==="handoff" && ["assigned","working-observed","review"].includes(event.state)));
}
function record(e){return e && {...e,movement:motion(e,current)};}
export function unmount(){
 observer?.disconnect();
 if(animation)finish();
 current=null;
}
export function showOffice(data,focus,replay){
 const old=current;
 const initial=!old || !$("drawing");
 if(!initial && !focus && !replay && old.events.length===data.events.length &&
   ["employees","tasks","events","floor"].every(k=>JSON.stringify(old[k])===JSON.stringify(data[k])))return;
 if(animation)finish();
 current=data;
 people=Object.fromEntries(data.employees.map(p=>[p.id,p]));
 if(data.floor?.chair)people[data.floor.chair.id]=data.floor.chair;
 if(people[focus])selected=focus;
 if(!people[selected])selected=data.employees[0].id;
 if(initial){
  $("view").innerHTML='<section id="floor" aria-label="Office floor">'+
   '<svg id="skyline" viewBox="0 0 1200 900" preserveAspectRatio="none" aria-hidden="true">'+sky+'</svg>'+
   '<div class="controls"><div><h1>Floor 01</h1><small id="mapInfo"></small></div>'+
   '<div class="actions"><select id="find" aria-label="Find a person"></select>'+
   ['minus','plus','fit'].map((k,i)=>'<button id="'+k+'" aria-label="'+['Zoom out','Zoom in','Fit whole floor'][i]+'">'+icon(k)+'</button>').join('')+
   '<button id="pause"></button></div></div>'+
   '<div id="viewport" role="region" aria-label="Office map. Scroll to explore or tab through desks."><svg id="drawing" role="group"></svg></div>'+
   '<div class="legend">'+Array.from(colors.keys(),s=>'<span>'+dot(s)+title(s)+'</span>').join('')+'</div>'+
   '<div class="stream"><div id="eventText" aria-live="polite"></div><button id="replay"></button></div></section>'+
   '<section id="inspector"><div id="details"></div><div class="guard">Read-only records · No automatic dispatch</div></section>';
  if(data.policy)document.querySelector('.guard').innerHTML='<button data-page="policy">Model routes →</button> · General dispatch held';
  viewport=$("viewport");drawing=$("drawing");
  bind();pauseLabel();
  let narrow=viewport.clientWidth<700;
  observer?.disconnect();
  observer=new ResizeObserver(()=>{
    if(!current || !viewport.clientWidth || !viewport.clientHeight)return;
    const next=viewport.clientWidth<700;
    resize(next!==narrow); narrow=next;
  });
  observer.observe(viewport);
 }
 if(initial || JSON.stringify(old.employees)!==JSON.stringify(data.employees))build(initial);
 for(const p of Object.values(people)){
   const node=$("p-"+p.id);
   node.querySelector('.flag').setAttribute('fill',color(status(p.id)));
   node.setAttribute('aria-label',p.name+' · '+p.position+' · '+status(p.id));
 }
 choose(selected,false);
 stream();
 if(focus)center(selected);
 if(replay)play(record(data.events.find(e=>e.id===replay)),true);
 else if(!initial && !paused && !document.hidden && data.events.length>old.events.length &&
   old.events.every((e,i)=>e.id===data.events[i].id)){
    const candidate=data.events.slice(old.events.length).reverse().find(e=>motion(e,data));
    if(candidate)play(record(candidate),false);
 }
}
reduce.addEventListener("change",e=>{paused=e.matches;if(current)toggle(paused)});
