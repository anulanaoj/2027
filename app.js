const source="<!doctype html>\n"+document.documentElement.outerHTML;
const M=["January","February","March","April","May","June","July","August","September","October","November","December"];
const W=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const monday=d=>addDays(d,-((d.getDay()+6)%7));
const key={year:d=>"y"+d.getFullYear(),month:d=>"m"+iso(d).slice(0,7),week:d=>"w"+iso(monday(d)),day:d=>"d"+iso(d)};
const step=(v,d,n)=>v==="year"?new Date(d.getFullYear()+n,0,1,12):v==="month"?new Date(d.getFullYear(),d.getMonth()+n,1,12):addDays(d,n*(v==="week"?7:1));
let now=new Date(), view="year", date=new Date(Math.max(now.getFullYear(),2027),0,1,12);
if(now.getFullYear()>=2027) date=now;
let items={}, save, remove;
const $=id=>document.getElementById(id);
function el(tag,props,...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
const say=t=>$("status").textContent=t;
function go(v,d){view=v;date=d;try{history.replaceState(null,"","#"+v)}catch(e){}render()}
const list=k=>Object.entries(items).filter(([,i])=>i.s===k).sort((a,b)=>a[1].n-b[1].n);

function row(id,i,v,d){
  const box=el("input",{type:"checkbox",checked:i.d,ariaLabel:"Done: "+i.t});
  box.onchange=()=>put(id,{...i,d:box.checked});
  const later=el("button",{textContent:"later",title:"Move to the next "+v,onclick:()=>put(id,{...i,s:key[v](step(v,d,1))})});
  const del=el("button",{textContent:"✕",ariaLabel:"Delete "+i.t,onclick:()=>{delete items[id];render();remove(id)}});
  return el("li",{className:i.d?"done":""},box,el("span",{textContent:i.t}),...(i.d?[]:[later]),del);
}
function put(id,i){items[id]=i;render();save(id,i)}
function block(v,d,placeholder){
  const k=key[v](d), input=el("input",{className:"add",placeholder,maxLength:200,ariaLabel:placeholder+" "+k});
  input.dataset.k=k;
  input.onkeydown=e=>{const t=input.value.trim();if(e.key==="Enter"&&!e.isComposing&&t){input.value="";put("i"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),{s:k,t,d:false,n:Date.now()})}};
  return el("div",{},el("ul",{},...list(k).map(([id,i])=>row(id,i,v,d))),input);
}
const context=(label,v)=>{const t=list(key[v](date)).filter(([,i])=>!i.d).map(([,i])=>i.t);return el("p",{className:"context",textContent:label+": "+(t.join(", ")||"nothing set yet")})};
const section=(title,body,v,d)=>el("section",{},el("h2",{},v?el("button",{textContent:title,onclick:()=>go(v,d)}):title),body);
const dayName=d=>W[(d.getDay()+6)%7]+" "+d.getDate()+" "+M[d.getMonth()];

