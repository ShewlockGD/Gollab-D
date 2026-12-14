/* Gollab-D 2.4 — perfiles con cosméticos equipados y asistente Golli. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const client=()=>{try{return typeof db!=="undefined"?db:null;}catch(_){return null;}};
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const safeColor=value=>typeof value==="string"&&/^#[0-9a-fA-F]{3,8}$/.test(value)?value:"#7de9d8";
const categoryLabel={name_style:"Estilo de nombre",badge:"Insignia",profile_background:"Fondo de perfil",ui_accent:"Color de interfaz",profile_frame:"Marco de perfil",avatar_effect:"Efecto de avatar",site_theme:"Tema del sitio",font:"Tipografía",layout:"Diseño de perfil",decoration:"Decoración",theme:"Tema",frame:"Marco",effect:"Efecto"};

function mountPublicProfileDecorator(){
 const original=window.gdShowPublicProfile;
 if(typeof original!=="function"||original.__gd24Wrapped)return;
 const wrapped=async function(id){
  const result=await original.apply(this,arguments);
  const supabase=client(),body=$("gdDetailBody");
  if(!supabase||!body||!id)return result;
  const {data,error}=await supabase.rpc("gd_public_cosmetics",{p_user_id:id});
  if(error)return result;
  body.querySelector(".gd24-public-cosmetics")?.remove();
  const items=Array.isArray(data)?data:[];
  const section=document.createElement("section");
  section.className="gd24-public-cosmetics";
  const heading=document.createElement("div");
  heading.className="gd24-public-cosmetics-heading";
  const title=document.createElement("h3");
  title.textContent="Colección de cosméticos";
  const note=document.createElement("p");
  note.textContent="Aquí aparecen los cosméticos que ha conseguido. «Equipado» indica cuáles forman parte de su personalización activa."
  heading.append(title,note);
  section.appendChild(heading);
  if(items.length){
   const list=document.createElement("div");
   list.className="gd24-cosmetic-list";
   for(const item of items){
    const accent=safeColor(item?.appearance?.accent||item?.appearance?.color);
    const chip=document.createElement("div");
    chip.className="gd24-cosmetic-chip";
    chip.style.setProperty("--gd24-cosmetic-accent",accent);
    const icon=document.createElement("span");
    icon.className="gd24-cosmetic-icon";
    icon.textContent=item.category==="badge"?"✦":item.category==="profile_frame"?"▣":item.category==="profile_background"?"▤":item.category==="font"?"Aa":"◈";
    const copy=document.createElement("span");
    copy.className="gd24-cosmetic-copy";
    const name=document.createElement("strong");
    name.textContent=item.name||"Cosmético";
    const meta=document.createElement("small");
    meta.textContent=(categoryLabel[item.category]||String(item.category||"Cosmético").replaceAll("_"," "))+" · "+(item.equipped?"Equipado":"En colección");
    copy.append(name,meta);
    const rarity=document.createElement("span");
    rarity.className="gd24-cosmetic-rarity";
    rarity.textContent=({common:"Común",rare:"Raro",epic:"Épico",legendary:"Legendario"})[item.rarity]||"Cosmético";
    chip.append(icon,copy,rarity);
    list.appendChild(chip);
   }
   section.appendChild(list);
   const nameStyle=items.find(item=>item.category==="name_style"&&item.equipped);
   const profileHeading=body.querySelector(".posthead h3");
   if(nameStyle&&profileHeading){
    const accent=safeColor(nameStyle.appearance?.color||nameStyle.appearance?.accent);
    profileHeading.style.color=accent;
    if(nameStyle.id==="name-style-glow"||nameStyle.appearance?.glow){
     profileHeading.style.textShadow="0 0 8px "+accent+", 0 0 18px "+accent;
    }
   }
  }else{
   const empty=document.createElement("p");
   empty.className="gd24-cosmetics-empty";
   empty.textContent="Todavía no tiene cosméticos en su colección."
   section.appendChild(empty);
  }
  const profileHeader=body.querySelector(".posthead");
  if(profileHeader)profileHeader.insertAdjacentElement("afterend",section);
  else body.prepend(section);
  return result;
 };
 wrapped.__gd24Wrapped=true;
 window.gdShowPublicProfile=wrapped;
}

function mountGolli(){
 if($("golliLauncher"))return;
 const launcher=document.createElement("button");
 launcher.id="golliLauncher";
 launcher.type="button";
 launcher.className="gd24-golli-launcher";
 launcher.setAttribute("aria-label","Abrir Golli, asistente de Geometry Dash");
 launcher.innerHTML='<span class="gd24-golli-orb">G</span><span class="gd24-golli-launcher-label">Golli</span><span class="gd24-golli-launcher-spark">✦</span>';

 const panel=document.createElement("section");
 panel.id="golliPanel";
 panel.className="gd24-golli-panel";
 panel.hidden=true;
 panel.setAttribute("role","dialog");
 panel.setAttribute("aria-label","Chat con Golli");
 panel.innerHTML=
  '<header class="gd24-golli-header"><div class="gd24-golli-avatar">G<span>✦</span></div><div class="gd24-golli-header-copy"><strong>Golli</strong><small>Tu asistente de Geometry Dash</small><span class="gd24-golli-status"><i></i> Lista para ayudarte</span></div><button type="button" class="gd24-golli-close" id="golliClose" aria-label="Cerrar Golli">×</button></header>'+
  '<div class="gd24-golli-chat" id="golliChat" aria-live="polite"></div>'+
  '<div class="gd24-golli-quick" id="golliQuick"><button type="button" data-golli-prompt="Explícame cómo funcionan los triggers de Geometry Dash con ejemplos.">Triggers</button><button type="button" data-golli-prompt="Ayúdame a planear un nivel de Geometry Dash desde cero.">Crear un nivel</button><button type="button" data-golli-prompt="¿Qué novedades recientes hay en Geometry Dash? Busca fuentes actuales.">Novedades</button></div>'+
  '<form class="gd24-golli-composer" id="golliForm"><textarea id="golliInput" rows="2" maxlength="4000" placeholder="Pregúntale algo a Golli..." aria-label="Mensaje para Golli"></textarea><button id="golliSend" type="submit" aria-label="Enviar mensaje">➤</button></form>'+
  '<div class="gd24-golli-footnote">Tus mensajes se envían al servicio de IA para generar respuestas; el chat no se guarda en tu perfil. Puedo consultar la Demonlist de Pointercrate cuando sea relevante. La búsqueda web general todavía no está activada; por eso no puedo prometer consultar cualquier novedad de internet. Verifica datos importantes y no compartas contraseñas ni datos privados.</div>';
 document.body.append(launcher,panel);

 const chat=$("golliChat"),form=$("golliForm"),input=$("golliInput"),send=$("golliSend");
 const history=[];
 let busy=false;
 function appendInline(parent,text){
  const pattern=/\*\*([^*]+?)\*\*|__([^_]+?)__|~~([^~]+?)~~|\*([^*]+?)\*|_([^_]+?)_|\+\+([^+]+?)\+\+|`([^`]+?)`|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;
  let last=0,match;
  while((match=pattern.exec(text))){
   if(match.index>last)parent.append(document.createTextNode(text.slice(last,match.index)));
   let node;
   if(match[1]||match[2]){node=document.createElement("strong");node.textContent=match[1]||match[2];}
   else if(match[3]){node=document.createElement("del");node.textContent=match[3];}
   else if(match[4]||match[5]){node=document.createElement("em");node.textContent=match[4]||match[5];}
   else if(match[6]){node=document.createElement("u");node.textContent=match[6];}
   else if(match[7]){node=document.createElement("code");node.textContent=match[7];}
   else {node=document.createElement("a");node.textContent=match[8];node.href=match[9];node.target="_blank";node.rel="noopener noreferrer";}
   parent.appendChild(node);last=pattern.lastIndex;
  }
  if(last<text.length)parent.append(document.createTextNode(text.slice(last)));
 }
 function renderMarkdown(container,source){
  const lines=String(source??"").replace(/\r/g,"").split("\n");
  let paragraph=[],list=null,listType="";
  const flushParagraph=()=>{if(!paragraph.length)return;const p=document.createElement("p");paragraph.forEach((line,i)=>{if(i)p.append(document.createElement("br"));appendInline(p,line);});container.appendChild(p);paragraph=[];};
  const flushList=()=>{if(!list)return;container.appendChild(list);list=null;listType="";};
  for(const raw of lines){
   const line=raw.trim();
   if(!line){flushParagraph();flushList();continue;}
   const heading=line.match(/^(#{1,3})\s+(.+)$/);
   if(heading){flushParagraph();flushList();const h=document.createElement("h"+Math.min(heading[1].length+1,4));appendInline(h,heading[2]);container.appendChild(h);continue;}
   if(/^([-*_])(?:\s*\1){2,}$/.test(line)){flushParagraph();flushList();container.appendChild(document.createElement("hr"));continue;}
   const item=line.match(/^\s*([-*+] |\d+[.)] )(.+)$/);
   if(item){flushParagraph();const type=/^\d/.test(item[1])?"ol":"ul";if(!list||listType!==type){flushList();list=document.createElement(type);listType=type;}const li=document.createElement("li");appendInline(li,item[2]);list.appendChild(li);continue;}
   if(line.startsWith(">")){flushParagraph();flushList();const q=document.createElement("blockquote");appendInline(q,line.replace(/^>\s?/,""));container.appendChild(q);continue;}
   flushList();paragraph.push(line);
  }
  flushParagraph();flushList();
 }
 function addMessage(role,content,sources=[],searchQueries=[]){
  const row=document.createElement("article");
  row.className="gd24-golli-message "+(role==="user"?"is-user":"is-assistant");
  const label=document.createElement("small");
  label.textContent=role==="user"?"Tú":"Golli";
  const bubble=document.createElement("div");
  bubble.className="gd24-golli-bubble";
  if(role==="user")bubble.textContent=content;else renderMarkdown(bubble,content);
  row.append(label,bubble);
  if(searchQueries.length){
   const queryBox=document.createElement("div");
   queryBox.className="gd24-golli-sources";
   const queryCaption=document.createElement("small");
   queryCaption.textContent="Búsquedas realizadas";
   queryBox.appendChild(queryCaption);
   for(const query of searchQueries.slice(0,5)){
    const item=document.createElement("span");
    item.textContent=String(query).slice(0,180);
    queryBox.appendChild(item);
   }
   row.appendChild(queryBox);
  }
  if(sources.length){
   const sourceBox=document.createElement("div");
   sourceBox.className="gd24-golli-sources";
   const caption=document.createElement("small");
   caption.textContent="Fuentes consultadas";
   sourceBox.appendChild(caption);
   for(const source of sources.slice(0,6)){
    if(typeof source?.url!=="string"||!source.url.startsWith("https://"))continue;
    const link=document.createElement("a");
    link.href=source.url;link.target="_blank";link.rel="noopener noreferrer";
    link.textContent=source.title||source.url;
    sourceBox.appendChild(link);
   }
   row.appendChild(sourceBox);
  }
  chat.appendChild(row);
  chat.scrollTop=chat.scrollHeight;
 }
 function addWelcome(){
  if(chat.childElementCount)return;
  addMessage("assistant","¡Hola! Soy Golli, tu asistente de Geometry Dash. Puedo explicarte triggers, ayudarte con layouts y decoración, planear niveles y consultar la Demonlist de Pointercrate cuando sea relevante. La búsqueda web general aún no está activada. ¿Qué estás creando hoy?");
 }
 function open(){
  panel.hidden=false;
  launcher.classList.add("is-active");
  addWelcome();
  input.focus();
 }
 function close(){
  panel.hidden=true;
  launcher.classList.remove("is-active");
 }
 function authPrompt(){
  addMessage("assistant","Para usar el chat de Golli necesitas iniciar sesión en Gollab-D. La conversación no se guarda en tu perfil.");
  if(typeof window.showAuth==="function")window.showAuth();
 }
 async function sendMessage(text){
  const value=String(text||"").trim();
  if(!value||busy)return;
  const supabase=client();
  if(!supabase){addMessage("assistant","No pude conectar con Gollab-D. Recarga la página e inténtalo otra vez.");return;}
  let session=null;
  try{
   const result=await supabase.auth.getSession();
   session=result?.data?.session||null;
  }catch(_){}
  if(!session){authPrompt();return;}
  const recent=[...history,{role:"user",content:value}].slice(-12);
  history.push({role:"user",content:value});
  addMessage("user",value);
  input.value="";
  busy=true;send.disabled=true;send.textContent="…";input.disabled=true;
  const typing=document.createElement("div");
  typing.className="gd24-golli-typing";typing.textContent="Golli está pensando…";typing.id="golliTyping";
  chat.appendChild(typing);chat.scrollTop=chat.scrollHeight;
  try{
   const {data,error}=await supabase.functions.invoke("golli-chat",{body:{messages:recent}});
   if(error){let details=null;try{details=await error.context?.clone?.().json();}catch(_){}throw new Error(details?.error||error.message||"No se pudo contactar con Golli.");}
   if(!data||typeof data.reply!=="string")throw new Error(data?.error||"Golli no pudo responder esta vez.");
   history.push({role:"assistant",content:data.reply});
   addMessage("assistant",data.reply,Array.isArray(data.sources)?data.sources:[],Array.isArray(data.searchQueries)?data.searchQueries:[]);
  }catch(error){
   const message=String(error?.message||"Error desconocido.");
   addMessage("assistant",message.includes("GEMINI_API_KEY")||message.includes("Falta configurar")
    ?"Golli está instalada, pero falta configurar GEMINI_API_KEY en los secretos de Supabase."
    :"No pude completar la respuesta: "+message);
  }finally{
   $("golliTyping")?.remove();
   busy=false;send.disabled=false;send.textContent="➤";input.disabled=false;input.focus();
  }
 }
 launcher.addEventListener("click",()=>panel.hidden?open():close());
 $("golliClose").addEventListener("click",close);
 form.addEventListener("submit",event=>{event.preventDefault();sendMessage(input.value);});
 input.addEventListener("keydown",event=>{
  if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();form.requestSubmit();}
 });
 panel.querySelectorAll("[data-golli-prompt]").forEach(button=>{
  button.addEventListener("click",()=>sendMessage(button.dataset.golliPrompt));
 });
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden)close();});
 window.gdGolliOpen=open;
 window.gdGolliClose=close;
}

function boot(){
 mountPublicProfileDecorator();
 mountGolli();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});
else boot();
})();
