"use strict";
(() => {
 const $ = (id) => document.getElementById(id);
 const clone = x => JSON.parse(JSON.stringify(x));
 const presets = window.DIRECTIONS;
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
  const html='<!doctype html><html lang="'+(scenario==="zh"?"zh-CN":"en")+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+window.FIXTURE_CSS+'</style><body data-style="'+presets[a.preset].id+'"><header><b class="logo">'+esc(d.name)+'</b><span class="head-label">'+esc(d.label)+'</span></header><main><section class="hero"><div class="hero-content"><span class="eyebrow">'+esc(d.eyebrow)+'</span><h1>'+esc(d.title)+'</h1><p class="intro-copy">'+esc(d.desc)+'</p><button type="button" class="cta" data-browse>'+esc(d.cta)+' &gt;</button></div><div class="hero-art" role="img" aria-label="'+esc(d.artLabel)+'"><small>'+esc(d.artLabel)+'</small><strong>'+esc(d.art)+'</strong></div></section><section class="section" id="sessions"><div class="section-top"><h2>'+esc(d.section)+'</h2><div class="filters" role="group" aria-label="'+esc(d.section)+'">'+["all","talk","workshop"].map((f,i)=>'<button type="button" data-filter="'+f+'" aria-pressed="'+String(a.filter===f)+'">'+esc(d.filters[i])+'</button>').join("")+'</div></div><div class="cards"></div><p class="summary" aria-live="polite">'+esc(d.count)+' · <b>0</b></p></section></main></body></html>';
  frame.onload=()=>{
   const doc=frame.contentDocument;
   summary(k,doc);refreshFrame(k);
   doc.addEventListener("click",event=>{
    const b=event.target.closest("button");if(!b)return;
    if(b.dataset.filter){a.filter=b.dataset.filter;summary(k,doc);}
    else if(b.dataset.save!==undefined){const i=Number(b.dataset.save);a.saved=a.saved.includes(i)?a.saved.filter(v=>v!==i):[...a.saved,i];summary(k,doc);doc.querySelector('[data-save="'+i+'"]')?.focus();}
    else if(b.hasAttribute("data-browse")) doc.getElementById("sessions").scrollIntoView({block:"start"});
    paintEvidence(k);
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
    lanes[active].preset=idx;lanes[active].tokens=t;lanes[active].note="";$("preset-"+active).value=idx;renderFixture(active);choose(active);
   } else {lanes[active].tokens=normalise(supplied);buildControls();refreshFrame(active);}
   $("source-error").textContent="Applied successfully.";
  }catch(err){$("source-error").textContent=err.message;}
 });
 $("reset").addEventListener("click",()=>{lanes[active].tokens=clone(presets[lanes[active].preset].tokens);buildControls();refreshFrame(active);});
 $("decision").addEventListener("input",()=>{lanes[active].note=$("decision").value;});
 $("scenario").addEventListener("change",e=>{scenario=e.target.value;$("custom-copy").hidden=scenario!=="custom";for(const l of ["a","b"]){lanes[l].filter="all";lanes[l].saved=[];renderFixture(l);}});
 $("apply-copy").addEventListener("click",()=>{custom={...clone(en),title:$("custom-title").value.trim()||en.title,desc:$("custom-description").value.trim()||en.desc};for(const l of ["a","b"]){lanes[l].filter="all";lanes[l].saved=[];renderFixture(l);}});
 $("viewport").addEventListener("change",e=>{viewport=Number(e.target.value);for(const l of ["a","b"])sizeFrame(l);});
 for(const l of ["a","b"]){
  const select=$("preset-"+l);select.innerHTML=presets.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+'</option>').join("");select.value=lanes[l].preset;
  select.addEventListener("change",()=>{lanes[l].preset=Number(select.value);lanes[l].tokens=clone(presets[lanes[l].preset].tokens);lanes[l].note="";renderFixture(l);if(l===active)choose(l);});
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
 function download(name,contents,type){const blob=new Blob([contents],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$("export-status").textContent="Downloaded "+name+" for direction "+active.toUpperCase()+".";}
 $("export-md").addEventListener("click",()=>download("DESIGN.md",markdown(lanes[active]),"text/markdown;charset=utf-8"));
 $("export-json").addEventListener("click",()=>download("tokens.json",JSON.stringify(tree(lanes[active]),null,2)+"\n","application/json"));
 $("export-css").addEventListener("click",()=>download("tokens.css",":root {\n"+Object.entries(cssVars(lanes[active].tokens)).map(([k,v])=>"  --"+k+": "+v+";").join("\n")+"\n}\n","text/css"));
 $("scenario").value=scenario;$("viewport").value=String(viewport);
 choose("a");renderFixture("a");renderFixture("b");
})();