function render(){
  if(!save)return;
  const a=document.activeElement, focus=a&&a.dataset.k, draft=focus?a.value:"";
  $("nav").replaceChildren(...["year","month","week","day"].map(v=>{
    const b=el("button",{textContent:v[0].toUpperCase()+v.slice(1),onclick:()=>go(v,date)});
    if(v===view)b.setAttribute("aria-current","page");return b}),
    el("button",{textContent:"Today",onclick:()=>go("day",new Date())}));
  const y=date.getFullYear(), m=date.getMonth(), mon=monday(date), out=$("view");
  const title=view==="year"?String(y):view==="month"?M[m]+" "+y:view==="week"?"Week of "+mon.getDate()+" "+M[mon.getMonth()]:dayName(date);
  out.replaceChildren(el("div",{className:"head"},el("h1",{textContent:title}),
    el("button",{textContent:"‹",ariaLabel:"Previous "+view,onclick:()=>go(view,step(view,date,-1))}),
    el("button",{textContent:"›",ariaLabel:"Next "+view,onclick:()=>go(view,step(view,date,1))})));
  if(view==="year"){
    out.append(el("p",{className:"hint",textContent:"Start with three goals at most. Then give each one a first month."}),block("year",date,"Add a goal for the year"));
    out.append(el("section",{className:"months"},...M.map((name,n)=>{const d=new Date(y,n,1,12);return el("div",{},el("h2",{},el("button",{textContent:name,onclick:()=>go("month",d)})),block("month",d,"Add"))})));
  } else if(view==="month"){
    out.append(context("This year","year"),section("Focus for the month",block("month",date,"Add a step for this month")));
    const cal=el("div",{className:"cal"},...W.map(w=>el("b",{textContent:w.slice(0,3)})));
    const first=new Date(y,m,1,12), lead=(first.getDay()+6)%7;
    for(let i=0;i<lead;i++)cal.append(el("div"));
    for(let n=1;n<=new Date(y,m+1,0).getDate();n++){
      const d=new Date(y,m,n,12), t=list(key.day(d));
      cal.append(el("button",{onclick:()=>go("day",d)},el("span",{textContent:n,className:iso(d)===iso(new Date())?"today":""}),...t.slice(0,2).map(([,i])=>el("small",{textContent:i.t})),...(t.length>2?[el("small",{textContent:"+"+(t.length-2)})]:[])));
    }
    out.append(cal);
  } else if(view==="week"){
    date=date; const th=addDays(mon,3), saved=date;
    const t=list(key.month(th)).filter(([,i])=>!i.d).map(([,i])=>i.t);
    out.append(el("p",{className:"context",textContent:"This month: "+(t.join(", ")||"nothing set yet")}),section("Focus for the week",block("week",saved,"Add a step for this week")));
    for(let i=0;i<7;i++){const d=addDays(mon,i);out.append(section(dayName(d),block("day",d,"Add a task"),"day",d))}
  } else {
    out.append(context("This week","week"),section("Tasks",block("day",date,"Add a task, then press Enter")),el("p",{className:"hint",textContent:"Three tasks is a full day. “later” moves one to tomorrow."}));
  }
  if(focus){const f=out.querySelector('[data-k="'+focus+'"]');if(f){f.value=draft;f.focus({preventScroll:true})}}
}

