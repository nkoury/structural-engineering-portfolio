import "./projects.js";

const repo = "/repos/nkoury/structural-engineering-portfolio";
const catalog = window.PORTFOLIO_PROJECTS;
const paths = ["index.html","works.html","about.html","contact.html",...catalog.map(p=>p.page)];
let credential = "", base, draft, editing = true, busy = false;
const historyStack = [], photos = new Map();
const $ = id => document.getElementById(id);
const clone = data => structuredClone(data);
const read = (obj,path) => path.split(".").reduce((o,k)=>o?.[k],obj);
function set(obj,path,value) {
  const keys=path.split("."), key=keys.pop();
  keys.reduce((o,k)=>o[k],obj)[key]=value;
}
async function api(path, method="GET", body) {
  const res=await fetch("https://api.github.com"+path,{
    method, cache:"no-store", redirect:"error", credentials:"omit",
    headers:{Authorization:"Bearer "+credential,Accept:"application/vnd.github+json","Content-Type":"application/json"},
    body:JSON.stringify(body)
  });
  if(!res.ok) throw Error("GitHub returned "+res.status+". Check token access and whether main has changed.");
  return res.json();
}
const git=(path,...args)=>api(repo+"/git/"+path,...args);
async function file(path,ref) {
  const data=await api(repo+"/contents/"+path+"?ref="+ref);
  return new TextDecoder().decode(Uint8Array.from(atob(data.content),c=>c.charCodeAt(0)));
}
const head=async()=> (await git("ref/heads/main")).object.sha;
const message=text=>{ $("status").textContent=text; };
const style=document.createElement("link");
style.rel="stylesheet"; style.href="css/owner.css?v=1"; document.head.append(style);
try { sessionStorage.removeItem("portfolio-content-editor-github-token"); } catch {}
document.querySelector('link[href="css/entry.css"]')?.remove();
document.body.className="owner";
document.body.innerHTML=`
  <form id="signin">
    <b>NK &nbsp; / &nbsp; Portfolio owner</b><h1>Edit website</h1>
    <p>Use a fine-grained GitHub token for nkoury with Contents read and write access to this repository only. It stays in memory until you leave.</p>
    <label>GitHub token<input id="token" type="password" required autocomplete="off" spellcheck="false"></label>
    <p id="error" role="alert"></p><button class="primary">Start editing</button> <a href="./">Cancel</a>
  </form>`;
