/* Earnup — Automatable Earning Apps Research app */
var DATA=[],TOP=[],PATHS=[],CMP=[],STACKS=[];
var FAVS=JSON.parse(localStorage.getItem('earnup-favs')||'[]');

function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function aiTag(v){if(v==="yes")return '<span class="tag ai-yes">AI allowed · labelled</span>';if(v==="no")return '<span class="tag ai-no">AI banned</span>';return '<span class="tag">AI: mixed / limited</span>'}
function stTag(v){if(v==="closed")return '<span class="tag warn">Closed / paused — do not start</span>';if(v==="gate")return '<span class="tag warn">Application / curated / invite</span>';return '<span class="tag">Open</span>'}
function fav(name){return FAVS.indexOf(name)>=0}
function toggleFav(name){var i=FAVS.indexOf(name);if(i>=0)FAVS.splice(i,1);else FAVS.push(name);localStorage.setItem('earnup-favs',JSON.stringify(FAVS));render();}

/* ---------- data ---------- */
fetch('data.json').then(function(r){return r.json()}).then(function(d){
  DATA=d.directory||[];TOP=d.top||[];PATHS=d.pathways||[];CMP=d.compare||[];STACKS=d.stacks||[];
  boot();
}).catch(function(){document.body.insertAdjacentHTML('beforeend','<p style="color:var(--red)">Earnup could not load data.json — open this folder over a local server or on GitHub Pages.</p>')});

function boot(){
  renderTop();renderPathways();renderStacks();renderCompareTable();fillLanes();fillPathSelect();fillCheckerTypes();
  bind();
}
function fillLanes(){
  var seen=[];DATA.forEach(function(d){if(seen.indexOf(d.lane)<0)seen.push(d.lane)});
  document.getElementById("lane").innerHTML='<option value="">All lanes</option>'+seen.map(function(l){return '<option>'+esc(l)+'</option>'}).join("");
}

/* ---------- top 10 ---------- */
function renderTop(){
  document.getElementById("top10").innerHTML=TOP.map(function(t,i){return '<div class="topcard"><div class="rank">'+(i+1)+'</div><div><h3>'+esc(t.n)+'</h3><p>'+esc(t.w)+'</p><p class="pay">'+esc(t.p)+' · '+esc(t.r)+'</p></div></div>'}).join("");
}
/* ---------- pathways + stacks (verbatim) ---------- */
function renderPathways(){
  document.getElementById("pathways-list").innerHTML=PATHS.map(function(p){return '<div class="path"><h3>'+esc(p.title)+'</h3><ol class="steps">'+p.steps.map(function(s){return '<li>'+esc(s)+'</li>'}).join("")+'</ol><p class="earn">'+esc(p.earn)+'</p></div>'}).join("");
}
function renderStacks(){
  document.getElementById("stacks-list").innerHTML=STACKS.map(function(s){return '<div class="stack"><h3>'+esc(s.title)+'</h3><p>'+esc(s.desc)+'</p><ul>'+s.items.map(function(i){return '<li>'+esc(i)+'</li>'}).join("")+'</ul></div>'}).join("");
}
function renderCompareTable(){
  document.getElementById("compare-table").innerHTML=CMP.map(function(r){return '<tr><td>'+esc(r.lane)+'</td><td><b>'+esc(r.option)+'</b></td><td>'+esc(r.keep)+'</td><td>'+esc(r.best)+'</td><td>'+esc(r.watch)+'</td></tr>'}).join("");
}

/* ---------- directory ---------- */
var SORTFN={ "name-asc":function(a,b){return a.n.localeCompare(b.n)}, "name-desc":function(a,b){return b.n.localeCompare(a.n)}, "lane":function(a,b){return (a.lane||'').localeCompare(b.lane||'')||a.n.localeCompare(b.n)}, "status":function(a,b){var m={open:0,gate:1,closed:2};return (m[a.st]||3)-(m[b.st]||3)||a.n.localeCompare(b.n)} };

