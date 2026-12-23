"use strict";
(() => {
 const $ = (id) => document.getElementById(id);
 const clone = x => JSON.parse(JSON.stringify(x));
 const presets = window.DIRECTIONS;
 const reviewReady={a:false,b:false};
 const lanes = {a: {preset:0,tokens:clone(presets[0].tokens),note:"",filter:"all",saved:[]},b:{preset:1,tokens:clone(presets[1].tokens),note:"",filter:"all",saved:[]}};
 // One allowlisted built-in case only; never serialize or restore user copy in the URL.
 const namedChinesePhoneCase = location.hash === "#case=zh390";
 let active = "a", scenario=namedChinesePhoneCase?"zh":"standard", viewport=namedChinesePhoneCase?390:640, tab="controls";
 const fields = {bg:"Background",surface:"Surface",ink:"Text",muted:"Muted text",accent:"Primary",accentInk:"On primary",line:"Border"};
 const fontOptions = ["system-ui, sans-serif","Georgia, Times, serif","ui-monospace, monospace","Arial, sans-serif"];
 const limits = {titleSize:[26,64],titleWeight:[400,900],bodySize:[13,20],radius:[0,30],space:[10,36]};
 const otherFields = {font:"Body family",display:"Heading family",titleSize:"Title size (px)",titleWeight:"Title weight",bodySize:"Body size (px)",radius:"Corner (px)",space:"Gap (px)"};
 const en={
 name:"Northline Fair",label:"CULTURE & MAKING / 2027",eyebrow:"JUNE 18—19 · NORTH HALL",title:"Good ideas meet here.",desc:"Two days of conversation, small objects and hands-on making. A gathering for curious people.",cta:"Browse sessions",art:"18—19",artLabel:"NORTH HALL / EDITION 05",section:"Sessions",filters:["All","Talks","Workshops"],save:"Save",saved:"Saved",count:"Saved sessions",emptyTitle:"No sessions match.",emptyText:"Try a different filter or change the content case.",items:[
 ["talk","09:30","The shape of an idea","Opening conversation about making useful things."],
 ["workshop","11:00","Print, fold, repeat","Hands-on paper studio for complete beginners."],
 ["talk","14:30","Objects with a story","Three makers share their creative practice."],
 ["workshop","16:00","Build a little zine","Give a small story a physical form."]]
 };
 const zh={name:"北线创意市集",label:"文化与手作 / 2027",eyebrow:"6月18—19日 · 北厅",title:"让好想法在这里相遇。",desc:"两天的创意对话、艺术小物与手作体验，为保持好奇心的人而设。",cta:"浏览活动",art:"18—19",artLabel:"北厅 / 第五届",section:"活动安排",filters:["全部","讲座","工坊"],save:"收藏",saved:"已收藏",count:"已收藏活动",emptyTitle:"没有匹配的活动。",emptyText:"试试其他筛选条件或切换内容场景。",items:[
 ["talk","09:30","一个想法的形状","关于如何创造有用之物的开场对谈。"],["workshop","11:00","印刷、折叠、重复","零基础纸艺工作坊，欢迎首次体验。"],["talk","14:30","有故事的物件","三位创作者分享他们的灵感与实践。"],["workshop","16:00","制作一本小志","将短小故事做成能被阅读的实体作品。"]]};
 const long=clone(en);long.title="A weekend for thoughtful making, honest conversations, and unexpectedly good ideas.";long.desc="Northline is a fictional gathering for anyone who is curious about design, objects, and how working together changes our perspective. Explore an accessible introduction to each activity, from first-time makers to experienced creative practitioners.";long.items[0][2]="The shape of an idea: designing for everyday situations and unexpected constraints";long.items[1][2]="Print, fold, repeat: building a small publication from a single sheet of paper";long.items[2][3]="Three independent makers share their creative practice, the obstacles that shaped their work, and the lessons they wish someone had told them sooner.";
 let custom = {...clone(en),title:$("custom-title").value,desc:$("custom-description").value};
 const data=()=>scenario==="zh"?zh:scenario==="long"?long:scenario==="custom"?custom:en;
 // A preference belongs to the actual compared inputs, not the active editing control.
 // Keep working notes; changing a comparison only reopens the choice.
 let preferredSnapshot=null,preferenceReopened=false,reviewURL=null,preparedSignature=null;
 const comparisonFingerprint=()=>JSON.stringify({scenario,viewport,content:data(),lanes:["a","b"].map(k=>{const a=lanes[k];return {preset:presets[a.preset].id,tokens:Object.fromEntries(Object.keys(a.tokens).sort().map(key=>[key,a.tokens[key]])),filter:a.filter,saved:[...a.saved].sort((x,y)=>x-y)};})});
 const reviewSignature=()=>JSON.stringify([comparisonFingerprint(),lanes.a.note,lanes.b.note,$("review-preferred").value]);
 function clearPreparedReview(){
  if(!reviewURL)return;
  const oldURL=reviewURL;reviewURL=null;preparedSignature=null;
  for(const id of ["review-open-link","review-download-link"]){const link=$(id);link.hidden=true;link.removeAttribute("href");}
  // Avoid revoking a Blob immediately after the user clicks Download.
  setTimeout(()=>URL.revokeObjectURL(oldURL),60000);
  $("review-status").textContent="Current comparison changed. Prepare a new review sheet.";
 }
 function syncPreference(){
  const select=$("review-preferred"),value=select.value;
  if(value&&(!preferredSnapshot||preferredSnapshot.lane!==value||preferredSnapshot.fingerprint!==comparisonFingerprint())){
   select.value="";preferredSnapshot=null;preferenceReopened=true;
   $("preference-status").textContent="Comparison changed — please confirm a preference again. Working notes are kept.";
  }
  if(preparedSignature&&preparedSignature!==reviewSignature())clearPreparedReview();
 }
 $("review-preferred").addEventListener("change",()=>{
  const lane=$("review-preferred").value;
  preferredSnapshot=lane?{lane,fingerprint:comparisonFingerprint()}:null;
  preferenceReopened=false;
  if(preparedSignature&&preparedSignature!==reviewSignature())clearPreparedReview();
  $("preference-status").textContent=lane?"Preference recorded for the current comparison.":"Decision open. Choose a preference after reviewing both current frames.";
 });
 const esc=x=>String(x).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 function normalise(v){
  const keys=Object.keys(presets[0].tokens);
  if(!v || typeof v!=="object" || Array.isArray(v) || Object.keys(v).length!==keys.length || keys.some(k=>!Object.prototype.hasOwnProperty.call(v,k))) throw Error("Use exactly the token keys shown in the editor.");
  const t={};for(const k of keys){
   const value=v[k];
   if(k in fields){if(typeof value!=="string"||!/^#[0-9a-f]{6}$/i.test(value))throw Error(k+" must be a 6-digit hex color.");t[k]=value.toUpperCase();}
   else if(k==="font"||k==="display"){if(!fontOptions.includes(value))throw Error(k+" must use a font family from the Controls menu.");t[k]=value;}
   else if(k in limits){const [min,max]=limits[k];if(!Number.isInteger(value)||value<min||value>max)throw Error(k+" must be an integer between "+min+" and "+max+".");t[k]=value;}
  }
  return t;
 }
 // Portable, local-only editable session. Validate all fields before touching
 // the current trial, and require an explicit replacement after file selection.
 const TRIAL_MAX=1024*1024;
 let pendingTrial=null,trialReadTicket=0;
 const trialStatus=(message,error=false)=>{const el=$("trial-status");el.textContent=message;el.classList.toggle("error",error);};
 const exactKeys=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
 function trialSnapshot(){
  syncPreference();
  return {format:"art-direction-trials",version:1,scenario,viewport,active,custom:{title:custom.title,desc:custom.desc},priorPreference:$("review-preferred").value,lanes:Object.fromEntries(["a","b"].map(k=>[k,{preset:presets[lanes[k].preset].id,tokens:clone(lanes[k].tokens),note:lanes[k].note,filter:lanes[k].filter,saved:[...lanes[k].saved]}]))};
 }
 function validateTrial(v){
  if(!exactKeys(v,["format","version","scenario","viewport","active","custom","priorPreference","lanes"])||v.format!=="art-direction-trials"||v.version!==1)throw Error("Not a supported Art Direction Trials session (version 1).");
  if(!["standard","long","zh","empty","custom"].includes(v.scenario)||![390,640,1024].includes(v.viewport)||!["a","b"].includes(v.active)||!["","a","b"].includes(v.priorPreference))throw Error("Invalid scenario, frame width, lane or recorded preference.");
  if(!exactKeys(v.custom,["title","desc"])||typeof v.custom.title!=="string"||!v.custom.title.trim()||v.custom.title.length>160||typeof v.custom.desc!=="string"||!v.custom.desc.trim()||v.custom.desc.length>420)throw Error("Invalid applied custom copy.");
  if(!exactKeys(v.lanes,["a","b"]))throw Error("Two complete directions are required.");
  const parsed={};
  for(const k of ["a","b"]){
   const a=v.lanes[k];
   if(!exactKeys(a,["preset","tokens","note","filter","saved"])||typeof a.note!=="string"||!["all","talk","workshop"].includes(a.filter)||!Array.isArray(a.saved)||a.saved.some(x=>!Number.isInteger(x)||x<0||x>=4)||new Set(a.saved).size!==a.saved.length)throw Error("Invalid lane "+k.toUpperCase()+" state.");
   const index=presets.findIndex(p=>p.id===a.preset);
   if(index<0)throw Error("Unknown lane "+k.toUpperCase()+" direction.");
   parsed[k]={preset:index,tokens:normalise(a.tokens),note:a.note,filter:a.filter,saved:[...a.saved]};
  }
  return {scenario:v.scenario,viewport:v.viewport,active:v.active,custom:{title:v.custom.title,desc:v.custom.desc},priorPreference:v.priorPreference,lanes:parsed};
 }
 function clearPending(){pendingTrial=null; $("restore-trial").hidden=true; $("cancel-trial").hidden=true;}
 $("save-trial").addEventListener("click",()=>{
  try{
   const value=trialSnapshot(),contents=JSON.stringify(value,null,2)+"\n";
   if(new Blob([contents]).size>TRIAL_MAX)throw Error("Trial exceeds the 1 MB local-file limit; shorten your notes before exporting.");
   validateTrial(value);
   const url=URL.createObjectURL(new Blob([contents],{type:"application/json"})),link=document.createElement("a");
   link.href=url;link.download="art-direction-trial.json";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   trialStatus("Saved working backup: both editable token sets, notes and last applied custom text (even in another case). Review it before sharing.");
  }catch(err){trialStatus(err.message,true);}
 });
 $("open-trial").addEventListener("click",()=>{$("trial-file").value="";$("trial-file").click();});
 $("cancel-trial").addEventListener("click",()=>{trialReadTicket++;clearPending();trialStatus("Import cancelled; current trial kept.");});
 $("trial-file").addEventListener("change",async()=>{
  const ticket=++trialReadTicket;clearPending();const file=$("trial-file").files?.[0];if(!file)return;trialStatus("Reading local trial…");
  try{
   if(file.size>TRIAL_MAX)throw Error("Choose a trial JSON file under 1 MB.");
   const parsed=validateTrial(JSON.parse(await file.text()));
   if(ticket!==trialReadTicket)return;
   pendingTrial=parsed;$("restore-trial").hidden=false;$("cancel-trial").hidden=false;
   trialStatus("Ready: "+presets[parsed.lanes.a.preset].name+" vs "+presets[parsed.lanes.b.preset].name+" · "+parsed.viewport+" CSS px · "+parsed.scenario+". Replace the current trial to continue editing.");
  }catch(err){if(ticket===trialReadTicket){clearPending();trialStatus("Could not open trial. "+err.message+" Current trial kept.",true);}}
 });
 $("restore-trial").addEventListener("click",()=>{
  if(!pendingTrial)return;
  const next=pendingTrial;clearPending();trialReadTicket++;
  scenario=next.scenario;viewport=next.viewport;tab="controls";
  custom={...clone(en),title:next.custom.title,desc:next.custom.desc};
  $("scenario").value=scenario;$("viewport").value=String(viewport);
  $("custom-copy").hidden=scenario!=="custom";
  $("custom-title").value=custom.title;$("custom-description").value=custom.desc;
  $("review-preferred").value="";preferredSnapshot=null;preferenceReopened=false;
  $("preference-status").textContent=next.priorPreference?"File's prior preference: lane "+next.priorPreference.toUpperCase()+". Review the restored frames and confirm again.":"Decision open. Review the restored frames before choosing.";
  for(const k of ["a","b"]){lanes[k]=next.lanes[k];$("preset-"+k).value=String(lanes[k].preset);renderFixture(k);}
  choose(next.active);updateTabs();$("review-status").textContent="";
  trialStatus("Restored both applied directions and notes. Preference reopened for this browser.");
 });
 const cssVars=t=>({"bg":t.bg,surface:t.surface,ink:t.ink,muted:t.muted,accent:t.accent,"accent-ink":t.accentInk,line:t.line,font:t.font,display:t.display,radius:t.radius+"px",space:t.space+"px","title-size":t.titleSize+"px","title-weight":t.titleWeight,"body-size":t.bodySize+"px"});
 function relLum(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
 }
 function contrast(a,b){const x=relLum(a),y=relLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
 const ratios=t=>[["text/background",contrast(t.ink,t.bg)],["muted/background",contrast(t.muted,t.bg)],["text/surface",contrast(t.ink,t.surface)],["muted/surface",contrast(t.muted,t.surface)],["primary action",contrast(t.accentInk,t.accent)]];
 function summary(k,doc){
  const a=lanes[k],d=data(),visible=scenario==="empty"?[]:d.items.map((item,i)=>({item,i})).filter(x=>a.filter==="all"||x.item[0]===a.filter);
  doc.querySelector(".cards").innerHTML=visible.length?visible.map(({item,i})=>'<article class="item"><span class="meta">'+esc(item[1])+' / '+esc(d.filters[item[0]==="talk"?1:2])+'</span><h3>'+esc(item[2])+'</h3><p>'+esc(item[3])+'</p><button type="button" data-save="'+i+'" aria-pressed="'+String(a.saved.includes(i))+'">'+esc(a.saved.includes(i)?d.saved:d.save)+'</button></article>').join(""):'<div class="empty-state"><h3>'+esc(d.emptyTitle)+'</h3><p>'+esc(d.emptyText)+'</p></div>';
  doc.querySelector(".summary b").textContent=a.saved.length;
  doc.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===a.filter)));
 }
 function renderFixture(k){
  const a=lanes[k],d=data(),frame=$("frame-"+k);
  syncPreference();reviewReady[k]=false;$("export-review").disabled=true;
  const html='<!doctype html><html lang="'+(scenario==="zh"?"zh-CN":"en")+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+window.FIXTURE_CSS+'</style><body data-style="'+presets[a.preset].id+'"><header><b class="logo">'+esc(d.name)+'</b><span class="head-label">'+esc(d.label)+'</span></header><main><section class="hero"><div class="hero-content"><span class="eyebrow">'+esc(d.eyebrow)+'</span><h1>'+esc(d.title)+'</h1><p class="intro-copy">'+esc(d.desc)+'</p><button type="button" class="cta" data-browse>'+esc(d.cta)+' &gt;</button></div><div class="hero-art" role="img" aria-label="'+esc(d.artLabel)+'"><small>'+esc(d.artLabel)+'</small><strong>'+esc(d.art)+'</strong></div></section><section class="section" id="sessions"><div class="section-top"><h2>'+esc(d.section)+'</h2><div class="filters" role="group" aria-label="'+esc(d.section)+'">'+["all","talk","workshop"].map((f,i)=>'<button type="button" data-filter="'+f+'" aria-pressed="'+String(a.filter===f)+'">'+esc(d.filters[i])+'</button>').join("")+'</div></div><div class="cards"></div><p class="summary" aria-live="polite">'+esc(d.count)+' · <b>0</b></p></section></main></body></html>';
  frame.onload=()=>{
   const doc=frame.contentDocument;
   summary(k,doc);refreshFrame(k);
   reviewReady[k]=true;$("export-review").disabled=!Object.values(reviewReady).every(Boolean);
   doc.addEventListener("click",event=>{
    const b=event.target.closest("button");if(!b)return;
    if(b.dataset.filter){a.filter=b.dataset.filter;summary(k,doc);}
    else if(b.dataset.save!==undefined){const i=Number(b.dataset.save);a.saved=a.saved.includes(i)?a.saved.filter(v=>v!==i):[...a.saved,i];summary(k,doc);doc.querySelector('[data-save="'+i+'"]')?.focus();}
    else if(b.hasAttribute("data-browse")) doc.getElementById("sessions").scrollIntoView({block:"start"});
    syncPreference();paintEvidence(k);
   });
  };
  frame.srcdoc=html;
 }
 function sizeFrame(k){
  const article=$("lane-"+k),frame=$("frame-"+k),shell=article.querySelector(".frame-shell"),holder=article.querySelector(".frame-holder");
  const available=Math.max(50,shell.clientWidth-22),scale=Math.min(1,available/viewport),height=viewport<=420?900:780;
  frame.style.width=viewport+"px";frame.style.height=height+"px";frame.style.transform="scale("+scale+")";
  holder.style.width=(viewport*scale+2)+"px";holder.style.height=(height*scale+2)+"px";
  article.querySelector(".dimensions").textContent=viewport+" × "+height+" CSS px · "+Math.round(scale*100)+"% display";
  requestAnimationFrame(()=>paintEvidence(k));
 }
 function paintEvidence(k){
  const pane=$("lane-"+k),doc=$("frame-"+k).contentDocument;
  if(!doc?.documentElement||!doc.querySelector("main"))return;
  const rs=ratios(lanes[k].tokens),bad=rs.filter(x=>x[1]<4.5),width=doc.documentElement.clientWidth,overflow=doc.documentElement.scrollWidth>width+1;
  const result=pane.querySelector(".result");
  result.textContent=overflow?"Horizontal overflow":"No horizontal overflow";result.className="result"+(overflow?" warning":"");
  // Only the five explicit text pair ratios are measured; no universal WCAG pass is asserted.
  const ctr=pane.querySelector(".contrast");ctr.textContent="Text contrast: "+rs.map(x=>x[0]+" "+x[1].toFixed(2)).join(" · ");ctr.classList.toggle("warning",bad.length>0);
  pane.querySelector(".frame-note").textContent=bad.length?bad.length+" of 5 pairs below 4.5:1; inspect in context.":"5 of 5 sampled pairs ≥ 4.5:1; not a full audit.";
 }
 function refreshFrame(k){
  syncPreference();
  const doc=$("frame-"+k).contentDocument;if(doc?.documentElement){for(const [key,val] of Object.entries(cssVars(lanes[k].tokens)))doc.documentElement.style.setProperty("--"+key,val);}
  sizeFrame(k);paintEvidence(k);
 }
 function updateTabs(){
  $("tab-controls").setAttribute("aria-pressed",String(tab==="controls"));$("tab-source").setAttribute("aria-pressed",String(tab==="source"));
  $("controls").hidden=tab!=="controls";$("source").hidden=tab!=="source";
 }
 function buildControls(){
  const t=lanes[active].tokens;
  $("colors").innerHTML=Object.entries(fields).map(([k,label])=>'<label class="color-field">'+label+'<span><input aria-label="'+label+' color picker" type="color" data-color="'+k+'" value="'+t[k]+'"><input aria-label="'+label+' hex" type="text" maxlength="7" spellcheck="false" data-hex="'+k+'" value="'+t[k]+'"></span></label>').join("");
  $("typography").innerHTML=Object.entries(otherFields).map(([k,label])=>'<label>'+label+(k==="font"||k==="display"?'<select data-field="'+k+'">'+fontOptions.map(f=>'<option '+(t[k]===f?'selected':'')+'>'+esc(f)+'</option>').join("")+'</select>':'<input data-field="'+k+'" type="number" min="'+limits[k][0]+'" max="'+limits[k][1]+'" step="'+(k==="titleWeight"?50:1)+'" value="'+t[k]+'">')+'</label>').join("");
  $("source-json").value=JSON.stringify(t,null,2);
  $("source-error").textContent="";
 }
 function choose(k){
  active=k;["a","b"].forEach(l=>{$("lane-"+l).classList.toggle("active",k===l);$("choose-"+l).setAttribute("aria-pressed",String(k===l));});
  $("editing-title").textContent="Edit "+k.toUpperCase();$("direction-intent").textContent=presets[lanes[k].preset].intent;
  $("decision").value=lanes[k].note;$("export-status").textContent="";buildControls();
 }
 function updateToken(k,value){
  const t=lanes[active].tokens;
  const next=normalise({...t,[k]:value});
  lanes[active].tokens=next;$("source-json").value=JSON.stringify(next,null,2);refreshFrame(active);
 }
 $("colors").addEventListener("input",e=>{
  if(e.target.dataset.color){const k=e.target.dataset.color;updateToken(k,e.target.value);$("colors").querySelector('[data-hex="'+k+'"]').value=lanes[active].tokens[k];}
  if(e.target.dataset.hex){const k=e.target.dataset.hex;if(/^#[0-9a-f]{6}$/i.test(e.target.value)){e.target.setCustomValidity("");updateToken(k,e.target.value);$("colors").querySelector('[data-color="'+k+'"]').value=lanes[active].tokens[k];}else e.target.setCustomValidity("Enter #RRGGBB");}
 });
 $("colors").addEventListener("change",e=>{if(e.target.dataset.hex&&!e.target.validity.valid){e.target.reportValidity();e.target.value=lanes[active].tokens[e.target.dataset.hex];e.target.setCustomValidity("");}});
 $("typography").addEventListener("input",e=>{
  const k=e.target.dataset.field;if(!k)return;try{updateToken(k,e.target.type==="number"?Number(e.target.value):e.target.value);e.target.setCustomValidity("");}catch(err){e.target.setCustomValidity(err.message);}
 });
 $("typography").addEventListener("change",e=>{if(e.target.dataset.field&&!e.target.validity.valid){e.target.reportValidity();e.target.value=lanes[active].tokens[e.target.dataset.field];e.target.setCustomValidity("");}});
 $("tab-controls").addEventListener("click",()=>{tab="controls";updateTabs();});$("tab-source").addEventListener("click",()=>{tab="source";updateTabs();});
 $("apply-json").addEventListener("click",()=>{
  try{
   const supplied=JSON.parse($("source-json").value);
   if(supplied && supplied.colors && supplied.typography){
    const idx=presets.findIndex(p=>p.name===supplied.name);
    if(idx<0)throw Error("Import supports token trees exported by Art Direction Trials. Choose a known direction.");
    const c=supplied.colors,ty=supplied.typography,px=x=>typeof x==="string"&&/^\d+px$/.test(x)?Number(x.slice(0,-2)):NaN;
    const t=normalise({bg:c.neutral,surface:c.surface,ink:c["on-surface"],muted:c["text-muted"],accent:c.primary,accentInk:c["on-primary"],line:c.outline,font:ty["body-md"].fontFamily,display:ty["headline-display"].fontFamily,radius:px(supplied.rounded.md),space:px(supplied.spacing.base),titleSize:px(ty["headline-display"].fontSize),titleWeight:ty["headline-display"].fontWeight,bodySize:px(ty["body-md"].fontSize)});
    lanes[active].preset=idx;lanes[active].tokens=t;$("preset-"+active).value=idx;renderFixture(active);choose(active);
   } else {lanes[active].tokens=normalise(supplied);buildControls();refreshFrame(active);}
   $("source-error").textContent="Applied successfully.";
  }catch(err){$("source-error").textContent=err.message;}
 });
 $("reset").addEventListener("click",()=>{lanes[active].tokens=clone(presets[lanes[active].preset].tokens);buildControls();refreshFrame(active);});
 $("decision").addEventListener("input",()=>{lanes[active].note=$("decision").value;if(preparedSignature&&preparedSignature!==reviewSignature())clearPreparedReview();});
 $("scenario").addEventListener("change",e=>{scenario=e.target.value;$("custom-copy").hidden=scenario!=="custom";for(const l of ["a","b"]){lanes[l].filter="all";lanes[l].saved=[];renderFixture(l);}});
 $("apply-copy").addEventListener("click",()=>{custom={...clone(en),title:$("custom-title").value.trim()||en.title,desc:$("custom-description").value.trim()||en.desc};for(const l of ["a","b"]){lanes[l].filter="all";lanes[l].saved=[];renderFixture(l);}});
 $("viewport").addEventListener("change",e=>{viewport=Number(e.target.value);syncPreference();for(const l of ["a","b"])sizeFrame(l);});
 for(const l of ["a","b"]){
  const select=$("preset-"+l);select.innerHTML=presets.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+'</option>').join("");select.value=lanes[l].preset;
  select.addEventListener("change",()=>{lanes[l].preset=Number(select.value);lanes[l].tokens=clone(presets[lanes[l].preset].tokens);renderFixture(l);if(l===active)choose(l);});
  $("choose-"+l).addEventListener("click",()=>choose(l));document.querySelector('[data-lane="'+l+'"]').addEventListener("click",()=>choose(l));
  new ResizeObserver(()=>sizeFrame(l)).observe($("lane-"+l).querySelector(".frame-shell"));
 }
 function tree(a){
  const t=a.tokens,p=presets[a.preset];
  return {version:"alpha",name:p.name,description:p.intent,colors:{primary:t.accent,"on-primary":t.accentInk,neutral:t.bg,surface:t.surface,"on-surface":t.ink,"text-muted":t.muted,outline:t.line},typography:{"headline-display":{fontFamily:t.display,fontSize:t.titleSize+"px",fontWeight:t.titleWeight,lineHeight:1.04,letterSpacing:"-0.045em"},"body-md":{fontFamily:t.font,fontSize:t.bodySize+"px",fontWeight:400,lineHeight:1.5},"label-sm":{fontFamily:t.font,fontSize:"11px",fontWeight:700,lineHeight:1.5},"headline-md":{fontFamily:t.display,fontSize:"24px",fontWeight:700,lineHeight:1.15},"headline-sm":{fontFamily:t.display,fontSize:"18px",fontWeight:700,lineHeight:1.2}},rounded:{md:t.radius+"px"},spacing:{base:t.space+"px",sm:"8px",md:"12px"},motion:{"state-change":{duration:"0ms",timingFunction:"linear"}},components:{"page":{backgroundColor:"{colors.neutral}",textColor:"{colors.on-surface}",padding:"{spacing.base}"},"metadata":{textColor:"{colors.text-muted}",typography:"{typography.label-sm}"},"button-primary":{backgroundColor:"{colors.primary}",textColor:"{colors.on-primary}",rounded:"{rounded.md}",padding:"10px"},"card":{backgroundColor:"{colors.surface}",textColor:"{colors.on-surface}",rounded:"{rounded.md}"}}};
 }
 function yaml(obj,depth=0){
  const indent="  ".repeat(depth);
  return Object.entries(obj).map(([k,v])=>v && typeof v==="object"?indent+k+":\n"+yaml(v,depth+1):indent+k+": "+JSON.stringify(v)).join("\n");
 }
 // Character references are parsed as text, not as new Markdown syntax.
 // Preserve the whole designer rationale without silently stripping or truncating it.
 function literalMarkdown(value){
  const entities={"&":"&amp;","<":"&lt;",">":"&gt;"};
  return value.replace(/[\u0009-\u000D\u0021-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u007E]/g,c=>entities[c]||("&#"+c.charCodeAt(0)+";"))
   .replace(/^ +| +$/g,spaces=>"&#32;".repeat(spaces.length));
 }
 function markdown(a){
  const tr=tree(a),p=presets[a.preset],n=a.note.trim()?literalMarkdown(a.note):"";
  return ["---",yaml(tr),"---","","# "+p.name,"","## Overview",p.intent,n?"Designer decision: "+n:"Use this direction as a reference, adapting it to the requirements of the actual product.","","## Colors","Use primary for the main action with on-primary text. Neutral is the page background; surface is the card fill. On-surface and text-muted distinguish primary and secondary text. Use outline for dividers. Verify contrast if a color is applied in a new pairing.","","## Typography","Use headline-display for the main heading, headline-md for major sections, headline-sm for card headings, body-md for content and label-sm for supplementary metadata. Do not let the large title dominate a narrow layout.","","## Layout","Apply the base gap to main padding and major groups. Stack the large hero columns at compact widths and use one card column at phone widths. Preserve reading order, especially when copy expands or changes language.","","## Elevation & Depth","Separate content through tone, rules and hierarchy rather than relying on heavy shadows.","","## Shapes","Use rounded.md consistently for generic surfaces and action controls. "+({ "paper-trail":"For editorial cards use top rules and no fill.", "grid-current":"Use a compact grid and restrained accent borders.", "pebble":"Favor visibly rounded surfaces and softened edges.", "form-yard":"Keep forms simple with warm shapes and subtle radius.", "field-notes":"Use strong rectangular geometry and a concentrated accent.", "stackline":"Maintain precise modular panels and technical hierarchy."}[p.id])+" Keep decorative geometry subordinate to actual text.","","## Motion & Micro-interaction","State changes are immediate. Keep visible focus and reduce nonessential motion.","","## Voice & Content Strategy","Use short action labels and accurate content. Allow translations and long content to wrap. Empty states explain the next step. Use actual dates and labels instead of inventing information.","","## Components","Primary buttons use the primary and on-primary pair. Cards use a surface or transparent variant where the direction calls for ruled editorial content. Preserve interactive semantics, visible state and readable text.","","## Do's and Don'ts","- Do keep all user-provided facts and functional interaction requirements.","- Do test the rendered result with normal, long and localized content at real viewport widths.","- Do verify any new contrast combinations and check keyboard navigation.","- Don't treat the fixture as a production site or use its fictional content in a real product.","- Don't claim the exported design system guarantees the quality of AI-generated UI.",""].join("\n");
 }
 function download(name,contents,type,review=false){const blob=new Blob([contents],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);if(review)$("review-status").textContent="Downloaded both directions and their current applied content.";else $("export-status").textContent="Downloaded "+name+" for direction "+active.toUpperCase()+".";}

 // Freeze an offline review sheet from the two rendered, current fixture DOMs.
 // The recipient's browser re-renders these static frames rather than receiving a screenshot.
 function reviewSheet(){
  syncPreference();
  const d=data(),height=viewport<=420?900:780,preferred=$("review-preferred").value;
  const snapshots=["a","b"].map(k=>{
   const a=lanes[k],doc=$("frame-"+k).contentDocument,p=presets[a.preset],t=a.tokens;
   if(!reviewReady[k]||!doc?.querySelector("main")||doc.querySelector("h1")?.textContent!==d.title||doc.body.dataset.style!==p.id||doc.defaultView.innerWidth!==viewport||doc.defaultView.innerHeight!==height||Object.entries(cssVars(t)).some(([key,value])=>doc.documentElement.style.getPropertyValue("--"+key)!==String(value)))throw Error("The frames are updating. Try again after the previews finish.");
   const checks=ratios(t),contentWidth=doc.documentElement.clientWidth,overflow=doc.documentElement.scrollWidth>contentWidth+1;
   const snapshot=doc.documentElement.cloneNode(true);
   // Static only; copied content came from our own escaped, script-free fixture.
   snapshot.querySelectorAll("script,iframe,object,embed").forEach(node=>node.remove());
   snapshot.querySelectorAll("button").forEach(b=>{b.tabIndex=-1;b.setAttribute("aria-disabled","true")});
   return {k,a,p,t,checks,overflow,contentWidth,html:"<!doctype html>"+snapshot.outerHTML};
  });
  const caseName=$("scenario").selectedOptions[0].textContent,statesEqual=snapshots[0].a.filter===snapshots[1].a.filter&&JSON.stringify([...snapshots[0].a.saved].sort())===JSON.stringify([...snapshots[1].a.saved].sort());
  const css=`*{box-sizing:border-box}html{color-scheme:light}body{margin:0;background:#e9e9e3;color:#1d2622;font:15px/1.55 system-ui,sans-serif}main{max-width:1260px;padding:40px 26px 54px;margin:auto}header{border-bottom:1px solid #9da9a0;padding-bottom:22px;margin-bottom:25px;display:flex;justify-content:space-between;align-items:flex-start;gap:20px;flex-wrap:wrap}.eyebrow{font-size:11px;font-weight:800;letter-spacing:.15em;color:#456855;text-transform:uppercase}h1{font-size:clamp(36px,6vw,65px);line-height:1.02;letter-spacing:-.055em;margin:8px 0 10px}h2{font-size:27px;line-height:1.13;margin:0;letter-spacing:-.035em}h3{font-size:14px;margin:19px 0 8px}p{margin:5px 0;color:#52635a}.case{padding:12px 15px;border:1px solid #b5bfb7;border-radius:9px;background:#f9faf6;text-align:left}.case strong{font-size:22px;display:block}.comparison{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.card{background:#fcfcf8;border:1px solid #b8c2b9;border-radius:12px;overflow:hidden;min-width:0}.card.selected{border:2px solid #21664a}.heading{padding:18px 19px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.tag{font-size:11px;letter-spacing:.08em;background:#daeadc;color:#1f5739;padding:4px 7px;border-radius:3px}.stage{background:#e2e7de;margin:0 12px;border:1px solid #cbd5cb;border-radius:6px;padding:10px;display:flex;justify-content:center;overflow:hidden}.holder{position:relative;flex:0 0 auto}.holder iframe{position:absolute;left:0;top:0;transform-origin:top left;border:0;background:white;display:block;pointer-events:none}.body{padding:13px 19px 22px}.evidence{display:flex;gap:7px;flex-wrap:wrap;margin:9px 0 15px}.chip{background:#e7efe4;color:#31583c;padding:4px 8px;border-radius:4px;font-size:11px;font-weight:700}.review{background:#f9e4d1;color:#8a4927}.pairs{display:grid;grid-template-columns:1fr 1fr;gap:6px;font:12px ui-monospace,monospace;color:#405147}.pairs span{overflow-wrap:anywhere}.rationale{white-space:pre-wrap;overflow-wrap:anywhere;background:#edeee8;padding:12px 13px;border-radius:5px;color:#26372e;font-size:13px;min-height:52px}.palette{display:flex;gap:5px;flex-wrap:wrap}.swatch{height:31px;width:31px;border:1px solid #0002;border-radius:3px}.token-row{display:flex;gap:6px;flex-wrap:wrap;color:#475d50;font-size:12px;margin-top:8px}details{border-top:1px solid #d1dcd1;margin-top:17px;padding-top:10px}summary{cursor:pointer;font-weight:700;font-size:13px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#edf0e9;border-radius:4px;padding:12px;font:12px/1.5 ui-monospace,monospace}.foot{border-top:1px solid #aab6ad;margin-top:24px;padding-top:13px;font-size:12px}.scope{margin:0 0 16px;font-size:12px}@media(max-width:720px){main{padding:23px 12px 35px}.comparison{grid-template-columns:1fr}.heading{padding:15px}.body{padding:12px 15px 19px}.case{text-align:left}.stage{margin:0 7px}.pairs{grid-template-columns:1fr 1fr}}`;
  const script="(()=>{const fit=()=>{document.querySelectorAll('.stage').forEach(stage=>{const h=stage.querySelector('.holder'),f=h.querySelector('iframe'),w=Number(f.getAttribute('width')),v=Number(f.getAttribute('height')),s=Math.min(1,Math.max(1,stage.clientWidth-20)/w);h.style.width=w*s+'px';h.style.height=v*s+'px';f.style.transform='scale('+s+')';stage.parentElement.querySelector('.scale').textContent=' · '+Math.round(s*100)+'% display'})};addEventListener('resize',fit);fit()})();";
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Art Direction Trials — Review sheet</title><style>'+css+'</style><main><header><div><div class="eyebrow">Art Direction Trials / Design Review</div><h1>Two directions.<br>One decision.</h1><p>Applied copy, independent art direction and measured evidence.</p></div><div class="case"><span class="eyebrow">'+esc(caseName)+'</span><strong>'+viewport+' × '+height+' CSS px</strong><p>'+(preferred?'Preferred lane '+preferred.toUpperCase():(preferenceReopened?'Decision open — comparison changed':'Decision open'))+' · static offline review</p></div></header><p class="scope">'+(statesEqual?'Both lanes have the same filter and saved session state.':'Interaction states differ between lanes; compare like for like before deciding.')+' Previews re-render the initial frame, not screenshots; system fonts and scrollbars can differ on other devices. Horizontal overflow compares document scroll width to actual content width.</p><div class="comparison">'+snapshots.map(({k,a,p,t,checks,overflow,contentWidth,html})=>{const lane=k.toUpperCase(),bad=checks.filter(x=>x[1]<4.5).length;return '<section class="card '+(k===preferred?'selected':'')+'"><div class="heading"><div><div class="eyebrow">Direction '+lane+'</div><h2>'+esc(p.name)+'</h2><p>'+esc(p.intent)+'</p></div>'+(k===preferred?'<span class="tag">Preferred</span>':'')+'</div><div class="stage"><div class="holder"><iframe title="Static frame '+lane+'" sandbox="" width="'+viewport+'" height="'+height+'" style="width:'+viewport+'px;height:'+height+'px" srcdoc="'+esc(html)+'"></iframe></div></div><div class="body"><p>'+viewport+' × '+height+' CSS px<span class="scale"></span> · source content width '+contentWidth+' CSS px · filter: '+esc(a.filter)+' · saved '+a.saved.length+'</p><div class="evidence"><span class="chip'+(overflow?' review':'')+'">'+(overflow?'Horizontal overflow':'No horizontal overflow')+'</span><span class="chip'+(bad?' review':'')+'">'+(5-bad)+'/5 sampled text pairs ≥ 4.5:1</span></div><div class="pairs">'+checks.map(x=>'<span>'+esc(x[0])+': '+x[1].toFixed(2)+':1</span>').join("")+'</div><h3>Designer rationale</h3><div class="rationale" id="rationale-'+k+'">'+esc(a.note||"No rationale entered.")+'</div><h3>Design tokens</h3><div class="palette">'+Object.entries(fields).map(([key,label])=>'<span class="swatch" style="background:'+t[key]+'" title="'+esc(label+' '+t[key])+'" aria-label="'+esc(label+' '+t[key])+'"></span>').join("")+'</div><div class="token-row"><span>Title '+t.titleSize+' px / '+t.titleWeight+'</span><span>· Body '+t.bodySize+' px</span><span>· Radius '+t.radius+' px</span><span>· Gap '+t.space+' px</span></div><details><summary>Complete token tree · JSON</summary><pre id="tokens-'+k+'">'+esc(JSON.stringify(tree(a),null,2))+'</pre></details><details><summary>Agent handoff · DESIGN.md</summary><pre id="design-'+k+'">'+esc(markdown(a))+'</pre></details></div></section>'}).join("")+'</div><div class="foot">Local static review generated from Art Direction Trials. The fixture is fictional. Sampled contrast and overflow are not a full accessibility or design quality audit. This is not evidence of model compliance or production implementation. No server or external assets are needed. Review your content before sharing.</div></main><scr'+'ipt>'+script+'</scr'+'ipt></html>';
 }
 $("export-review").addEventListener("click",()=>{
  try{
   const contents=reviewSheet();clearPreparedReview();
   reviewURL=URL.createObjectURL(new Blob([contents],{type:"text/html;charset=utf-8"}));preparedSignature=reviewSignature();
   for(const id of ["review-open-link","review-download-link"]){const link=$(id);link.href=reviewURL;link.hidden=false;}
   $("review-status").textContent="Review prepared. Open it in a new tab to inspect, or use Download to save the HTML sheet.";
  }catch(err){clearPreparedReview();$("review-status").textContent=err.message;}
 });
 $("review-download-link").addEventListener("click",e=>{
  if(!preparedSignature||preparedSignature!==reviewSignature()){e.preventDefault();clearPreparedReview();return;}
  $("review-status").textContent="Download requested. If no file appears, open the prepared review instead.";
 });
 $("review-open-link").addEventListener("click",e=>{
  if(!preparedSignature||preparedSignature!==reviewSignature()){e.preventDefault();clearPreparedReview();return;}
  $("review-status").textContent="Review opening requested. If blocked, check your browser’s new-tab settings. The prepared links stay available.";
 });
 $("export-md").addEventListener("click",()=>download("DESIGN.md",markdown(lanes[active]),"text/markdown;charset=utf-8"));
 $("export-json").addEventListener("click",()=>download("tokens.json",JSON.stringify(tree(lanes[active]),null,2)+"\n","application/json"));
 $("export-css").addEventListener("click",()=>download("tokens.css",":root {\n"+Object.entries(cssVars(lanes[active].tokens)).map(([k,v])=>"  --"+k+": "+v+";").join("\n")+"\n}\n","text/css"));
 $("scenario").value=scenario;$("viewport").value=String(viewport);
 choose("a");renderFixture("a");renderFixture("b");
})();
