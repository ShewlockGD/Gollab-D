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
  '<header class="gd24-golli-header"><div class="gd24-golli-avatar">G<span>✦</span></div><div class="gd24-golli-header-copy"><strong>Fast-Chat</strong><small>Tu asistente rápido</small><span class="gd24-golli-status"><i></i> Lista para ayudarte</span></div><button type="button" class="gd24-golli-save" id="golliSaveFast">Guardar Chat</button><button type="button" class="gd24-golli-close" id="golliClose" aria-label="Cerrar Golli">×</button></header>'+
  '<div class="gd24-golli-chat" id="golliChat" aria-live="polite"></div>'+
  '<div class="gd24-golli-quick" id="golliQuick"><button type="button" data-golli-prompt="Explícame cómo funcionan los triggers de Geometry Dash con ejemplos.">Triggers</button><button type="button" data-golli-prompt="Ayúdame a planear un nivel de Geometry Dash desde cero.">Crear un nivel</button><button type="button" data-golli-prompt="¿Qué novedades recientes hay en Geometry Dash? Busca fuentes actuales.">Novedades</button></div>'+
  '<form class="gd24-golli-composer" id="golliForm"><textarea id="golliInput" rows="2" maxlength="4000" placeholder="Pregúntale algo a Golli..." aria-label="Mensaje para Golli"></textarea><button id="golliSend" type="submit" aria-label="Enviar mensaje">➤</button></form>'+
  '<div class="gd24-golli-footnote">Fast-Chat no se guarda automáticamente: pulsa «Guardar Chat» para conservarlo en Golli AI. En Golli AI tus conversaciones se guardan en tu cuenta. Puedo consultar datos de Pointercrate cuando sean relevantes; la búsqueda web general todavía no está activada. No compartas contraseñas ni datos privados.</div>';
 document.body.append(launcher,panel);

 const sidebar=document.querySelector(".sidebar");
 if(sidebar&&!document.getElementById("gd24SidebarToggle")){
  const toggle=document.createElement("button");toggle.id="gd24SidebarToggle";toggle.type="button";toggle.className="gd24-sidebar-toggle";toggle.innerHTML="<span>☰</span> Ocultar menú";toggle.setAttribute("aria-label","Ocultar menú lateral");
  sidebar.prepend(toggle);
  const reopen=document.createElement("button");reopen.id="gd24SidebarReopen";reopen.type="button";reopen.className="gd24-sidebar-reopen";reopen.textContent="☰";reopen.title="Mostrar menú";reopen.setAttribute("aria-label","Mostrar menú lateral");document.body.appendChild(reopen);
  const setCollapsed=collapsed=>{document.body.classList.toggle("gd24-sidebar-collapsed",collapsed);toggle.setAttribute("aria-expanded",String(!collapsed));reopen.hidden=!collapsed;};
  toggle.addEventListener("click",()=>setCollapsed(true));reopen.addEventListener("click",()=>setCollapsed(false));
 }
 if(sidebar&&!document.getElementById("golliAiNav")){
  const nav=document.createElement("button");nav.id="golliAiNav";nav.className="navbtn";nav.dataset.page="golli-ai";nav.innerHTML="<span>✦</span> Golli AI";
  const rewards=sidebar.querySelector('[data-page="rewards"]');if(rewards)rewards.insertAdjacentElement("afterend",nav);else sidebar.appendChild(nav);
  nav.addEventListener("click",()=>window.go("golli-ai"));
 }
 const main=document.querySelector("main.main");
 if(main&&!document.getElementById("golli-ai")){
  const page=document.createElement("section");page.id="golli-ai";page.className="page gd24-golli-full-page";
  page.innerHTML='<div class="gd24-golli-full-shell"><aside class="gd24-golli-history"><button type="button" class="gd24-golli-history-toggle" id="golliHistoryToggle" aria-label="Ocultar historial">‹</button><div class="gd24-golli-history-brand"><span>G</span><div><strong>Golli AI</strong><small>GEOMETRY DASH COPILOT</small></div></div><button type="button" class="gd24-golli-new-chat" id="golliNewChat">＋ Nuevo chat</button><div class="gd24-golli-history-label">TUS CONVERSACIONES</div><div id="golliChatList" class="gd24-golli-chat-list"><div class="gd24-golli-history-empty">Tus conversaciones aparecerán aquí.</div></div><div class="gd24-golli-history-foot">Tus chats se guardan en tu cuenta.</div></aside><section class="gd24-golli-full-main"><header class="gd24-golli-full-top"><button type="button" class="gd24-golli-history-show" id="golliHistoryShow" aria-label="Mostrar historial">☰</button><div><span class="gd24-golli-full-orb">G</span><div><strong>Golli AI</strong><small>Tu espacio de conversación</small></div></div><div class="gd24-golli-full-actions"><button type="button" id="golliFullBack" class="gd24-golli-fast-link">← Volver a Gollab-D</button><button type="button" id="golliFullFast" class="gd24-golli-fast-link">Abrir Fast-Chat ↗</button></div></header><div id="golliFullMessages" class="gd24-golli-full-messages"><div class="gd24-golli-empty-state"><span>✦</span><h2>¿Qué vamos a crear hoy?</h2><p>Pregúntame sobre Geometry Dash o sobre cualquier función de Gollab-D.</p><div class="gd24-golli-starters"><button data-full-prompt="¿Cómo hago una publicación en Gollab-D?">Cómo publicar</button><button data-full-prompt="¿Cómo creo un proyecto y encuentro colaboradores?">Crear un proyecto</button><button data-full-prompt="Explícame cómo funcionan las misiones y recompensas.">Misiones y recompensas</button></div></div></div><form id="golliFullForm" class="gd24-golli-full-composer"><textarea id="golliFullInput" rows="1" maxlength="4000" placeholder="Pregúntale a Golli..." aria-label="Mensaje para Golli AI"></textarea><button type="submit" id="golliFullSend">↑</button></form><div class="gd24-golli-full-disclaimer">Golli puede equivocarse. No compartas contraseñas ni información privada.</div></section></div>';
  main.appendChild(page);
 }

 const chat=$("golliChat"),form=$("golliForm"),input=$("golliInput"),send=$("golliSend");
 const history=[];
 let busy=false;
 const fullPage=$("golli-ai"),fullChat=$("golliFullMessages"),fullForm=$("golliFullForm"),fullInput=$("golliFullInput"),fullSend=$("golliFullSend"),chatList=$("golliChatList");
 let fullHistory=[],activeChatId=null,fullBusy=false;
 const cleanTitle=value=>String(value||"Nueva conversación").replace(/\\s+/g," ").trim().slice(0,54)||"Nueva conversación";
 async function persistMessage(chatId,role,content,sources=[],searchQueries=[]){
  const supabase=client();if(!supabase||!chatId)return;
  const {data:sessionData}=await supabase.auth.getSession();const userId=sessionData?.session?.user?.id;if(!userId)return;
  const {error}=await supabase.from("gd_golli_chat_messages").insert({chat_id:chatId,user_id:userId,role,content,sources,search_queries:searchQueries});
  if(error)console.warn("Golli chat save:",error.message);
  await supabase.from("gd_golli_chats").update({updated_at:new Date().toISOString()}).eq("id",chatId);
 }
 async function createFullChat(){
  const supabase=client();if(!supabase)return null;
  const {data:sessionData}=await supabase.auth.getSession();const userId=sessionData?.session?.user?.id;if(!userId){if(typeof window.showAuth==="function")window.showAuth();return null;}
  const {data,error}=await supabase.from("gd_golli_chats").insert({user_id:userId,title:"Nueva conversación",mode:"full"}).select("id").single();
  if(error){console.error(error);return null;}return data.id;
 }
 async function loadChatList(){
  if(!chatList)return;const supabase=client();if(!supabase)return;
  const {data:sessionData}=await supabase.auth.getSession();if(!sessionData?.session){chatList.innerHTML='<div class="gd24-golli-history-empty">Inicia sesión para ver tus conversaciones.</div>';return;}
  const {data,error}=await supabase.from("gd_golli_chats").select("id,title,updated_at").order("updated_at",{ascending:false}).limit(80);
  if(error){chatList.innerHTML='<div class="gd24-golli-history-empty">No se pudo cargar el historial.</div>';return;}
  chatList.replaceChildren();
  if(!data?.length){chatList.innerHTML='<div class="gd24-golli-history-empty">Todavía no tienes conversaciones.</div>';return;}
  for(const item of data){const row=document.createElement("div");row.className="gd24-golli-history-row";
   const openBtn=document.createElement("button");openBtn.type="button";openBtn.className="gd24-golli-history-item";openBtn.textContent=item.title;openBtn.addEventListener("click",()=>openFullChat(item.id));
   const del=document.createElement("button");del.type="button";del.className="gd24-golli-delete-chat";del.textContent="×";del.title="Eliminar conversación";del.addEventListener("click",async()=>{if(!confirm("¿Eliminar esta conversación?"))return;await supabase.from("gd_golli_chats").delete().eq("id",item.id);if(activeChatId===item.id)startFullChat();await loadChatList();});
   row.append(openBtn,del);chatList.appendChild(row);
  }
 }
 async function startFullChat(){
  activeChatId=await createFullChat();fullHistory=[];if(fullChat)fullChat.replaceChildren();if(!activeChatId)return;
  const welcome=document.createElement("div");welcome.className="gd24-golli-empty-state";welcome.innerHTML='<span>✦</span><h2>¿Qué vamos a crear hoy?</h2><p>Pregúntame sobre Geometry Dash o sobre cualquier función de Gollab-D.</p>';fullChat.appendChild(welcome);await loadChatList();
 }
 async function openFullChat(chatId){
  const supabase=client();if(!supabase)return;activeChatId=chatId;fullHistory=[];fullChat.replaceChildren();
  const {data,error}=await supabase.from("gd_golli_chat_messages").select("role,content,sources,search_queries").eq("chat_id",chatId).order("created_at",{ascending:true});
  if(error){addMessage("assistant","No pude abrir esta conversación.",[],[],fullChat);return;}
  for(const msg of data||[]){fullHistory.push({role:msg.role,content:msg.content});addMessage(msg.role,msg.content,Array.isArray(msg.sources)?msg.sources:[],Array.isArray(msg.search_queries)?msg.search_queries:[],fullChat);}
  await loadChatList();
 }
 async function sendFullMessage(raw){
  const value=String(raw||"").trim();if(!value||fullBusy)return;
  const supabase=client();if(!supabase)return;
  const {data:sessionData}=await supabase.auth.getSession();if(!sessionData?.session){if(typeof window.showAuth==="function")window.showAuth();return;}
  if(!activeChatId){activeChatId=await createFullChat();if(!activeChatId)return;}
  const welcome=fullChat.querySelector(".gd24-golli-empty-state");welcome?.remove();
  fullHistory.push({role:"user",content:value});addMessage("user",value,[],[],fullChat);await persistMessage(activeChatId,"user",value);
  fullInput.value="";fullBusy=true;fullSend.disabled=true;
  const typing=document.createElement("div");typing.className="gd24-golli-typing";typing.textContent="Golli está pensando…";fullChat.appendChild(typing);
  try{
   const recent=fullHistory.slice(-12);const {data,error}=await supabase.functions.invoke("golli-chat",{body:{messages:recent}});
   if(error){let details=null;try{details=await error.context?.clone?.().json();}catch(_){}throw new Error(details?.error||error.message||"No se pudo contactar con Golli.");}
   if(!data||typeof data.reply!=="string")throw new Error(data?.error||"Golli no pudo responder.");
   fullHistory.push({role:"assistant",content:data.reply});addMessage("assistant",data.reply,data.sources||[],data.searchQueries||[],fullChat);
   await persistMessage(activeChatId,"assistant",data.reply,data.sources||[],data.searchQueries||[]);
   const first=fullHistory.find(m=>m.role==="user");if(first){await supabase.from("gd_golli_chats").update({title:cleanTitle(first.content),updated_at:new Date().toISOString()}).eq("id",activeChatId);}
   await loadChatList();
  }catch(e){addMessage("assistant","No pude completar la respuesta: "+String(e?.message||e),[],[],fullChat);}
  finally{typing.remove();fullBusy=false;fullSend.disabled=false;fullInput.focus();}
 }
 async function saveFastChat(){
  if(!history.length){addMessage("assistant","Primero envíame un mensaje para poder guardar este chat.");return;}
  const supabase=client();if(!supabase)return;const {data:sessionData}=await supabase.auth.getSession();const userId=sessionData?.session?.user?.id;
  if(!userId){if(typeof window.showAuth==="function")window.showAuth();return;}
  const first=history.find(m=>m.role==="user");const {data,error}=await supabase.from("gd_golli_chats").insert({user_id:userId,title:cleanTitle(first?.content),mode:"fast_saved"}).select("id").single();
  if(error){addMessage("assistant","No se pudo guardar el chat: "+error.message);return;}
  const rows=history.map(m=>({chat_id:data.id,user_id:userId,role:m.role,content:m.content,sources:Array.isArray(m.sources)?m.sources:[],search_queries:Array.isArray(m.searchQueries)?m.searchQueries:[]}));
  const saved=await supabase.from("gd_golli_chat_messages").insert(rows);
  if(saved.error){await supabase.from("gd_golli_chats").delete().eq("id",data.id);addMessage("assistant","No se pudieron guardar todos los mensajes: "+saved.error.message);return;}
  addMessage("assistant","Chat guardado en Golli AI. Ya puedes encontrarlo en tu historial.");
  const saveButton=$("golliSaveFast");if(saveButton){saveButton.textContent="Guardado ✓";saveButton.disabled=true;}
 }
 function appendInline(parent,text){
  text=String(text).replace(/\\([*_~+`=])/g,"$1");
  const pattern=/\*\*([^*]+?)\*\*|__([^_]+?)__|~~([^~]+?)~~|\*([^*]+?)\*|_([^_]+?)_|\+\+([^+]+?)\+\+|==([^=]+?)==|<u>(.*?)<\/u>|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;
  let last=0,match;
  while((match=pattern.exec(text))){
   if(match.index>last)parent.append(document.createTextNode(text.slice(last,match.index)));
   let node;
   if(match[1]||match[2]){node=document.createElement("strong");node.textContent=match[1]||match[2];}
   else if(match[3]){node=document.createElement("del");node.textContent=match[3];}
   else if(match[4]||match[5]){node=document.createElement("em");node.textContent=match[4]||match[5];}
   else if(match[6]||match[8]){node=document.createElement("u");node.textContent=match[6]||match[8];}
   else if(match[7]){node=document.createElement("span");node.className="gd24-golli-highlight";node.textContent=match[7];}
   else {node=document.createElement("a");node.textContent=match[9];node.href=match[10];node.target="_blank";node.rel="noopener noreferrer";}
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
 function addMessage(role,content,sources=[],searchQueries=[],targetChat=chat){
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
  targetChat.appendChild(row);
  targetChat.scrollTop=targetChat.scrollHeight;
 }
 function addWelcome(){
  if(chat.childElementCount)return;
  addMessage("assistant","¡Hola! Soy Golli, tu asistente de Geometry Dash. Puedo explicarte triggers, ayudarte con layouts y decoración, planear niveles y consultar la Demonlist de Pointercrate cuando sea relevante. Puedo ayudarte con Geometry Dash y explicarte cómo usar Gollab-D. La búsqueda web general aún no está activada, pero puedo consultar algunas fuentes especializadas. ¿Qué estás creando hoy?");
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
  const saveButton=$("golliSaveFast");if(saveButton){saveButton.textContent="Guardar Chat";saveButton.disabled=false;}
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
   history.push({role:"assistant",content:data.reply,sources:Array.isArray(data.sources)?data.sources:[],searchQueries:Array.isArray(data.searchQueries)?data.searchQueries:[]});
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
 $("golliSaveFast").addEventListener("click",saveFastChat);
 if(fullForm){fullForm.addEventListener("submit",event=>{event.preventDefault();sendFullMessage(fullInput.value);});fullInput.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();fullForm.requestSubmit();}});}
 const golliShell=document.querySelector(".gd24-golli-full-shell");
 const setHistoryCollapsed=collapsed=>{golliShell?.classList.toggle("history-collapsed",collapsed);$("golliHistoryShow")?.toggleAttribute("hidden",!collapsed);};
 $("golliHistoryToggle")?.addEventListener("click",()=>setHistoryCollapsed(true));
 $("golliHistoryShow")?.addEventListener("click",()=>setHistoryCollapsed(false));
 setHistoryCollapsed(false);
 const syncGolliViewport=()=>{const active=!!fullPage?.classList.contains("active");document.body.classList.toggle("gd24-golli-viewport-lock",active);};
 if(fullPage){const viewportObserver=new MutationObserver(syncGolliViewport);viewportObserver.observe(fullPage,{attributes:true,attributeFilter:["class"]});syncGolliViewport();}
 $("golliNewChat")?.addEventListener("click",startFullChat);
 $("golliFullBack")?.addEventListener("click",()=>window.go("home"));
 $("golliFullFast")?.addEventListener("click",()=>{window.go("home");open();});
 fullPage?.querySelectorAll("[data-full-prompt]").forEach(button=>button.addEventListener("click",()=>sendFullMessage(button.dataset.fullPrompt)));
 if(fullPage){const observer=new MutationObserver(()=>{if(fullPage.classList.contains("active"))loadChatList();});observer.observe(fullPage,{attributes:true,attributeFilter:["class"]});}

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
 window.gdGolliSaveFast=saveFastChat;
 window.gdGolliOpenFull=()=>window.go("golli-ai");
}

function boot(){
 mountPublicProfileDecorator();
 mountGolli();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});
else boot();
})();