function render(){
  var q=document.getElementById("q").value.toLowerCase(),lane=document.getElementById("lane").value,ai=document.getElementById("ai").value,st=document.getElementById("status").value,sort=document.getElementById("sort").value;var ac=document.querySelector(".controls .chip.active");var quick=ac?ac.getAttribute("data-quick"):null;
  var out=DATA.filter(function(d){
    if(lane&&d.lane!==lane)return false; if(ai&&d.ai!==ai)return false; if(st&&d.st!==st)return false;
    if(quick==="api"&&!/API|FTP|SFTP|FTPS/i.test(d.route))return false;
    if(quick==="open-ai"&&!(d.st==="open"&&d.ai==="yes"))return false;
    if(quick==="fav"&&FAVS.indexOf(d.n)<0)return false;
    if(q&&(d.n+" "+d.lane+" "+d.auto+" "+d.pay+" "+d.rules).toLowerCase().indexOf(q)===-1)return false;
    return true;
  });
  out=out.slice().sort(SORTFN[sort]||SORTFN["name-asc"]);
  document.getElementById("cards").innerHTML=out.map(function(d){
    var src=d.src?'<div class="src">Source: <a href="'+esc(d.src)+'" target="_blank" rel="noopener">'+esc(d.src)+'</a></div>':'<div class="src">Source: no usable Dec 2026 source found in this run (see Could not verify).</div>';
    var star=fav(d.n)?'★':'☆';
    return '<article class="card" data-name="'+esc(d.n)+'"><div><div class="lane">'+esc(d.lane)+' · Index-sourced</div><h3>'+esc(d.n)+' <button type="button" class="star" data-star="'+esc(d.n)+'">'+star+'</button></h3></div><div class="tags">'+aiTag(d.ai)+stTag(d.st)+'<span class="tag">'+esc(d.route)+'</span></div><dl><div><dt>What Muse can automate</dt><dd>'+esc(d.auto)+'</dd></div><div><dt>Account setup</dt><dd>'+esc(d.acct)+'</dd></div><div><dt>Payout</dt><dd>'+esc(d.pay)+'</dd></div><div><dt>Rules &amp; bot policy</dt><dd>'+esc(d.rules)+'</dd></div></dl>'+src+'</article>';
  }).join("");
  document.getElementById("count").textContent="Showing "+out.length+" of "+DATA.length+" platforms";
  document.getElementById("empty").classList.toggle("hidden",out.length>0);
  bindCards();
  syncUrl();
}
function syncUrl(){
  var p=new URLSearchParams(location.search);
  var ids={q:document.getElementById("q"),lane:document.getElementById("lane"),ai:document.getElementById("ai"),status:document.getElementById("status"),sort:document.getElementById("sort")};
  for(var k in ids){var v=ids[k].value;if(v)p.set(k,v);else p.delete(k);}
  var ac=document.querySelector(".controls .chip.active");var quick=ac?ac.getAttribute("data-quick"):null;
  if(quick)p.set("quick",quick);else p.delete("quick");
  history.replaceState(null,"",location.pathname+"?"+p.toString());
}
function applyUrl(){
  var p=new URLSearchParams(location.search);
  if(p.has("q"))document.getElementById("q").value=p.get("q");
  if(p.has("lane"))document.getElementById("lane").value=p.get("lane");
  if(p.has("ai"))document.getElementById("ai").value=p.get("ai");
  if(p.has("status"))document.getElementById("status").value=p.get("status");
  if(p.has("sort"))document.getElementById("sort").value=p.get("sort");
  if(p.has("quick")){document.querySelectorAll(".controls .chip").forEach(function(c){c.classList.toggle("active",c.getAttribute("data-quick")===p.get("quick"))});}
}

/* ---------- modal ---------- */
function openModal(name){
  var d=DATA.find(function(x){return x.n===name});
  if(!d)return;
  var src=d.src?'<div class="src">Source: <a href="'+esc(d.src)+'" target="_blank" rel="noopener">'+esc(d.src)+'</a></div>':'<div class="src">Source: no usable Dec 2026 source found in this run (see Could not verify).</div>';
  document.getElementById("modal-body").innerHTML='<article class="card" style="border:none;padding:0"><div><div class="lane">'+esc(d.lane)+' · Index-sourced</div><h3>'+esc(d.n)+'</h3></div><div class="tags">'+aiTag(d.ai)+stTag(d.st)+'<span class="tag">'+esc(d.route)+'</span></div><dl><div><dt>What Muse can automate</dt><dd>'+esc(d.auto)+'</dd></div><div><dt>Account setup</dt><dd>'+esc(d.acct)+'</dd></div><div><dt>Payout</dt><dd>'+esc(d.pay)+'</dd></div><div><dt>Rules &amp; bot policy</dt><dd>'+esc(d.rules)+'</dd></div></dl>'+src+'</article>';
  document.getElementById("modal").classList.remove("hidden");
}
function closeModal(){document.getElementById("modal").classList.add("hidden")}