// Fetches the split assets so the saved copy has no external files. Needs the page served over http(s).
// Skips any asset that is already inlined, so a saved copy can be re-saved when opened from disk.
async function bundle(){
  let html=source;
  if(/<link[^>]*href="styles.css"/.test(html)){
    const css=await fetch("styles.css").then(r=>{if(!r.ok)throw new Error("styles.css");return r.text()});
    html=html.replace(/<link[^>]*href="styles.css"[^>]*>/,()=>"<style>\n"+css+"</style>");
  }
  if(/<script[^>]*src="app.js"/.test(html)){
    const js=await fetch("app.js").then(r=>{if(!r.ok)throw new Error("app.js");return r.text()});
    html=html.replace(/<script[^>]*src="app.js"[^>]*><\/script>/,()=>"<script>\n"+js+"<\/script>");
  }
  return html;
}
// Keeps the chosen file handle across reloads so changes can be written without picking the file again.
const idbOpen=()=>new Promise((ok,no)=>{const r=indexedDB.open("planner",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idbGet=async k=>{const db=await idbOpen();return new Promise((ok,no)=>{const q=db.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})};
const idbSet=async(k,v)=>{const db=await idbOpen();return new Promise((ok,no)=>{const t=db.transaction("kv","readwrite");t.objectStore("kv").put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})};
function local(){
  const storageWarning="This browser is not keeping data for this page. Allow site data in Brave's settings, or use Download backup.";
  const read=t=>{try{return JSON.parse(t)||{}}catch(e){return {}}};
  const inFile=read(document.getElementById("data").textContent);
  let inBrowser={};try{inBrowser=read(localStorage.getItem("planner-desktop"))}catch(e){}
  const best=(inBrowser.at||0)>(inFile.at||0)?inBrowser:inFile;
  items=best.items||{};
  let at=best.at||0, handle=null, queue=Promise.resolve();
  const page=async()=>{const json=JSON.stringify({at,items}).replace(/</g,"\\u003c");
    const html=await bundle();
    return html.replace(/(<script type="application\/json" id="data">)[\s\S]*?(<\/script>)/,(m,a,b)=>a+json+b)};
  const allowed=async h=>(await h.queryPermission({mode:"readwrite"}))==="granted";
  const toFile=()=>queue=queue.then(async()=>{
    if(!await allowed(handle)){say("Press “Save to file” once to allow automatic saving.");return}
    const w=await handle.createWritable();await w.write(await page());await w.close();say("Saved to the file.")})
    .catch(()=>say("Could not write the file. Press “Save to file” again."));
  const write=()=>{at=Date.now();let stored=true;try{localStorage.setItem("planner-desktop",JSON.stringify({at,items}))}catch(e){stored=false}
    if(handle)toFile();else say(!stored?storageWarning:window.showSaveFilePicker?"Not in the file yet. Press “Save to file”.":"Saved in this browser.")};
  save=write;remove=write;
  const btn=$("file");btn.hidden=false;
  if(!window.showSaveFilePicker)btn.textContent="Download backup";
  btn.onclick=async()=>{
    if(window.showSaveFilePicker){
      if(!handle){
        try{handle=await showSaveFilePicker({suggestedName:"planner-desktop.html",types:[{accept:{"text/html":[".html"]}}]})}catch(e){return}
        await idbSet("handle",handle);
      } else if(!await allowed(handle)&&(await handle.requestPermission({mode:"readwrite"}))!=="granted"){
        say("Permission was not granted. Press “Save to file” to try again.");return;
      }
      toFile();
    } else {
      let html;try{html=await page()}catch(e){say("Could not build the backup. Open the planner from its https address, not from a folder on disk.");return}
      const link=el("a",{href:URL.createObjectURL(new Blob([html],{type:"text/html"})),download:"planner-desktop.html"});
      link.click();say("Backup downloaded. Your progress is also saved in this browser.");
    }
  };
  say(window.showSaveFilePicker?"To keep changes in the file, press “Save to file”.":"Progress is saved in this browser.");render();
  try{localStorage.setItem("planner-check","1");localStorage.removeItem("planner-check")}catch(e){say(storageWarning)}
  if(window.showSaveFilePicker)idbGet("handle").then(async h=>{
    if(!h)return;handle=h;
    say(await allowed(h)?"Changes save to your file automatically.":"Press “Save to file” once to allow automatic saving.");
  }).catch(()=>{});
}
async function start(){
  const h=location.hash.slice(1); if(["year","month","week","day"].includes(h))view=h;
  let db=null,uid=null;
  try{if(window.claude){db=await claude.use("db");const u=await claude.use("user");uid=u&&await u.id()}}catch(e){}
  if(!db||!uid)return local();
  const base="data/users/"+uid, fail=()=>say("That change was not saved. Reload and try again.");
  const queue={}, chain=(id,f)=>queue[id]=(queue[id]||Promise.resolve()).then(f).catch(fail);
  const timer=setTimeout(()=>say("Still loading. Check your connection."),10000);
  db.collection(base).onSnapshot(s=>{
    clearTimeout(timer);
    items={};s.docs.forEach(d=>items[d.id]={...d.data()});
    save=(id,i)=>chain(id,()=>db.doc(base+"/"+id).set(i));
    remove=id=>chain(id,()=>db.doc(base+"/"+id).delete());
    say("Saved privately to your account.");render();
  },()=>{clearTimeout(timer);say("Your planner could not load. Reload to try again.")});
}
start();