$("signin").onsubmit=async event=>{
  event.preventDefault();
  const submit=event.submitter;
  submit.disabled=true;
  credential=$("token").value.trim(); $("token").value="";
  try {
    if(!["https://noahkoury.com","https://www.noahkoury.com"].includes(location.origin)) throw Error("Sign in only on noahkoury.com.");
    const owner=await api("/user");
    if(owner.id!==178190876||owner.login.toLowerCase()!=="nkoury") throw Error("Only the portfolio owner can edit.");
    const metadata=await api(repo);
    if(!metadata.permissions?.push||metadata.owner.id!==owner.id) throw Error("This account needs repository write access.");
    base=await head();
    const src=await file("js/content.js",base);
    draft=JSON.parse(src.replace(/^window\.PORTFOLIO_CONTENT\s*=\s*/,"").replace(/;\s*$/,""));
    start();
  } catch(e) {
    credential=""; $("error").textContent=e.message;submit.disabled=false;
  }
};
addEventListener("pagehide",()=>{credential=""});
addEventListener("pageshow",event=>{if(event.persisted)location.reload()});
function start() {
  document.body.innerHTML=`
    <header><b>NK / Edit</b><select id="page" aria-label="Go to page"></select>
    <span role="status" id="status"></span>
    <button id="extra">Page options</button><button id="undo">Undo</button>
    <button id="preview">Preview</button><button class="primary" id="publish">Publish</button><button id="exit">Exit</button></header>
    <iframe title="Portfolio draft" id="canvas"></iframe>
    <dialog id="panel"><form id="fields"><b>Portfolio draft</b><h2 id="heading"></h2><div id="inputs"></div>
    <p id="feedback" role="alert"></p><button class="primary" id="apply">Apply</button>
    <button type="button" id="cancel">Cancel</button></form></dialog>`;
  const frame=$("canvas");
  paths.filter(p=>p!=="works.html").forEach((p,i)=>$("page").add(new Option(["Home","Profile","Contact"][i]||draft.projects[catalog[i-3].id].title,p)));
  $("page").onchange=()=>{frame.src=$("page").value};
  frame.onload=()=>{
    const path=frame.contentWindow.location.pathname.slice(1)||"index.html";
    $("page").value=path;
    if(editing) bind(frame.contentDocument,path);
    if(frame.dataset.scroll){
      frame.contentWindow.scrollTo({top:Number(frame.dataset.scroll),behavior:"instant"});
      delete frame.dataset.scroll;
    }
  };
  $("preview").onclick=()=>{editing=!editing;refresh()};
  $("undo").onclick=()=>{draft=historyStack.pop();refresh()};
  $("extra").onclick=options;
  $("cancel").onclick=()=>$("panel").close();
  $("publish").onclick=publish;
  $("exit").onclick=()=>{
    if(historyStack.length&&!confirm("Discard all unpublished changes?"))return;
    credential="";historyStack.length=0;location.replace("./");
  };
  addEventListener("beforeunload",e=>{if(historyStack.length||busy){e.preventDefault();e.returnValue=""}});
  refresh(true);
}
function refresh(first=false) {
  window.portfolioDraft=clone(draft);
  catalog.forEach((project,i)=>{$("page").options[i+3].textContent=draft.projects[project.id].title});
  const frame=$("canvas");
  $("preview").textContent=editing?"Preview":"Resume editing";
  $("undo").disabled=$("publish").disabled=!historyStack.length;
  $("extra").disabled=!editing;
  message(historyStack.length?historyStack.length+" unsaved changes":editing?"Click text or a photo to edit":"Preview only");
  if(first)frame.src="index.html";
  else {frame.dataset.scroll=frame.contentWindow.scrollY;frame.contentWindow.location.reload()}
}
function change(title,fields,image,append=false) {
  $("heading").textContent=title;$("inputs").replaceChildren();$("feedback").textContent="";
  const controls=fields.map(([label,path])=>{
    const wrap=document.createElement("label"), value=read(draft,path)||"";
    wrap.textContent=label;
    const input=document.createElement(value.length>75?"textarea":"input");
    input.value=value;
    if(input.tagName==="TEXTAREA")input.rows=6;
    if(path.endsWith("linkedinUrl")){input.type="url";input.pattern="https://.+"}
    if(path==="pages.contact.email")input.type="email";
    wrap.append(input);$("inputs").append(wrap);return {path,input};
  });
  const upload=document.createElement("input");
  if(image){
    upload.type="file";upload.accept="image/jpeg,image/png,image/webp";upload.required=!read(draft,image);
    const label=document.createElement("label");label.textContent=upload.required?"Choose photo":"Replace photo (optional)";
    label.append(upload);$("inputs").append(label);
  }
  if(image && image.startsWith("projects.") && read(draft,image)){
    const remove=document.createElement("button");
    remove.type="button";remove.textContent="Remove from gallery";
    remove.onclick=()=>{
      const next=clone(draft);
      set(next,image,"");
      const group=read(next,image.split(".items.")[0]);
      if(!group.items.some(i=>i.image))group.mode="comingSoon";
      historyStack.push(draft);draft=next;refresh();$("panel").close();
    };
    $("inputs").append(remove);
  }
  $("fields").onsubmit=async event=>{
    event.preventDefault();$("apply").disabled=true;
    try {
      const next=clone(draft);
      if(append)read(next,image.split(".items.")[0]).items.push({image:"",label:"",alt:""});
      for(const {path,input} of controls){
        const value=input.value.trim();
        if(!value && (read(draft,path)||path.endsWith(".label")) && !path.endsWith(".alt"))throw Error("Please enter a value.");
        set(next,path,value);
      }
      if(image&&upload.files[0]){
        const bitmap=await createImageBitmap(upload.files[0]);
        const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
        const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
        c.getContext("2d").drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
        const blob=await new Promise(resolve=>c.toBlob(resolve,"image/webp",.86));
        if(!blob||blob.type!=="image/webp")throw Error("Please use a browser with WebP support.");
        const url=URL.createObjectURL(blob);photos.set(url,blob);set(next,image,url);
        if(image.startsWith("projects."))set(next,image.split(".items.")[0]+".mode","photos");
      }
      if(JSON.stringify(next)!==JSON.stringify(draft)){historyStack.push(draft);draft=next;refresh()}
      $("panel").close();
    }catch(e){$("feedback").textContent=e.message}finally{$("apply").disabled=false}
  };
  $("panel").showModal();
}
function options(){
  const page=$("page").value,project=catalog.find(p=>p.page===page);
  if(project){
    const root="projects."+project.id+".photos.items",items=read(draft,root);
    let i=items.findIndex(x=>!x.image);if(i<0)i=items.length;
    const key=root+"."+i;
    return change("Add project photo",[["Caption",key+".label"],["Image description",key+".alt"]],key+".image",i===items.length);
  }
  const id=page==="index.html"?"home":page.split(".")[0],root="pages."+id+".";
  const fields=[["Browser title",root+"metaTitle"],["Search description",root+"metaDescription"]];
  if(["contact","about"].includes(id))fields.push(["LinkedIn URL",root+"linkedinUrl"]);
  change("Page options",fields);
}
  function fallback(project) {
    const escape = value => String(value || "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    return '<section class="project-hero"><div class="project-title"><p class="project-kicker">'+escape(project.type)+'</p><h1>'+escape(project.title)+'</h1><p>'+escape(project.summary)+'</p></div></section>';
  }

function bind(doc,page) {
  const project=catalog.find(p=>p.page===page);
  $("extra").textContent=project?"Add photo":"Page options";
  const sheet=doc.createElement("style");
  sheet.textContent="[data-editable]{cursor:pointer!important;outline:1px dashed #ef5b2470;outline-offset:2px}[data-editable]:is(:hover,:focus-visible){outline:2px solid #ef5b24;background-color:#ef5b2414}";
  doc.head.append(sheet);
  function mark(node,action){
    if(!node)return;
    node.dataset.editable="";node.tabIndex=0;
    const open=e=>{if(e.target.closest("[data-editable]")!==node)return;e.preventDefault();e.stopImmediatePropagation();action()};
    node.addEventListener("click",open,true);
    node.addEventListener("keydown",e=>{if(e.key==="Enter")open(e)});
  }
  function text(node,path,label="Text"){
    if(typeof read(draft,path)==="string")mark(node,()=>change("Edit "+label.toLowerCase(),[[label,path]]));
  }
  doc.querySelectorAll("[data-content]").forEach(n=>text(n,n.dataset.content));
  doc.querySelectorAll("[data-content-paragraphs]").forEach(n=>Array.from(n.children).forEach((p,i)=>text(p,n.dataset.contentParagraphs+"."+i,"Paragraph")));
  doc.querySelectorAll("[data-content-list] li").forEach((n,i)=>{
    const key=n.parentElement.dataset.contentList+"."+i;
    text(n.querySelector("strong"),key+".label");text(n.querySelector("span"),key+".text");
  });
  doc.querySelectorAll("[data-content-src]").forEach(img=>mark(img.parentElement,()=>change("Replace photo",[],img.dataset.contentSrc)));
  doc.querySelectorAll("[data-project-ribbon] a").forEach((a,i)=>text(a,"global.nav."+["works","about","contact"][i],"Navigation label"));
  doc.querySelectorAll(".work-project-tab").forEach(a=>{
    const p=catalog.find(item=>item.page===a.getAttribute("href"));
    if(p)mark(a,()=>change("Project card",[["Title","projects."+p.id+".title"],["Type","projects."+p.id+".type"]]));
  });
  if(!project)return;
  const root="projects."+project.id+".";
  for(const [sel,key] of Object.entries({
    ".project-title h1":"title",".project-hero > .project-kicker":"type",".project-title p:last-child":"summary",
    ".project-section h2":"projectTypeTitle",".project-section > div > p":"scope",".project-photos-section h2":"photos.title"
  }))text(doc.querySelector(sel),root+key,key.replace(/([A-Z])/g," $1").replace("photos.","Photo "));
  doc.querySelectorAll(".detail-list li").forEach((li,i)=>{
    const key=["role","system","primaryMedia","status"][i];
    mark(li,()=>change("Project detail",[["Label",root+key+"Label"],["Value",root+key]]));
  });
  doc.querySelectorAll("[data-model-src]").forEach((button,i)=>{
    const key=root+"modelOptions."+i;
    mark(button,()=>change("Model",[["Button label",key+".label"],["Description",key+".alt"]]));
  });
  const notes = [["Question","question"],["Engineering explanation","answer"],["Model and photo guide","guide"]];
  mark(doc.querySelector(".design-note h2"), () => change("Design Notes", notes.map(([label,key])=>[label,root+key])));
  for (const [label,key] of notes) text(doc.querySelector('[data-note="'+key+'"]'),root+key,label);
  const items=read(draft,root+"photos.items");
  const indexes=items.map((p,i)=>p.image?i:-1).filter(i=>i>=0);
  doc.querySelectorAll(".photo-open").forEach((button,i)=>{
    const key=root+"photos.items."+indexes[i];
    mark(button,()=>change("Project photo",[["Caption",key+".label"],["Image description",key+".alt"]],key+".image"));
  });
}
async function publish(){
  if(busy||!historyStack.length||!confirm("Publish this draft to noahkoury.com? GitHub Pages will deploy all changes together."))return;
  busy=true;$("canvas").inert=true;
  document.querySelectorAll("header button,header select").forEach(n=>n.disabled=true);
  try{
    message("Checking GitHub…");
    if(await head()!==base)throw Error("The repository changed. Review your edits before reloading.");
    const treeBase=(await git("commits/"+base)).tree.sha;
    const next=clone(draft),tree=[],version=Date.now();
    const add=(path,content)=>tree.push({path,mode:"100644",type:"blob",content});
    async function upload(obj,key){
      const blob=photos.get(obj[key]);if(!blob)return;
      message("Uploading photos…");
      const bytes=new Uint8Array(await blob.arrayBuffer());
      let binary="";
      for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      const {sha}=await git("blobs","POST",{encoding:"base64",content:btoa(binary)});
      obj[key]="assets/content/uploads/"+sha+".webp";
      if(!tree.some(e=>e.path===obj[key]))tree.push({path:obj[key],mode:"100644",type:"blob",sha});
    }
    for(const key of Object.keys(next.pages.about.photoImages))await upload(next.pages.about.photoImages,key);
    for(const p of Object.values(next.projects))for(const item of p.photos.items)await upload(item,"image");
    add("js/content.js","window.PORTFOLIO_CONTENT = "+JSON.stringify(next,null,2)+";\n");
    message("Preparing pages…");
    await Promise.all(paths.map(async path=>{
      const original=await file(path,base);
      let html=original.replace(/(js\/content\.js\?v=)[^"]+/,(_,prefix)=>prefix+version);
      if(original===html)throw Error("Missing content version in "+path);
      const p=catalog.find(p=>p.page===path);
      if(p)html=html.replace(/(<main [^>]*data-project-page[^>]*>)[\s\S]*?<\/main>/,(_,opening)=>opening+fallback(next.projects[p.id])+"</main>");
      add(path,html);
    }));
    const created=await git("trees","POST",{tree,base_tree:treeBase});
    const commit=await git("commits","POST",{message:"Edit portfolio from homepage",tree:created.sha,parents:[base]});
    await git("refs/heads/main","PATCH",{sha:commit.sha,force:false});
    base=commit.sha;historyStack.length=0;
    // Keep local image previews visible while Pages is deploying.
    message("Published to GitHub · deployment pending");
  }catch(e){message(e.message)}
  finally{
    busy=false;$("canvas").inert=false;
    document.querySelectorAll("header button,header select").forEach(n=>n.disabled=false);
    $("undo").disabled=$("publish").disabled=!historyStack.length;
    $("extra").disabled=!editing;
  }
}