/* ---------- checker ---------- */
var CTYPES=[
 {label:"Photos (stock photography)",lanes:["Stock"]},
 {label:"Video footage",lanes:["Stock","Video & creator"]},
 {label:"Music & beats",lanes:["Audio & voice","Music distribution","Beats & sync"]},
 {label:"Audiobooks & voice",lanes:["Audio & voice"]},
 {label:"Books & writing",lanes:["Digital products & books","Writing"]},
 {label:"Designs & POD art",lanes:["Print-on-demand"]},
 {label:"Fonts & templates",lanes:["Templates & themes","3D, fonts & other"]},
 {label:"3D & game assets",lanes:["3D, fonts & other"]},
 {label:"Courses & digital products",lanes:["Courses & communities","Digital products & books"]},
 {label:"Datasets & data",lanes:["Data & datasets"]}
];
function fillCheckerTypes(){
  document.getElementById("ch-type").innerHTML='<option value="">— choose —</option>'+CTYPES.map(function(c,i){return '<option value="'+i+'">'+esc(c.label)+'</option>'}).join("");
}
function checker(){
  var ti=document.getElementById("ch-type").value, ai=document.getElementById("ch-ai").value;
  var el=document.getElementById("ch-list");el.innerHTML="";
  var res=document.getElementById("ch-result");
  if(ti===""||ai===""||!DATA.length){res.textContent="Pick a content type and AI status to see the verdict.";return;}
  var lanes=CTYPES[ti].lanes;
  var pool=DATA.filter(function(d){return lanes.indexOf(d.lane)>=0});
  var contentAI=ai; // yes | no | unsure
  function verdict(d){
    if(contentAI==="yes"){ if(d.ai==="no")return "blocked"; if(d.ai==="mixed")return "caution"; return "ok"; }
    if(contentAI==="unsure")return "caution";
    return "ok"; // human-made: AI policy does not block you
  }
  var openOk=[],openCaution=[],gated=[],closed=[],blocked=[];
  pool.forEach(function(d){
    var v=verdict(d);
    if(d.st==="closed"){closed.push(d);return;}
    if(d.st==="gate"){gated.push(d);return;}
    if(v==="blocked"){blocked.push(d);return;}
    if(v==="caution")openCaution.push(d);else openOk.push(d);
  });
  function human(d){return d.rules.indexOf("🚨")>=0||d.lane==="Not automatable"}
  function card(d,extra){
    var src=d.src?'<div class="src">Source: <a href="'+esc(d.src)+'" target="_blank" rel="noopener">'+esc(d.src)+'</a></div>':'';
    var h=human(d)?'<span class="tag warn">Human step required</span>':'';
    return '<article class="card" data-name="'+esc(d.n)+'"><div><h3>'+esc(d.n)+'</h3></div><div class="tags">'+aiTag(d.ai)+'<span class="tag">'+esc(d.route)+'</span>'+h+extra+'</div><dl><div><dt>Payout</dt><dd>'+esc(d.pay)+'</dd></div><div><dt>Rules &amp; bot policy</dt><dd>'+esc(d.rules)+'</dd></div></dl></article>';
  }
  var html="";
  if(openOk.length)html+='<h3 style="margin-top:18px">✅ Routeable now</h3><div class="cards">'+openOk.map(function(d){return card(d,'<span class="tag ai-yes">AI compatible</span>')}).join("")+'</div>';
  if(openCaution.length)html+='<h3 style="margin-top:18px">⚠️ Open — check disclosure rules first</h3><div class="cards">'+openCaution.map(function(d){return card(d,'<span class="tag warn">Disclose / verify AI policy</span>')}).join("")+'</div>';
  if(blocked.length)html+='<h3 style="margin-top:18px">🚫 Do not route '+ (contentAI==="yes"?"AI files":"this content") +' here — banned or risky</h3><div class="cards">'+blocked.map(function(d){return card(d,'<span class="tag ai-no">AI banned</span>')}).join("")+'</div>';
  if(gated.length)html+='<h3 style="margin-top:18px">⏸ Open but application / curated</h3><div class="cards">'+gated.map(function(d){return card(d,'<span class="tag warn">Application needed</span>')}).join("")+'</div>';
  if(closed.length)html+='<h3 style="margin-top:18px">⛔ Closed / paused — do not start</h3><div class="cards">'+closed.map(function(d){return card(d,'<span class="tag warn">Closed</span>')}).join("")+'</div>';
  el.innerHTML=html||'<p style="color:var(--muted)">No platforms in that lane.</p>';
  res.textContent="Verdict: route only the ✅ group for this batch.";
  bindCards();
}
function bindCards(){
  document.querySelectorAll(".card").forEach(function(c){c.addEventListener("click",function(e){if(e.target&&e.target.tagName==="A")return;var nm=c.getAttribute("data-name");if(nm)openModal(nm)})});
  document.querySelectorAll(".star").forEach(function(b){b.addEventListener("click",function(e){e.stopPropagation();toggleFav(b.getAttribute("data-star"))})});
}

/* ---------- planner ---------- */
function fillPathSelect(){
  document.getElementById("plan-path").innerHTML=PATHS.map(function(p,i){return '<option value="'+i+'">'+esc(p.title.replace(/^[^A-Za-z0-9]*\d+\.\s*/,""))+'</option>'}).join("");
}
function planState(i){var k="earnup-plan-"+i;var s=localStorage.getItem(k);if(!s){var a=[];PATHS[i].steps.forEach(function(){a.push(false)});localStorage.setItem(k,JSON.stringify(a));s=k;}try{return JSON.parse(localStorage.getItem(k))}catch(e){return PATHS[i].steps.map(function(){return false})}}
function renderPlan(){
  var i=document.getElementById("plan-path").value;
  if(i===""||!PATHS.length)return;
  var st=planState(i);
  var p=PATHS[i];
  var html='<div class="plan-list">'+p.steps.map(function(s,j){return '<label class="plan-step"><input type="checkbox" data-j="'+j+'" '+(st[j]?'checked':'')+'/> '+esc(s)+'</label>'}).join("")+'</div>';
  document.getElementById("plan-steps").innerHTML=html;
  var done=st.filter(Boolean).length,tot=st.length;
  document.getElementById("plan-progress").style.width=((tot?done/tot:0)*100)+"%";
  document.getElementById("plan-count").textContent=done+"/"+tot+" steps ticked";
  document.querySelectorAll("#plan-steps input").forEach(function(cb){cb.addEventListener("change",function(){var j=+cb.getAttribute("data-j");st[j]=cb.checked;localStorage.setItem("earnup-plan-"+i,JSON.stringify(st));renderPlan()})});
  document.getElementById("plan-reset").onclick=function(){st=PATHS[i].steps.map(function(){return false});localStorage.setItem("earnup-plan-"+i,JSON.stringify(st));renderPlan()};
  document.getElementById("plan-export").onclick=function(){exportPlan(i)};
}
function exportPlan(i){
  var p=PATHS[i],st=planState(i);
  var txt=p.title+"\n"+p.earn+"\n\n";
  p.steps.forEach(function(s,j){txt+=(st[j]?"☑ ":"☐ ")+s+"\n"});
  var area=document.createElement("textarea");area.value=txt;document.body.appendChild(area);area.select();
  try{document.execCommand("copy")}catch(e){}
  document.body.removeChild(area);
  var b=document.getElementById("plan-export");b.textContent="Copied!";
  setTimeout(function(){b.textContent="Export plan (copy)"},1500);
}

/* ---------- compare picker ---------- */
function renderComparePick(){
  var html=CMP.map(function(r,i){return '<button type="button" class="chip" data-ci="'+i+'">'+esc(r.lane)+' — '+esc(r.option)+'</button>'}).join("");
  document.getElementById("compare-pick").innerHTML=html;
  document.querySelectorAll("#compare-pick .chip").forEach(function(c){c.addEventListener("click",function(){c.classList.toggle("active");renderCompareOut()})});
}
function renderCompareOut(){
  var sel=[...document.querySelectorAll("#compare-pick .chip.active")].map(function(c){return +c.getAttribute("data-ci")});
  var out=document.getElementById("compare-out");
  if(!sel.length){out.innerHTML="";return;}
  var rows=[{k:"keep",h:"You keep"},{k:"best",h:"Best for"},{k:"watch",h:"Watch out"}];
  var html='<div class="tablewrap" style="margin-top:14px"><table><thead><tr><th></th>'+sel.map(function(i){return '<th>'+esc(CMP[i].option)+'</th>'}).join("")+'</tr></thead><tbody>';
  rows.forEach(function(r){
    html+='<tr><th style="background:var(--surface2)">'+esc(r.h)+'</th>';
    sel.forEach(function(i){html += '<td>' + esc(CMP[i][r.k]) + '</td>';});
    html+='</tr>';
  });
  html+='</tbody></table></div>';
  out.innerHTML=html;
}

/* ---------- calculator ---------- */
function calc(){
  var items=+document.getElementById("calc-items").value, plats=+document.getElementById("calc-platforms").value, price=+document.getElementById("calc-price").value, path=document.getElementById("calc-path").value, rateIn=+document.getElementById("calc-rate").value;
  document.getElementById("calc-items-v").textContent=items; document.getElementById("calc-platforms-v").textContent=plats; document.getElementById("calc-price-v").textContent=price;
  var conv={stock:0.04,books:0.03,music:0.05,design:0.04,courses:0.02}[path]||0.03;
  var useRate=rateIn>0?rateIn/100:conv;
  document.getElementById("calc-rate-v").textContent=rateIn>0?(rateIn+"% (your assumption)"):"use pathway default ("+Math.round(conv*100)+"%)";
  var listings=items*plats; var monthly=listings*useRate*price; var yearly=monthly*12;
  document.getElementById("calc-result").textContent=listings+" live listings → ~$"+monthly.toFixed(0)+"/mo · ~$"+yearly.toFixed(0)+"/yr at test assumptions";
  document.getElementById("calc-note").textContent="Assumes "+Math.round(useRate*100)+"% of listings sell/download in a month at $"+price+" average. Real rates vary wildly by niche and quality — use this to size a test batch, not as a forecast.";
}

/* ---------- CSV export ---------- */
function exportCSV(){
  var q=document.getElementById("q").value.toLowerCase(),lane=document.getElementById("lane").value,ai=document.getElementById("ai").value,st=document.getElementById("status").value;var ac=document.querySelector(".controls .chip.active");var quick=ac?ac.getAttribute("data-quick"):null;
  var out=DATA.filter(function(d){
    if(lane&&d.lane!==lane)return false; if(ai&&d.ai!==ai)return false; if(st&&d.st!==st)return false;
    if(quick==="api"&&!/API|FTP|SFTP|FTPS/i.test(d.route))return false;
    if(quick==="open-ai"&&!(d.st==="open"&&d.ai==="yes"))return false;
    if(quick==="fav"&&FAVS.indexOf(d.n)<0)return false;
    if(q&&(d.n+" "+d.lane+" "+d.auto+" "+d.pay+" "+d.rules).toLowerCase().indexOf(q)===-1)return false;
    return true;
  });
  var cols=["Platform","Lane","AI policy","Status","Route","What Muse can automate","Payout"];
  function c(s){return '"'+String(s).replace(/"/g,'""')+'"'}
  var rows=[cols.join(",")];
  out.forEach(function(d){rows.push([d.n,d.lane,d.ai,d.st,d.route,d.auto,d.pay].map(c).join(","))});
  var blob=new Blob([rows.join("\r\n")],{type:"text/csv"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="earnup-platforms.csv";document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(a.href)},1000);
}

/* ---------- bind ---------- */
function bind(){
  ["q","lane","ai","status","sort"].forEach(function(id){document.getElementById(id).addEventListener("input",render);document.getElementById(id).addEventListener("change",render)});
  document.querySelectorAll(".controls .chip").forEach(function(c){c.addEventListener("click",function(){document.querySelectorAll(".controls .chip").forEach(function(x){x.classList.remove("active")});c.classList.add("active");render()})});
  document.getElementById("plan-path").addEventListener("change",renderPlan);
  document.getElementById("ch-type").addEventListener("change",checker);
  document.getElementById("ch-ai").addEventListener("change",checker);
  ["calc-items","calc-platforms","calc-price","calc-rate"].forEach(function(id){var el=document.getElementById(id);if(el)el.addEventListener("input",calc)});
  var cp=document.getElementById("calc-path");if(cp)cp.addEventListener("change",calc);
  document.getElementById("modal-close").addEventListener("click",closeModal);
  document.querySelector(".modal-backdrop").addEventListener("click",closeModal);
  document.getElementById("export-csv").addEventListener("click",exportCSV);
  renderComparePick();
  applyUrl();
  render();
  calc();
  renderPlan();
  checker();
}
