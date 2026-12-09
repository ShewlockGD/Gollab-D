
/* Gollab-D 2.1 — módulos conectados: grupos, colecciones, tienda, progreso y biblioteca */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=v=>typeof window.escapeHTML==="function"?window.escapeHTML(v):String(v??"");
const toast=(m,e=false)=>window.gdToast?window.gdToast(m,e):alert(m);
const signedIn=()=>{if(typeof currentUser==="undefined"||!currentUser){toast("Inicia sesión para continuar.",true);window.showAuth?.();return false;}return true;};
const dbReady=()=>typeof db!=="undefined"&&!!db;
const uid=()=>typeof currentUser!=="undefined"&&currentUser?currentUser.id:null;
const date=v=>v?new Date(v).toLocaleString("es-MX",{dateStyle:"medium",timeStyle:"short"}):"";
let activeGroup=null,groupChannel=null,notificationChannel=null,dmChannel=null,groupCache=[];
const rpcError=e=>e?.message||"Ocurrió un error inesperado.";
function pageHead(title,subtitle,action=""){return '<div class="gd21-page-head"><div><h2>'+esc(title)+'</h2><p class="gd21-muted">'+esc(subtitle||"")+'</p></div>'+action+'</div>';}
function empty(t){return '<div class="gd21-empty">'+esc(t)+'</div>';}
function period(frequency){
 const d=new Date();
 if(frequency==="daily")return d.toISOString().slice(0,10);
 const dateUtc=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));
 dateUtc.setUTCDate(dateUtc.getUTCDate()+4-(dateUtc.getUTCDay()||7));
 const isoYear=dateUtc.getUTCFullYear();
 const yearStart=new Date(Date.UTC(isoYear,0,1));
 const week=Math.floor((dateUtc-yearStart)/604800000)+1;
 return isoYear+"-W"+String(week).padStart(2,"0");
}
function mountPages(){
 const main=document.querySelector("main.main");
 if(main&&!$("library")){const section=document.createElement("section");section.className="page";section.id="library";main.insertBefore(section,$("profile"));}
 const groups=$("groups");
 if(groups)groups.innerHTML=pageHead("Grupos y equipos","Crea un espacio para coordinar decoradores, verificadores, músicos y otros colaboradores.",'<button class="btn" type="button" id="gd21CreateGroupToggle">＋ Crear grupo</button>')+
 '<form class="card gd21-form" id="gd21GroupForm" hidden><div><label for="gd21GroupName">Nombre del grupo</label><input id="gd21GroupName" maxlength="48" minlength="3" required placeholder="Ej. Team Geometry"></div><div><label for="gd21GroupVisibility">Visibilidad</label><select id="gd21GroupVisibility"><option value="public">Público</option><option value="private">Privado</option></select></div><div class="wide"><label for="gd21GroupDescription">Descripción</label><textarea id="gd21GroupDescription" rows="2" maxlength="600" placeholder="¿Qué hacen como equipo?"></textarea></div><div class="wide"><label>Personas que formarán parte</label><p class="gd21-muted">Solo amistades aceptadas o personas con las que ya intercambiaste mensajes.</p><div id="gd21GroupContacts" class="gd21-contact-picker">'+empty("Cargando contactos elegibles...")+'</div></div><div class="wide gd21-actions"><button class="btn" type="submit">Crear grupo</button><button class="btn secondary" type="button" id="gd21CancelGroup">Cancelar</button></div></form><div id="gd21GroupDetail"></div><div id="gd21GroupList" class="gd21-grid">'+empty("Cargando grupos...")+'</div>';
 const friends=$("friends");
 if(main&&!friends){const section=document.createElement("section");section.className="page";section.id="friends";main.insertBefore(section,$("profile"));}
 const friendsPage=$("friends");
 if(friendsPage)friendsPage.innerHTML=pageHead("Amistades","Envía solicitudes y administra tus amistades de Gollab-D.")+
 '<div class="card gd21-form"><label for="gd21FriendSearch">Buscar creador por nombre de usuario</label><div class="gd21-inline"><input id="gd21FriendSearch" maxlength="32" placeholder="Nombre de usuario"><button class="btn" id="gd21FriendSearchButton" type="button">Buscar</button></div><div id="gd21FriendSearchResults"></div></div><div class="sectionhead"><h3>Solicitudes recibidas</h3></div><div id="gd21IncomingFriends" class="gd21-list"></div><div class="sectionhead"><h3>Solicitudes enviadas</h3></div><div id="gd21OutgoingFriends" class="gd21-list"></div><div class="sectionhead"><h3>Mis amistades</h3></div><div id="gd21FriendList" class="gd21-grid"></div>';
 const sidebarFriends=document.querySelector(".sidebar");
 if(sidebarFriends&&!sidebarFriends.querySelector('[data-page="friends"]')){const nav=document.createElement("button");nav.className="navbtn";nav.dataset.page="friends";nav.innerHTML="<span>♧</span> Amistades";const anchor=sidebarFriends.querySelector('[data-page="groups"]');if(anchor)anchor.after(nav);else sidebarFriends.appendChild(nav);}
 const collection=$("collection");
 if(collection)collection.innerHTML=pageHead("Tu colección","Guarda publicaciones y proyectos que quieras consultar después.")+
 '<form class="card gd21-form" id="gd21CollectionForm"><div><label for="gd21CollectionName">Nueva colección</label><input id="gd21CollectionName" maxlength="48" required placeholder="Inspiración, proyectos favoritos..."></div><div><label for="gd21CollectionVisibility">Visibilidad</label><select id="gd21CollectionVisibility"><option value="false">Privada</option><option value="true">Pública</option></select></div><div class="wide"><label for="gd21CollectionDescription">Descripción (opcional)</label><input id="gd21CollectionDescription" maxlength="300" placeholder="Describe qué guardarás aquí"></div><div class="wide"><button class="btn" type="submit">Crear colección</button></div></form><div class="sectionhead"><h3>Mis colecciones</h3></div><div id="gd21Collections" class="gd21-grid"></div><div class="sectionhead"><h3>Publicaciones guardadas</h3></div><div id="gd21SavedPosts" class="gd21-list"></div><div class="sectionhead"><h3>Inventario</h3></div><div id="gd21Inventory" class="gd21-grid"></div>';
 const shop=$("shop");
 if(shop)shop.innerHTML=pageHead("Tienda de GD Orbs","Cosméticos virtuales que se consiguen con actividad dentro de Gollab-D.")+
 '<div class="wallet"><span class="muted">Tu saldo</span><br><strong id="gd21ShopBalance">— GD Orbs</strong></div><div class="sectionhead"><h3>Mi inventario</h3></div><div id="gd21ShopInventory" class="gd21-grid"></div><div class="sectionhead"><h3>Personaliza tu Gollab-D</h3></div><p class="gd21-muted">Equipa temas, fondos, tipografías, estilos de nombre, marcos, efectos, insignias y diseños desde tu inventario.</p><div class="gd21-shop-tools"><input id="gd21ShopSearch" type="search" placeholder="Buscar cosméticos..."><select id="gd21ShopCategory"><option value="">Todas las categorías</option><option value="site_theme">Temas del sitio</option><option value="profile_background">Fondos de perfil</option><option value="font">Tipografías</option><option value="name_style">Estilos de nombre</option><option value="profile_frame">Marcos de perfil</option><option value="avatar_effect">Efectos de avatar</option><option value="badge">Insignias</option><option value="decoration">Decoraciones</option><option value="layout">Diseños de perfil</option><option value="ui_accent">Colores de interfaz</option></select></div><div class="sectionhead"><h3>Catálogo · 1,000 artículos</h3></div><div id="gd21ShopCount" class="gd21-muted"></div><div id="gd21ShopItems" class="gd21-grid">'+empty("Cargando catálogo...")+'</div><div class="gd21-actions"><button class="btn secondary" id="gd21ShopPrev">Anterior</button><button class="btn secondary" id="gd21ShopNext">Siguiente</button></div>';
 const rewards=$("rewards");
 if(rewards)rewards.innerHTML=pageHead("Tu progreso","Cada colaboración, publicación y aporte a la comunidad suma experiencia. Las recompensas se ganan participando.")+
 '<div class="gd22-reward-hero"><div><span class="gd22-eyebrow">TU CAMINO EN GOLLAB-D</span><h2>Sube de nivel creando.</h2><p>Comparte, colabora, ayuda a otros creadores y desbloquea recompensas.</p></div><div class="gd22-orb-mark">✦<small>GD ORBS</small></div></div><div class="gd21-metric gd22-reward-metrics"><div class="card"><span class="gd21-muted">Nivel actual</span><strong id="gd21Level">—</strong><small>Tu rango de creador</small></div><div class="card"><span class="gd21-muted">Experiencia total</span><strong id="gd21Xp">—</strong><small>XP acumulada</small></div><div class="card"><span class="gd21-muted">Saldo disponible</span><strong id="gd21RewardBalance">—</strong><small>GD Orbs para tu inventario</small></div></div><div class="gd22-howto"><strong>¿Cómo conseguir GD Orbs?</strong><span>Completa misiones y pulsa «Reclamar recompensa» cuando la barra llegue al 100%. También desbloqueas logros al realizar hitos reales.</span></div><div class="sectionhead"><div><span class="gd22-eyebrow">RETOS ACTIVOS</span><h3>Misiones</h3></div><span class="gd21-pill">Hasta 1,000 retos</span></div><div class="gd22-mission-tools"><input id="gd21MissionSearch" type="search" placeholder="Buscar misión..."><select id="gd21MissionCategory"><option value="">Todas las categorías</option><option>Creación</option><option>Comunidad</option><option>Colaboración</option><option>Mensajes</option><option>Seguidores</option></select><select id="gd21MissionDifficulty"><option value="">Todas las dificultades</option>'+Array.from({length:10},(_,i)=>'<option value="'+(i+1)+'">'+["Inicial","Fácil","Normal","Intermedia","Avanzada","Difícil","Experta","Élite","Maestra","Extrema"][i]+'</option>').join("")+'</select></div><div id="gd21MissionCount" class="gd21-muted gd22-count">Cargando misiones...</div><div id="gd21Missions" class="gd21-grid"></div><div class="gd21-actions gd22-pager"><button class="btn secondary" id="gd21MissionPrev" type="button">← Anterior</button><button class="btn secondary" id="gd21MissionNext" type="button">Siguiente →</button></div><div class="sectionhead"><div><span class="gd22-eyebrow">HITOS DE COMUNIDAD</span><h3>Logros</h3></div></div><div id="gd21Achievements" class="gd21-grid"></div>';
 const library=$("library");
 if(library)library.innerHTML=pageHead("Biblioteca","Tus archivos privados, organizados por carpetas.")+
 '<form class="card gd21-form" id="gd21LibraryForm"><div><label for="gd21LibraryFolder">Carpeta</label><input id="gd21LibraryFolder" maxlength="80" placeholder="Ej. Future Funk 3 / Capturas"></div><div><label for="gd21LibraryFiles">Archivos (máx. 10, 50 MB c/u)</label><input id="gd21LibraryFiles" type="file" multiple accept="image/*,video/mp4,video/webm,audio/*,application/pdf,application/zip,text/plain"></div><div class="wide"><button class="btn" type="submit">Subir a mi biblioteca</button><span class="gd21-status" id="gd21LibraryStatus"></span></div></form><div class="gd21-inline"><input id="gd21LibrarySearch" type="search" placeholder="Buscar archivos o carpetas..." aria-label="Buscar en la biblioteca"></div><div id="gd21LibraryList" class="gd21-file-list">'+empty("Inicia sesión para consultar tu biblioteca.")+'</div>';
 const sidebar=document.querySelector(".sidebar");
 if(sidebar&&!sidebar.querySelector('[data-page="library"]')){
  const nav=document.createElement("button");nav.className="navbtn";nav.dataset.page="library";nav.innerHTML="<span>▤</span> Biblioteca";
  const marker=sidebar.querySelector('[data-page="collection"]');if(marker)marker.parentNode.insertBefore(nav,marker);
 }

}
function mountAdmin(){
 const isAdmin=typeof currentUser!=="undefined"&&currentUser?.app_metadata?.role==="admin";
 if(!isAdmin)return;
 const sidebar=document.querySelector(".sidebar"),main=document.querySelector("main.main");
 if(sidebar&&!sidebar.querySelector('[data-page="admin"]')){
  const nav=document.createElement("button");nav.className="navbtn";nav.dataset.page="admin";nav.innerHTML="<span>⚑</span> Moderación";
  const anchor=sidebar.querySelector('[data-page="groups"]');if(anchor)anchor.after(nav);else sidebar.appendChild(nav);
 }
 if(main&&!$("admin")){
  const section=document.createElement("section");section.className="page";section.id="admin";
  section.innerHTML=pageHead("Moderación","Revisa reportes enviados por la comunidad.")+'<div id="gd21AdminReports" class="gd21-list">'+empty("Cargando reportes...")+'</div>';
  main.insertBefore(section,$("profile")||null);
 }
}
async function loadAdminReports(){
 const box=$("gd21AdminReports");if(!box)return;
 if(typeof currentUser==="undefined"||currentUser?.app_metadata?.role!=="admin"){box.innerHTML=empty("No tienes permisos de moderación.");return;}
 const {data,error}=await db.from("user_reports").select("id,reporter_id,reported_id,reason,details,status,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){box.innerHTML=empty("No se pudieron cargar las denuncias: "+rpcError(error));return;}
 const ids=[...new Set((data||[]).flatMap(r=>[r.reporter_id,r.reported_id]))];
 const profiles=ids.length?await db.from("profiles").select("id,username").in("id",ids):{data:[]};
 const names={};(profiles.data||[]).forEach(p=>names[p.id]=p.username||"Usuario");
 box.innerHTML=data?.length?data.map(r=>'<article class="card gd21-card"><div class="gd21-inline"><span class="gd21-pill">'+esc(r.status)+'</span><span class="gd21-status">'+esc(date(r.created_at))+'</span></div><h3>'+esc(r.reason)+'</h3><p>'+esc(r.details||"Sin detalles adicionales.")+'</p><small class="gd21-muted">Reportó: '+esc(names[r.reporter_id]||"Usuario")+' · Reportado: '+esc(names[r.reported_id]||"Usuario")+'</small><div class="gd21-actions">'+(r.status==="pending"?'<button class="btn secondary" data-gd21-report-status="reviewing" data-id="'+esc(r.id)+'">En revisión</button>':'')+(r.status!=="resolved"?'<button class="btn" data-gd21-report-status="resolved" data-id="'+esc(r.id)+'">Resolver</button>':'')+(r.status!=="dismissed"?'<button class="btn danger" data-gd21-report-status="dismissed" data-id="'+esc(r.id)+'">Descartar</button>':'')+'</div></article>').join(""):empty("No hay denuncias pendientes.");
}

async function loadEligibleContacts(){
 if(!signedIn())return [];
 const id=uid(),eligible=new Set();
 const [sent,received,friends]=await Promise.all([
  db.from("direct_messages").select("receiver_id").eq("sender_id",id).limit(2000),
  db.from("direct_messages").select("sender_id").eq("receiver_id",id).limit(2000),
  db.from("gd_friendships").select("user_low_id,user_high_id").or("user_low_id.eq."+id+",user_high_id.eq."+id)
 ]);
 if(sent.error||received.error||friends.error){toast("No se pudieron consultar tus contactos elegibles.",true);return [];}
 const sentIds=new Set((sent.data||[]).map(x=>x.receiver_id).filter(Boolean));
 const receivedIds=new Set((received.data||[]).map(x=>x.sender_id).filter(Boolean));
 for(const person of sentIds)if(receivedIds.has(person))eligible.add(person);
 (friends.data||[]).forEach(f=>eligible.add(f.user_low_id===id?f.user_high_id:f.user_low_id));
 eligible.delete(id);
 if(!eligible.size)return [];
 const {data,error}=await db.from("profiles").select("id,username,gd_username,avatar_url").in("id",[...eligible]).order("username").limit(500);
 if(error){toast("No se pudieron cargar los perfiles de tus contactos.",true);return [];}
 return data||[];
}
async function renderGroupContactPicker(selected=[]){
 const box=$("gd21GroupContacts");if(!box)return;
 box.innerHTML=empty("Cargando amistades y conversaciones mutuas...");
 const people=await loadEligibleContacts();
 box.innerHTML=people.length?people.map(p=>'<label class="gd21-contact-option"><input type="checkbox" name="gd21GroupPerson" value="'+esc(p.id)+'" '+(selected.includes(p.id)?"checked":"")+'><span><strong>'+esc(p.username||p.gd_username||"Creador")+'</strong><small>'+((p.gd_username&&p.username)?esc(p.gd_username):"Contacto elegible")+'</small></span></label>').join(""):empty("Aún no tienes contactos elegibles. Primero acepta una amistad o intercambia mensajes con alguien.");
}
async function loadFriends(){
 if(!signedIn())return;
 const incoming=$("gd21IncomingFriends"),outgoing=$("gd21OutgoingFriends"),list=$("gd21FriendList");
 const [requests,friendships]=await Promise.all([
  db.from("gd_friend_requests").select("id,sender_id,receiver_id,status,created_at").or("sender_id.eq."+uid()+",receiver_id.eq."+uid()).eq("status","pending").order("created_at",{ascending:false}),
  db.from("gd_friendships").select("user_low_id,user_high_id,created_at").or("user_low_id.eq."+uid()+",user_high_id.eq."+uid()).order("created_at",{ascending:false})
 ]);
 if(requests.error||friendships.error){incoming.innerHTML=empty("No se pudieron cargar las amistades. Aplica la migración social de Gollab-D.");return;}
 const ids=new Set();(requests.data||[]).forEach(r=>ids.add(r.sender_id===uid()?r.receiver_id:r.sender_id));(friendships.data||[]).forEach(f=>ids.add(f.user_low_id===uid()?f.user_high_id:f.user_low_id));
 const profiles=ids.size?await db.from("profiles").select("id,username,gd_username").in("id",[...ids]):{data:[]};
 const names={};(profiles.data||[]).forEach(p=>names[p.id]=p.username||p.gd_username||"Creador");
 incoming.innerHTML=(requests.data||[]).filter(r=>r.receiver_id===uid()).map(r=>'<article class="gd21-row"><div class="gd21-row-main"><strong>'+esc(names[r.sender_id]||"Creador")+'</strong><small>Quiere agregarte a sus amistades</small></div><div class="gd21-actions"><button class="btn" data-gd21-friend-accept="'+esc(r.id)+'">Aceptar</button><button class="btn secondary" data-gd21-friend-reject="'+esc(r.id)+'">Rechazar</button></div></article>').join("")||empty("No tienes solicitudes recibidas.");
 outgoing.innerHTML=(requests.data||[]).filter(r=>r.sender_id===uid()).map(r=>'<article class="gd21-row"><strong>'+esc(names[r.receiver_id]||"Creador")+'</strong><small>Solicitud pendiente</small></article>').join("")||empty("No tienes solicitudes enviadas.");
 list.innerHTML=(friendships.data||[]).map(f=>{const id=f.user_low_id===uid()?f.user_high_id:f.user_low_id;return '<article class="card gd21-card"><h3>'+esc(names[id]||"Creador")+'</h3><span class="gd21-pill">Amistad</span><button class="btn secondary" data-gd21-friend-message="'+esc(id)+'">Enviar mensaje</button></article>';}).join("")||empty("Todavía no tienes amistades.");
}
async function searchFriend(){
 if(!signedIn())return;
 const q=$("gd21FriendSearch").value.trim();if(q.length<2){toast("Escribe al menos 2 caracteres.",true);return;}
 const box=$("gd21FriendSearchResults");box.innerHTML=empty("Buscando...");
 const {data,error}=await db.from("profiles").select("id,username,gd_username").ilike("username","%"+q.replace(/[%_,]/g," ")+"%").neq("id",uid()).limit(12);
 if(error){box.innerHTML=empty(rpcError(error));return;}
 if(!data?.length){box.innerHTML=empty("No encontramos creadores con ese nombre.");return;}
 const ids=data.map(p=>p.id);
 const [sent,received,friendships]=await Promise.all([
  db.from("gd_friend_requests").select("id,receiver_id").eq("sender_id",uid()).eq("status","pending").in("receiver_id",ids),
  db.from("gd_friend_requests").select("id,sender_id").eq("receiver_id",uid()).eq("status","pending").in("sender_id",ids),
  db.from("gd_friendships").select("user_low_id,user_high_id").or("user_low_id.eq."+uid()+",user_high_id.eq."+uid())
 ]);
 const pending=new Set((sent.data||[]).map(x=>x.receiver_id));(received.data||[]).forEach(x=>pending.add(x.sender_id));
 const friends=new Set((friendships.data||[]).map(x=>x.user_low_id===uid()?x.user_high_id:x.user_low_id));
 box.innerHTML=data.map(p=>'<article class="gd21-row"><div class="gd21-row-main"><strong>'+esc(p.username||p.gd_username||"Creador")+'</strong></div>'+(friends.has(p.id)?'<span class="gd21-pill">Ya son amistades</span>':pending.has(p.id)?'<span class="gd21-pill">Solicitud pendiente</span>':'<button class="btn" data-gd21-friend-send="'+esc(p.id)+'">Enviar solicitud</button>')+'</article>').join("");
}

async function loadGroups(){
 const box=$("gd21GroupList");if(!box)return;
 if(!dbReady()){box.innerHTML=empty("Conecta con Gollab-D para cargar grupos.");return;}
 box.innerHTML=empty("Cargando grupos...");
 const {data,error}=await db.from("gd_groups").select("id,owner_id,name,description,visibility,created_at").order("created_at",{ascending:false}).limit(60);
 if(error){box.innerHTML=empty("No se pudieron cargar los grupos: "+rpcError(error));return;}
 groupCache=data||[];
 const ids=groupCache.map(g=>g.id);
 const members=ids.length?await db.from("gd_group_members").select("group_id,user_id,role").in("group_id",ids):{data:[],error:null};
 if(members.error){box.innerHTML=empty("No se pudieron consultar los miembros.");return;}
 const counts={};(members.data||[]).forEach(m=>counts[m.group_id]=(counts[m.group_id]||0)+1);
 box.innerHTML=groupCache.length?groupCache.map(g=>'<article class="card gd21-card"><div class="gd21-inline"><span class="gd21-pill">'+(g.visibility==="public"?"Público":"Privado")+'</span><span class="gd21-status">'+(counts[g.id]||0)+' miembros</span></div><h3>'+esc(g.name)+'</h3><p class="gd21-muted">'+esc(g.description||"Sin descripción.")+'</p><small class="gd21-status">Creado '+esc(date(g.created_at))+'</small><div class="gd21-actions"><button class="btn secondary" type="button" data-gd21-group-open="'+esc(g.id)+'">Abrir grupo</button>'+(uid()&&uid()!==g.owner_id?'<button class="btn" type="button" data-gd21-group-join="'+esc(g.id)+'">Unirme</button>':'')+'</div></article>').join(""):empty("Todavía no hay grupos públicos. ¡Crea el primero!");
}
async function openGroup(id){
 const g=groupCache.find(x=>x.id===id);if(!g)return;
 activeGroup=id;
 const detail=$("gd21GroupDetail");detail.innerHTML='<article class="card gd21-card"><div class="gd21-page-head"><div><h3>'+esc(g.name)+'</h3><p class="gd21-muted">'+esc(g.description||"")+'</p></div><button class="btn secondary" id="gd21CloseGroup">Cerrar</button></div><div id="gd21GroupMessages" class="gd21-thread">'+empty("Cargando conversación...")+'</div><form id="gd21GroupMessageForm" class="gd21-inline"><input id="gd21GroupMessage" maxlength="2000" dir="auto" placeholder="Escribe al equipo..." required><button class="btn" type="submit">Enviar</button></form></article>';
 const {data:members,error:memberError}=await db.from("gd_group_members").select("user_id,role").eq("group_id",id);
 if(memberError){$("gd21GroupMessages").innerHTML=empty("No se pudieron consultar los miembros.");return;}
 const mine=(members||[]).some(m=>m.user_id===uid());
 if(!mine){$("gd21GroupMessages").innerHTML=empty("Únete al grupo público para participar en su conversación.");$("gd21GroupMessageForm").hidden=true;return;}
 const myRole=(members||[]).find(m=>m.user_id===uid())?.role;
 if(myRole==="owner"||myRole==="admin"){
  const memberIds=(members||[]).map(m=>m.user_id);
  const memberProfiles=memberIds.length?await db.from("profiles").select("id,username").in("id",memberIds):{data:[]};
  const memberNames={};(memberProfiles.data||[]).forEach(p=>memberNames[p.id]=p.username||"Creador");
  const memberHost=document.createElement("div");memberHost.id="gd21GroupMembers";memberHost.className="gd21-list";
  memberHost.innerHTML='<h4>Miembros y roles</h4>'+(members||[]).map(m=>'<div class="gd21-row"><div class="gd21-row-main"><strong>'+esc(memberNames[m.user_id]||"Creador")+'</strong><small>'+esc(m.role)+'</small></div>'+(m.role==="owner"?'':'<select data-gd21-member-role="'+esc(m.user_id)+'"><option value="member" '+(m.role==="member"?"selected":"")+'>Miembro</option><option value="admin" '+(m.role==="admin"?"selected":"")+'>Administrador</option></select>')+'</div>').join("");
  detail.querySelector(".gd21-page-head")?.after(memberHost);
  memberHost.addEventListener("change",async e=>{
   const select=e.target.closest("[data-gd21-member-role]");if(!select)return;
   const {error}=await db.from("gd_group_members").update({role:select.value}).eq("group_id",id).eq("user_id",select.dataset.gd21MemberRole);
   if(error){toast(rpcError(error),true);return;}toast("Rol del miembro actualizado.");await openGroup(id);
  });

  const invite=document.createElement("form");invite.className="gd21-inline";invite.id="gd21InviteForm";
  invite.innerHTML='<div id="gd21InviteEligible" class="gd21-contact-picker"></div><button class="btn secondary" type="submit">Añadir contactos seleccionados</button>';
  detail.querySelector(".gd21-page-head")?.after(invite);
  const invitePeople=await loadEligibleContacts();$("gd21InviteEligible").innerHTML=invitePeople.filter(p=>!(members||[]).some(m=>m.user_id===p.id)).map(p=>'<label class="gd21-contact-option"><input type="checkbox" name="gd21InvitePerson" value="'+esc(p.id)+'"><span>'+esc(p.username||p.gd_username||"Creador")+'</span></label>').join("")||empty("No hay contactos elegibles nuevos.");
  invite.addEventListener("submit",async e=>{
   e.preventDefault();const selected=[...invite.querySelectorAll('input[name="gd21InvitePerson"]:checked')].map(x=>x.value);if(!selected.length){toast("Selecciona al menos una amistad o contacto elegible.",true);return;}
   const {error}=await db.from("gd_group_members").insert(selected.map(user_id=>({group_id:id,user_id,role:"member",invited_by:uid()})));
   if(error&&error.code!=="23505"){toast(rpcError(error),true);return;}
   toast("Contactos añadidos al grupo.");await openGroup(id);
  });
 }
 await loadGroupMessages(id);
 if(groupChannel){try{await db.removeChannel(groupChannel);}catch(_){}groupChannel=null;}
 if(typeof db.channel==="function"){
  groupChannel=db.channel("gd21-group-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"gd_group_messages",filter:"group_id=eq."+id},()=>loadGroupMessages(id)).subscribe();
 }
}
async function loadGroupMessages(id){
 const box=$("gd21GroupMessages");if(!box)return;
 const {data,error}=await db.from("gd_group_messages").select("id,author_id,content,shared_post_id,created_at").eq("group_id",id).order("created_at",{ascending:true}).limit(150);
 if(error){box.innerHTML=empty("No se pudieron cargar los mensajes: "+rpcError(error));return;}
 const ids=[...new Set((data||[]).map(m=>m.author_id))],postIds=[...new Set((data||[]).map(m=>m.shared_post_id).filter(Boolean))];
 const [people,shared]=await Promise.all([
  ids.length?db.from("profiles").select("id,username").in("id",ids):Promise.resolve({data:[]}),
  postIds.length?db.from("posts").select("id,content,category,created_at").in("id",postIds):Promise.resolve({data:[]})
 ]);
 const names={};(people.data||[]).forEach(p=>names[p.id]=p.username||"Creador");
 const posts={};(shared.data||[]).forEach(p=>posts[p.id]=p);
 box.innerHTML=data?.length?data.map(m=>{
  const p=posts[m.shared_post_id];
  const card=p?'<a class="gd22-shared-post" href="#" data-gd22-open-shared="'+esc(p.id)+'"><span>PUBLICACIÓN COMPARTIDA</span><strong>'+esc((p.content||"Publicación con archivos").slice(0,150))+'</strong><small>'+esc(p.category||"Comunidad")+' · Abrir publicación ↗</small></a>':'';
  return '<div class="gd21-message"><strong>'+esc(names[m.author_id]||"Creador")+'</strong><div dir="auto" style="unicode-bidi:plaintext;white-space:pre-wrap">'+esc(m.content)+'</div>'+card+'<small>'+esc(date(m.created_at))+'</small></div>';
 }).join(""):empty("Todavía no hay mensajes en este grupo.");
 box.scrollTop=box.scrollHeight;
}
async function loadCollections(){
 const list=$("gd21Collections"),saved=$("gd21SavedPosts");if(!list||!saved)return;
 if(!signedIn()){list.innerHTML=empty("Inicia sesión para ver tus colecciones.");saved.innerHTML="";return;}
 const [collections,bookmarks]=await Promise.all([
  db.from("gd_collections").select("id,name,description,is_public,created_at").eq("owner_id",uid()).order("created_at",{ascending:false}),
  db.from("gd_saved_posts").select("post_id,created_at").eq("user_id",uid()).order("created_at",{ascending:false}).limit(100)
 ]);
 if(collections.error){list.innerHTML=empty("No se pudieron cargar las colecciones.");return;}
 list.innerHTML=collections.data?.length?collections.data.map(c=>'<article class="card gd21-card"><span class="gd21-pill">'+(c.is_public?"Pública":"Privada")+'</span><h3>'+esc(c.name)+'</h3><p class="gd21-muted">'+esc(c.description||"")+'</p><div class="gd21-actions"><button class="btn secondary" data-gd21-collection-open="'+esc(c.id)+'">Ver contenido</button><button class="btn danger" data-gd21-collection-delete="'+esc(c.id)+'">Eliminar</button></div></article>').join(""):empty("Crea tu primera colección.");
 const ids=(bookmarks.data||[]).map(x=>x.post_id);
 if(bookmarks.error){saved.innerHTML=empty("No se pudieron cargar los guardados.");return;}
 if(!ids.length){saved.innerHTML=empty("Todavía no has guardado publicaciones.");await loadInventory();return;}
 const posts=await db.from("posts").select("id,author_id,content,category,created_at").in("id",ids).order("created_at",{ascending:false});
 if(posts.error){saved.innerHTML=empty("No se pudieron cargar las publicaciones guardadas.");return;}
 const authors=[...new Set((posts.data||[]).map(p=>p.author_id))];
 const people=authors.length?await db.from("profiles").select("id,username").in("id",authors):{data:[]};
 const names={};(people.data||[]).forEach(p=>names[p.id]=p.username);
 saved.innerHTML=posts.data?.length?posts.data.map(p=>'<article class="gd21-row"><div class="gd21-row-main"><strong>'+esc(names[p.author_id]||"Creador")+'</strong><span>'+esc(p.content||"Publicación con archivos")+'</span><small>'+esc(p.category||"Comunidad")+' · '+esc(date(p.created_at))+'</small></div><div class="gd21-actions"><select data-gd21-collection-target aria-label="Elegir colección">'+(collections.data||[]).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("")+'</select><button class="btn secondary" data-gd21-add-post="'+esc(p.id)+'" '+(!(collections.data||[]).length?"disabled":"")+'>Añadir</button><button class="btn secondary" data-gd21-unsave="'+esc(p.id)+'">Quitar</button></div></article>').join(""):empty("No hay publicaciones guardadas.");
 await loadInventory();
}
async function openCollection(id){
 const {data:items,error}=await db.from("gd_collection_items").select("id,post_id,project_id,created_at").eq("collection_id",id).order("created_at",{ascending:false});
 if(error){toast("No se pudo abrir la colección.",true);return;}
 const body=$("gd21Collections");const card=body?.querySelector('[data-gd21-collection-open="'+CSS.escape(id)+'"]')?.closest("article");
 if(!card)return;
 let host=card.querySelector(".gd21-collection-content");
 if(!host){host=document.createElement("div");host.className="gd21-collection-content";card.appendChild(host);}
 if(!items?.length){host.innerHTML=empty("Esta colección está vacía.");return;}
 const postIds=items.filter(x=>x.post_id).map(x=>x.post_id),projectIds=items.filter(x=>x.project_id).map(x=>x.project_id);
 const [posts,projects]=await Promise.all([
  postIds.length?db.from("posts").select("id,content,category").in("id",postIds):{data:[]},
  projectIds.length?db.from("projects").select("id,title,description,status").in("id",projectIds):{data:[]}
 ]);
 host.innerHTML=[...(posts.data||[]).map(p=>'<p>Publicación: '+esc((p.content||"Publicación con archivos").slice(0,150))+'</p>'),...(projects.data||[]).map(p=>'<p>Proyecto: '+esc(p.title)+'</p>')].join("")||empty("No hay elementos disponibles.");
}
function applyEquippedCosmetics(items){
 const by=category=>items.find(x=>x.category===category);
 const css=(name,value)=>{if(typeof value==="string"&&value.length<180&&!/[;{}<>]/.test(value))document.documentElement.style.setProperty(name,value);};
 const theme=by("site_theme")||by("theme"),accent=by("ui_accent"),font=by("font"),background=by("profile_background"),name=by("name_style"),frame=by("profile_frame")||by("frame"),effect=by("avatar_effect")||by("effect"),layout=by("layout"),badge=by("badge"),decoration=by("decoration");
 const appearance=item=>item?.appearance&&typeof item.appearance==="object"?item.appearance:{};
 const t=appearance(theme),a=appearance(accent),f=appearance(font),bg=appearance(background),n=appearance(name);
 css("--gd-bg",t.background);css("--gd-cyan",t.accent);css("--gd-text",t.text);css("--gd-cyan",a.accent);
 const fonts=["Arial","Verdana","Trebuchet MS","Georgia","Tahoma","Courier New","Impact","system-ui"];
 if(fonts.includes(f.font_family))document.body.style.fontFamily=f.font_family;
 const profile=document.querySelector("#profile");
 if(profile&&typeof bg.background==="string"&&/^(linear-gradient|radial-gradient|#[0-9a-fA-F]{3,8})/.test(bg.background))profile.style.background=bg.background;
 document.body.dataset.gd21Theme=theme?.id||"";document.body.dataset.gd21Frame=frame?.id||"";
 document.body.dataset.gd21Effect=effect?.id||"";document.body.dataset.gd21Layout=layout?.id||"";
 document.body.dataset.gd21NameStyle=name?.id||"";document.body.dataset.gd21Badge=badge?.id||"";document.body.dataset.gd21Decoration=decoration?.id||"";
 if(n.color)css("--gd21-name-color",n.color);
}
async function loadInventory(){
 const boxes=[$("gd21Inventory"),$("gd21ShopInventory")].filter(Boolean);if(!boxes.length||!signedIn())return;
 const {data,error}=await db.from("gd_user_inventory").select("id,item_id,equipped,acquired_at").eq("user_id",uid()).order("acquired_at",{ascending:false});
 if(error){boxes.forEach(box=>box.innerHTML=empty("No se pudo cargar el inventario: "+rpcError(error)));return;}
 const ids=(data||[]).map(x=>x.item_id);
 const catalog=ids.length?await db.from("gd_catalog_items").select("id,name,description,category,appearance").in("id",ids):{data:[],error:null};
 if(catalog.error){boxes.forEach(box=>box.innerHTML=empty("No se pudieron cargar los objetos."));return;}
 const items={};(catalog.data||[]).forEach(x=>items[x.id]=x);
 const equipped=(data||[]).filter(x=>x.equipped).map(x=>items[x.item_id]).filter(Boolean);
 applyEquippedCosmetics(equipped);
 const html=data?.length?data.map(x=>'<article class="card gd21-card"><span class="gd21-pill">'+esc(items[x.item_id]?.category||"Objeto")+'</span><h3>'+esc(items[x.item_id]?.name||x.item_id)+'</h3><p class="gd21-muted">'+esc(items[x.item_id]?.description||"")+'</p><div class="gd21-actions"><button class="btn secondary" data-gd21-equip="'+esc(x.item_id)+'" '+(x.equipped?"disabled":"")+'>'+(x.equipped?"Equipado":"Equipar")+'</button></div></article>').join(""):empty("Tu inventario está vacío. Puedes conseguir objetos en la tienda.");
 boxes.forEach(box=>box.innerHTML=html);
}
let shopCatalogCache=[],shopOwnedCache=new Set(),shopPage=0;
function renderShop(){
 const box=$("gd21ShopItems");if(!box)return;
 const q=($("gd21ShopSearch")?.value||"").toLowerCase().trim(),category=$("gd21ShopCategory")?.value||"";
 const filtered=shopCatalogCache.filter(i=>(!category||i.category===category)&&(!q||(i.name+" "+i.description).toLowerCase().includes(q)));
 const pages=Math.max(1,Math.ceil(filtered.length/30));shopPage=Math.min(shopPage,pages-1);
 const slice=filtered.slice(shopPage*30,(shopPage+1)*30);
 $("gd21ShopCount").textContent=filtered.length+" objetos · página "+(shopPage+1)+" de "+pages;
 $("gd21ShopPrev").disabled=shopPage===0;$("gd21ShopNext").disabled=shopPage>=pages-1;
 box.innerHTML=slice.map(i=>'<article class="card gd21-card"><span class="gd21-pill">'+esc(i.category.replaceAll("_"," "))+' · '+esc(i.rarity||"common")+'</span><h3>'+esc(i.name)+'</h3><p class="gd21-muted">'+esc(i.description)+'</p><div class="gd21-page-head"><strong>'+Number(i.price).toLocaleString("es-MX")+' GD Orbs</strong></div><div class="gd21-actions"><button class="btn secondary" type="button" data-gd21-preview="'+esc(i.id)+'">Vista previa</button><button class="btn '+(shopOwnedCache.has(i.id)?"secondary":"")+'" type="button" data-gd21-buy="'+esc(i.id)+'" '+(shopOwnedCache.has(i.id)?"disabled":"")+'>'+(shopOwnedCache.has(i.id)?"En tu inventario":"Obtener")+'</button></div></article>').join("")||empty("No hay objetos con esos filtros.");
}
function openShopPreview(itemId){
 const item=shopCatalogCache.find(x=>x.id===itemId);if(!item)return;
 const a=item.appearance&&typeof item.appearance==="object"?item.appearance:{};
 const safeColor=v=>typeof v==="string"&&(/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,% ]+\)|hsla?\([0-9.,% ]+\))$/.test(v))?v:null;
 const accent=safeColor(a.accent)||safeColor(a.color)||"#45e6d0";
 const background=typeof a.background==="string"&&(/^#[0-9a-fA-F]{3,8}$/.test(a.background)||/^(linear-gradient|radial-gradient)\([#a-zA-Z0-9.,%()\s-]+\)$/.test(a.background))?a.background:"#111827";
 const font=["Arial","Verdana","Trebuchet MS","Georgia","Tahoma","Courier New","Impact","system-ui"].includes(a.font_family)?a.font_family:"system-ui";
 const category=item.category;
 const border=(category==="profile_frame"||category==="frame")?"3px solid "+accent:"1px solid rgba(255,255,255,.16)";
 const shadow=(category==="avatar_effect"||category==="effect")?"0 0 24px "+accent+"88":"0 8px 28px rgba(0,0,0,.25)";
 const nameColor=category==="name_style"?accent:"#f5f7ff";
 const sampleBackground=(category==="profile_background"||category==="site_theme")?background:"#182235";
 const preview='<div class="gd21-preview-stage" style="--gd21-preview-accent:'+accent+'"><div class="gd21-preview-site" style="background:'+sampleBackground+';font-family:'+font+';border:'+border+';box-shadow:'+shadow+'"><div class="gd21-preview-top"><span class="gd21-preview-logo">GOLLAB-D</span><span class="gd21-preview-dot"></span><span class="gd21-preview-dot"></span></div><div class="gd21-preview-profile"><div class="gd21-preview-avatar" style="border:3px solid '+accent+';box-shadow:'+shadow+'">GD</div><div><strong style="color:'+nameColor+';font-family:'+font+'">YourName</strong><small>Geometry Dash Creator</small></div><span class="gd21-preview-badge" style="background:'+accent+'">✦</span></div><div class="gd21-preview-post"><div class="gd21-preview-bars"><i></i><i></i><i></i></div><strong>Mi próximo proyecto</strong><p>Diseñando algo increíble para la comunidad.</p><div class="gd21-preview-action" style="background:'+accent+'">Ver proyecto</div></div></div></div>';
 const details='<p class="gd21-muted">Así podría verse este cosmético dentro de la interfaz de Gollab-D. La vista es una simulación previa; el efecto exacto depende de su categoría.</p>'+preview+'<div class="gd21-preview-meta"><span class="gd21-pill">'+esc(category.replaceAll("_"," "))+'</span><span class="gd21-pill">'+esc(item.rarity||"common")+'</span><strong>'+Number(item.price).toLocaleString("es-MX")+' GD Orbs</strong></div><div class="gd21-actions"><button class="btn" type="button" data-gd21-preview-buy="'+esc(item.id)+'">'+(shopOwnedCache.has(item.id)?"Ya está en tu inventario":"Obtener objeto")+'</button></div>';
 window.gdOpenDetail?.("Vista previa · "+item.name,details);
}
async function loadShop(){
 if(!signedIn())return;
 const balance=$("gd21ShopBalance"),items=$("gd21ShopItems");
 const [wallet,catalog,inventory]=await Promise.all([
  db.from("gd_wallets").select("balance").eq("user_id",uid()).maybeSingle(),
  db.from("gd_catalog_items").select("id,name,description,category,price,appearance,rarity").eq("is_active",true).order("sort_order").limit(1100),
  db.from("gd_user_inventory").select("item_id").eq("user_id",uid())
 ]);
 if(wallet.error||catalog.error||inventory.error){items.innerHTML=empty("No se pudo cargar la tienda: "+rpcError(wallet.error||catalog.error||inventory.error));return;}
 const amount=wallet.data?.balance??0;if(balance)balance.textContent=amount.toLocaleString("es-MX")+" GD Orbs";
 shopCatalogCache=catalog.data||[];shopOwnedCache=new Set((inventory.data||[]).map(x=>x.item_id));shopPage=0;renderShop();
}
let missionCache=[],missionProgressMap=new Map(),missionRewardMap=new Map(),missionPage=0;
function missionRewardMarkup(m){
 const item=missionRewardMap.get(m.reward_item_id);
 if(!item){
  return '<div class="gd24-mission-reward gd24-mission-reward-currency"><span class="gd24-reward-symbol">✧</span><div><small>RECOMPENSA</small><strong>+'+Number(m.xp_reward).toLocaleString("es-MX")+' XP · +'+Number(m.orb_reward).toLocaleString("es-MX")+' GD Orbs</strong></div></div>';
 }
 const appearance=item.appearance&&typeof item.appearance==="object"?item.appearance:{};
 const raw=appearance.accent||appearance.color;
 const accent=typeof raw==="string"&&/^#[0-9a-fA-F]{3,8}$/.test(raw)?raw:"#7de9d8";
 const labels={name_style:"Estilo de nombre",badge:"Insignia",profile_background:"Fondo de perfil",ui_accent:"Color de interfaz",profile_frame:"Marco de perfil"};
 const rarity={common:"Común",rare:"Raro",epic:"Épico",legendary:"Legendario"}[item.rarity]||"Especial";
 const symbol=item.category==="badge"?"✦":item.category==="profile_frame"?"▣":item.category==="profile_background"?"▤":item.category==="ui_accent"?"◉":"Aa";
 return '<div class="gd24-mission-reward gd24-mission-reward-item" style="--gd24-reward-accent:'+accent+'"><span class="gd24-reward-symbol">'+symbol+'</span><div class="gd24-reward-copy"><small>PREMIO ESPECIAL · '+esc(rarity.toUpperCase())+'</small><strong>'+esc(item.name)+'</strong><span>'+esc(labels[item.category]||item.category.replaceAll("_"," "))+' · además +'+Number(m.xp_reward).toLocaleString("es-MX")+' XP y +'+Number(m.orb_reward).toLocaleString("es-MX")+' Orbs</span></div></div>';
}
function renderMissions(){
 const box=$("gd21Missions");if(!box)return;
 const q=($("gd21MissionSearch")?.value||"").toLowerCase().trim(),cat=$("gd21MissionCategory")?.value||"",difficulty=$("gd21MissionDifficulty")?.value||"";
 const filtered=missionCache.filter(m=>(!cat||m.category===cat)&&(!difficulty||String(m.difficulty)===difficulty)&&(!q||(m.name+" "+m.description).toLowerCase().includes(q)));
 const pages=Math.max(1,Math.ceil(filtered.length/24));missionPage=Math.min(missionPage,pages-1);
 const count=$("gd21MissionCount"),prev=$("gd21MissionPrev"),next=$("gd21MissionNext");
 if(count)count.textContent=filtered.length+" misiones · página "+(missionPage+1)+" de "+pages;
 if(prev)prev.disabled=missionPage===0;if(next)next.disabled=missionPage>=pages-1;
 box.innerHTML=filtered.slice(missionPage*24,(missionPage+1)*24).map(m=>{
  const p=missionProgressMap.get(m.id+"|"+period(m.frequency)),value=p?.progress||0,done=value>=m.target_count,claimed=!!p?.claimed_at;
  const pct=Math.min(100,Math.round(value/Math.max(1,m.target_count)*100));
  const frequency=m.frequency==="daily"?"Diaria":"Semanal";
  return '<article class="card gd21-card gd22-mission-card gd24-mission-card"><div class="gd22-mission-top"><span class="gd21-pill">'+esc(m.category||"Comunidad")+'</span><span class="gd22-difficulty">'+esc(m.difficulty_label||"Inicial")+' · '+frequency+'</span></div><div class="gd22-mission-icon">'+({post:"✦",comment:"▤",project:"◈",message:"↗",follow:"♧"}[m.event_type]||"◇")+'</div><h3>'+esc(m.name)+'</h3><p class="gd21-muted">'+esc(m.description)+'</p>'+missionRewardMarkup(m)+'<div class="gd21-progress"><span style="width:'+pct+'%"></span></div><div class="gd22-mission-foot"><small>'+value.toLocaleString("es-MX")+'/'+Number(m.target_count).toLocaleString("es-MX")+' completado</small><strong>'+pct+'%</strong></div><button class="btn '+(done&&!claimed?"":"secondary")+'" data-gd21-claim="'+esc(m.id)+'" '+(!done||claimed?"disabled":"")+'>'+(claimed?"✓ Recompensa reclamada":done?"Reclamar recompensa":"En progreso · "+pct+"%")+'</button></article>';
 }).join("")||empty("No hay misiones con esos filtros. Prueba otra categoría.");
}
async function loadRewards(){
 if(!signedIn()){
  const m=$("gd21Missions"),a=$("gd21Achievements");
  if(m)m.innerHTML=empty("Inicia sesión para consultar tus misiones y registrar tu progreso.");
  if(a)a.innerHTML=empty("Tus logros se mostrarán aquí cuando inicies sesión.");
  return;
 }
 const [wallet,missions,progress,achievements,unlocked]=await Promise.all([
  db.from("gd_wallets").select("balance,experience,level").eq("user_id",uid()).maybeSingle(),
  db.from("gd_missions").select("id,name,description,event_type,target_count,frequency,xp_reward,orb_reward,category,difficulty,difficulty_label,sort_order,reward_item_id").eq("is_active",true).order("sort_order").limit(1100),
  db.from("gd_user_mission_progress").select("mission_id,period_key,progress,claimed_at").eq("user_id",uid()).limit(2000),
  db.from("gd_achievements").select("id,name,description"),
  db.from("gd_user_achievements").select("achievement_id").eq("user_id",uid())
 ]);
 if(missions.error){$("gd21Missions").innerHTML=empty("No se pudieron cargar las misiones: "+rpcError(missions.error));$("gd21Achievements").innerHTML=empty("No se pudieron consultar los logros.");return;}
 if(wallet.error||progress.error){$("gd21Missions").innerHTML=empty("No se pudo consultar tu progreso: "+rpcError(wallet.error||progress.error));$("gd21Achievements").innerHTML=empty("No se pudieron consultar tus logros.");return;}
 if(!wallet.data){await db.from("gd_wallets").upsert({user_id:uid()},{onConflict:"user_id"});}
 const rewardIds=[...new Set((missions.data||[]).map(m=>m.reward_item_id).filter(Boolean))];
 const rewardResult=rewardIds.length?await db.from("gd_catalog_items").select("id,name,description,category,appearance,rarity").in("id",rewardIds):{data:[],error:null};
 missionRewardMap=new Map((rewardResult.data||[]).map(item=>[item.id,item]));
 if(rewardResult.error)console.warn("No se pudieron cargar las vistas previas de los premios:",rewardResult.error);
 if(achievements.error||unlocked.error){$("gd21Achievements").innerHTML=empty("No se pudieron cargar los logros: "+rpcError(achievements.error||unlocked.error));}
 const w=wallet.data||{balance:0,experience:0,level:1};
 $("gd21Level").textContent=w.level;$("gd21Xp").textContent=w.experience;$("gd21RewardBalance").textContent=w.balance;
 missionCache=missions.data||[];missionProgressMap=new Map((progress.data||[]).map(p=>[p.mission_id+"|"+p.period_key,p]));missionPage=0;renderMissions();
 const unlockedSet=new Set((unlocked.data||[]).map(a=>a.achievement_id));
 $("gd21Achievements").innerHTML=(achievements.data||[]).map(a=>'<article class="card gd21-card"><span class="gd21-pill">'+(unlockedSet.has(a.id)?"Desbloqueado":"Por desbloquear")+'</span><h3>'+esc(a.name)+'</h3><p class="gd21-muted">'+esc(a.description)+'</p></article>').join("")||empty("No hay logros disponibles.");
}
async function loadLibrary(){
 const box=$("gd21LibraryList");if(!box)return;
 if(!signedIn()){box.innerHTML=empty("Inicia sesión para consultar tu biblioteca.");return;}
 const q=($("gd21LibrarySearch")?.value||"").trim();
 let query=db.from("gd_library_files").select("id,object_path,file_name,mime_type,size_bytes,folder_path,created_at").eq("owner_id",uid()).order("created_at",{ascending:false}).limit(200);
 if(q)query=query.or("file_name.ilike.%"+q.replace(/[%_,]/g," ")+"%,folder_path.ilike.%"+q.replace(/[%_,]/g," ")+"%");
 const {data,error}=await query;
 if(error){box.innerHTML=empty("No se pudo cargar la biblioteca: "+rpcError(error));return;}
 if(!data?.length){box.innerHTML=empty("No hay archivos todavía. Sube tus primeros recursos.");return;}
 box.innerHTML=data.map(f=>'<div class="gd21-file"><span><strong>'+esc(f.file_name)+'</strong><small class="gd21-status"> '+esc(f.folder_path||"Sin carpeta")+' · '+(f.size_bytes/1048576).toFixed(2)+' MB · '+esc(date(f.created_at))+'</small></span><div class="gd21-actions"><button class="btn secondary" data-gd21-download="'+esc(f.id)+'">Abrir</button><button class="btn danger" data-gd21-file-delete="'+esc(f.id)+'">Eliminar</button></div></div>').join("");
}
async function toggleFollow(userId,button){
 if(!signedIn()||userId===uid())return;
 button.disabled=true;
 try{
  const {data,error}=await db.from("gd_follows").select("follower_id").eq("follower_id",uid()).eq("followed_id",userId).maybeSingle();
  if(error)throw error;
  if(data){const result=await db.from("gd_follows").delete().eq("follower_id",uid()).eq("followed_id",userId);if(result.error)throw result.error;button.textContent="Seguir";}
  else{const result=await db.from("gd_follows").insert({follower_id:uid(),followed_id:userId});if(result.error)throw result.error;button.textContent="Siguiendo";}
 }catch(e){toast(rpcError(e),true);}finally{button.disabled=false;}
}
async function addSaveButton(postId){
 const host=$("gdPostLikeArea");if(!host||!postId||!uid())return;
 const {data,error}=await db.from("gd_saved_posts").select("post_id").eq("user_id",uid()).eq("post_id",postId).maybeSingle();
 if(error)return;
 const b=document.createElement("button");b.type="button";b.className="btn secondary";b.dataset.gd21SavePost=postId;b.textContent=data?"★ Guardada":"☆ Guardar";
 host.appendChild(b);
}
async function projectApply(projectId){
 if(!signedIn())return;
 window.gdOpenDetail?.("Solicitar unirme al proyecto",'<form id="gd21ProjectApplyForm" data-project-id="'+esc(projectId)+'"><p class="gd21-muted">Cuéntale al equipo por qué quieres participar.</p><label for="gd21ProjectApplyMessage">Mensaje para el equipo</label><textarea id="gd21ProjectApplyMessage" maxlength="1200" rows="5" placeholder="Me gustaría colaborar como decorador, verificador..."></textarea><div class="gd21-actions"><button class="btn" type="submit">Enviar solicitud</button><button class="btn secondary" type="button" onclick="gdCloseDetail()">Cancelar</button></div></form>');
}
async function showApplications(projectId){
 const box=$("gdDetailBody");if(!box)return;
 const {data,error}=await db.from("gd_project_applications").select("id,applicant_id,message,roles,status,created_at").eq("project_id",projectId).order("created_at",{ascending:false});
 if(error){toast("No se pudieron cargar las solicitudes.",true);return;}
 const ids=[...new Set((data||[]).map(a=>a.applicant_id))];
 const profiles=ids.length?await db.from("profiles").select("id,username,gd_username").in("id",ids):{data:[]};
 const names={};(profiles.data||[]).forEach(p=>names[p.id]=p.username||p.gd_username||"Creador");
 let host=box.querySelector("#gd21Applications");if(!host){host=document.createElement("div");host.id="gd21Applications";box.appendChild(host);}
 host.innerHTML='<h3>Solicitudes de colaboración</h3><div class="gd21-list gd21-applications-list">'+(data?.length?data.map(a=>'<article class="gd21-row"><div class="gd21-row-main"><strong>'+esc(names[a.applicant_id])+'</strong><span>'+esc(a.message||"Sin mensaje.")+'</span><small>'+esc(a.status)+' · '+esc(date(a.created_at))+'</small></div>'+(a.status==="pending"?'<div class="gd21-actions"><button class="btn" data-gd21-app-status="accepted" data-id="'+esc(a.id)+'">Aceptar</button><button class="btn secondary" data-gd21-app-status="rejected" data-id="'+esc(a.id)+'">Rechazar</button></div>':'')+'</article>').join(""):empty("No hay solicitudes actualmente."))+'</div>';
}
async function startRealtime(){
 if(!dbReady()||!uid()||typeof db.channel!=="function")return;
 if(notificationChannel){try{await db.removeChannel(notificationChannel);}catch(_){}}
 if(dmChannel){try{await db.removeChannel(dmChannel);}catch(_){}}
 notificationChannel=db.channel("gd21-notifications-"+uid()).on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:"recipient_id=eq."+uid()},()=>{
  window.loadNotificationBadge?.();
  if($("messages")?.classList.contains("active")&&$("gdNotifContent")&&!document.querySelector('[data-notif-tab].active[data-notif-tab="messages"]'))window.loadNotificationItems?.("all");
 }).subscribe();
 dmChannel=db.channel("gd21-direct-messages-"+uid())
  .on("postgres_changes",{event:"*",schema:"public",table:"direct_messages",filter:"receiver_id=eq."+uid()},()=>{
   if($("messages")?.classList.contains("active")&&$("gdDmThread")){window.gdRefreshDmThread?.();window.gdRefreshDmList?.();}
   window.loadNotificationBadge?.();
  })
  .on("postgres_changes",{event:"*",schema:"public",table:"direct_messages",filter:"sender_id=eq."+uid()},()=>{
   if($("messages")?.classList.contains("active")&&$("gdDmThread")){window.gdRefreshDmThread?.();window.gdRefreshDmList?.();}
  }).subscribe();
}
function bind(){
 $("gd21ShopSearch")?.addEventListener("input",()=>{shopPage=0;renderShop();});
 $("gd21ShopCategory")?.addEventListener("change",()=>{shopPage=0;renderShop();});
 $("gd21ShopPrev")?.addEventListener("click",()=>{shopPage=Math.max(0,shopPage-1);renderShop();});
 $("gd21ShopNext")?.addEventListener("click",()=>{shopPage++;renderShop();});
 $("gd21MissionSearch")?.addEventListener("input",()=>{missionPage=0;renderMissions();});
 $("gd21MissionCategory")?.addEventListener("change",()=>{missionPage=0;renderMissions();});
 $("gd21MissionDifficulty")?.addEventListener("change",()=>{missionPage=0;renderMissions();});
 $("gd21MissionPrev")?.addEventListener("click",()=>{missionPage=Math.max(0,missionPage-1);renderMissions();});
 $("gd21MissionNext")?.addEventListener("click",()=>{missionPage++;renderMissions();});
 $("gd21FriendSearchButton")?.addEventListener("click",searchFriend);
 $("gd21FriendSearch")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchFriend();}});
 $("gd21CreateGroupToggle")?.addEventListener("click",()=>{const form=$("gd21GroupForm");form.hidden=!form.hidden;if(!form.hidden)renderGroupContactPicker();});
 $("gd21CancelGroup")?.addEventListener("click",()=>{$("gd21GroupForm").reset();$("gd21GroupForm").hidden=true;});
 $("gd21GroupForm")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!signedIn())return;
  const name=$("gd21GroupName").value.trim(),description=$("gd21GroupDescription").value.trim(),visibility=$("gd21GroupVisibility").value;
  const selected=[...document.querySelectorAll('input[name="gd21GroupPerson"]:checked')].map(x=>x.value);
  const {data,error}=await db.from("gd_groups").insert({owner_id:uid(),name,description,visibility}).select("id").single();
  if(error){toast(rpcError(error),true);return;}
  if(selected.length){const added=await db.from("gd_group_members").insert(selected.map(user_id=>({group_id:data.id,user_id,role:"member",invited_by:uid()})));if(added.error){toast("El grupo se creó, pero no se pudieron añadir algunos miembros: "+rpcError(added.error),true);}}
  $("gd21GroupForm").reset();$("gd21GroupForm").hidden=true;toast("Grupo creado.");await loadGroups();if(data?.id)openGroup(data.id);
 });
 $("friends")?.addEventListener("click",async e=>{
  const send=e.target.closest("[data-gd21-friend-send]"),accept=e.target.closest("[data-gd21-friend-accept]"),reject=e.target.closest("[data-gd21-friend-reject]"),message=e.target.closest("[data-gd21-friend-message]");
  if(send){const {error}=await db.from("gd_friend_requests").insert({sender_id:uid(),receiver_id:send.dataset.gd21FriendSend});if(error)toast(rpcError(error),true);else{toast("Solicitud de amistad enviada.");searchFriend();}}
  if(accept){const {error}=await db.from("gd_friend_requests").update({status:"accepted",responded_at:new Date().toISOString()}).eq("id",accept.dataset.gd21FriendAccept).eq("receiver_id",uid());if(error)toast(rpcError(error),true);else{toast("¡Ahora son amistades!");loadFriends();}}
  if(reject){const {error}=await db.from("gd_friend_requests").update({status:"rejected",responded_at:new Date().toISOString()}).eq("id",reject.dataset.gd21FriendReject).eq("receiver_id",uid());if(error)toast(rpcError(error),true);else loadFriends();}
  if(message){const username=message.closest(".gd21-card")?.querySelector("h3")?.textContent||"Amistad";window.go?.("messages");window.gdStartMessage?.(message.dataset.gd21FriendMessage,username);}
 });
 $("gdDetailBody")?.addEventListener("submit",async e=>{
  if(e.target.id==="gd21ProjectApplyForm"){e.preventDefault();const projectId=e.target.dataset.projectId,message=$("gd21ProjectApplyMessage").value.trim();const {error}=await db.from("gd_project_applications").insert({project_id:projectId,applicant_id:uid(),message:message.slice(0,1200),roles:[]});if(error){toast(error.code==="23505"?"Ya enviaste una solicitud para este proyecto.":rpcError(error),true);return;}window.gdCloseDetail?.();toast("Solicitud enviada al creador del proyecto.");}
  if(e.target.id==="gd21ProjectSaveForm"){e.preventDefault();if(!signedIn())return;const projectId=e.target.dataset.projectId,collectionId=$("gd21ProjectSaveCollection")?.value;if(!collectionId){toast("Selecciona una colección.",true);return;}const {error}=await db.from("gd_collection_items").insert({collection_id:collectionId,project_id:projectId});if(error&&error.code!=="23505"){toast(rpcError(error),true);return;}window.gdCloseDetail?.();toast(error?.code==="23505"?"Ese proyecto ya está en tu colección.":"Proyecto guardado en tu colección.");}
 });
 $("gdDetailBody")?.addEventListener("click",async e=>{
  const collectionChoice=e.target.closest("[data-collection-id]");if(collectionChoice){const {error}=await db.from("gd_collection_items").insert({collection_id:collectionChoice.dataset.collectionId,project_id:collectionChoice.dataset.projectId});if(error&&error.code!=="23505")toast(rpcError(error),true);else{window.gdCloseDetail?.();toast("Proyecto guardado en tu colección.");}return;}
 });
 $("gd21GroupList")?.addEventListener("click",async e=>{
  const open=e.target.closest("[data-gd21-group-open]"),join=e.target.closest("[data-gd21-group-join]");
  if(open){if(!signedIn())return;await openGroup(open.dataset.gd21GroupOpen);}
  if(join){if(!signedIn())return;const {error}=await db.from("gd_group_members").insert({group_id:join.dataset.gd21GroupJoin,user_id:uid()});if(error&&error.code!=="23505"){toast(rpcError(error),true);return;}toast("Ya formas parte del grupo.");await loadGroups();await openGroup(join.dataset.gd21GroupJoin);}
 });
 $("gd21GroupDetail")?.addEventListener("click",async e=>{if(e.target.id==="gd21CloseGroup"){activeGroup=null;if(groupChannel){await db.removeChannel(groupChannel);groupChannel=null;}$("gd21GroupDetail").innerHTML="";}});
 $("gd21GroupDetail")?.addEventListener("submit",async e=>{
  if(e.target.id!=="gd21GroupMessageForm")return;e.preventDefault();if(!signedIn()||!activeGroup)return;
  const input=$("gd21GroupMessage"),content=input.value.trim();if(!content)return;
  const {error}=await db.from("gd_group_messages").insert({group_id:activeGroup,author_id:uid(),content});
  if(error){toast(rpcError(error),true);return;}input.value="";await loadGroupMessages(activeGroup);
 });
 $("gd21CollectionForm")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!signedIn())return;
  const {error}=await db.from("gd_collections").insert({owner_id:uid(),name:$("gd21CollectionName").value.trim(),description:$("gd21CollectionDescription").value.trim(),is_public:$("gd21CollectionVisibility").value==="true"});
  if(error){toast(rpcError(error),true);return;}e.target.reset();toast("Colección creada.");loadCollections();
 });
 $("gd21Collections")?.addEventListener("click",async e=>{
  const open=e.target.closest("[data-gd21-collection-open]"),del=e.target.closest("[data-gd21-collection-delete]");
  if(open)openCollection(open.dataset.gd21CollectionOpen);
  if(del&&confirm("¿Eliminar esta colección? Sus publicaciones guardadas no se borrarán.")){const {error}=await db.from("gd_collections").delete().eq("id",del.dataset.gd21CollectionDelete).eq("owner_id",uid());if(error)toast(rpcError(error),true);else loadCollections();}
 });
 $("gd21SavedPosts")?.addEventListener("click",async e=>{
  const add=e.target.closest("[data-gd21-add-post]");
  if(add){const row=add.closest(".gd21-row"),collectionId=row?.querySelector("[data-gd21-collection-target]")?.value;if(!collectionId)return;const {error}=await db.from("gd_collection_items").insert({collection_id:collectionId,post_id:add.dataset.gd21AddPost});if(error&&error.code!=="23505")toast(rpcError(error),true);else toast("Publicación añadida a la colección.");return;}
  const b=e.target.closest("[data-gd21-unsave]");if(!b)return;
  const {error}=await db.from("gd_saved_posts").delete().eq("user_id",uid()).eq("post_id",b.dataset.gd21Unsave);if(error)toast(rpcError(error),true);else loadCollections();
 });
 ["gd21Inventory","gd21ShopInventory"].forEach(id=>$(id)?.addEventListener("click",async e=>{
  const b=e.target.closest("[data-gd21-equip]");if(!b||!signedIn())return;
  const {error}=await db.rpc("gd_equip_item",{p_item_id:b.dataset.gd21Equip});
  if(error){toast(rpcError(error),true);return;}toast("Objeto equipado.");await loadInventory();
 }));
 $("gd21ShopItems")?.addEventListener("click",async e=>{
  const preview=e.target.closest("[data-gd21-preview]");if(preview){openShopPreview(preview.dataset.gd21Preview);return;}
  const b=e.target.closest("[data-gd21-buy]");if(!b||!signedIn())return;
  b.disabled=true;const {data,error}=await db.rpc("gd_purchase_item",{p_item_id:b.dataset.gd21Buy});
  if(error){toast(rpcError(error),true);b.disabled=false;return;}toast("Objeto añadido a tu inventario.");await loadShop();await loadRewards();await loadInventory();
 });
 $("gdDetailBody")?.addEventListener("click",async e=>{
  const b=e.target.closest("[data-gd21-preview-buy]");if(!b)return;
  if(!signedIn()){toast("Inicia sesión para conseguir este objeto.",true);return;}
  b.disabled=true;const {error}=await db.rpc("gd_purchase_item",{p_item_id:b.dataset.gd21PreviewBuy});
  if(error){toast(rpcError(error),true);b.disabled=false;return;}
  window.gdCloseDetail?.();toast("Objeto añadido a tu inventario.");await loadShop();await loadRewards();await loadInventory();
 });
 $("gd21Missions")?.addEventListener("click",async e=>{
  const b=e.target.closest("[data-gd21-claim]");if(!b||!signedIn())return;
  b.disabled=true;const {error}=await db.rpc("gd_claim_mission",{p_mission_id:b.dataset.gd21Claim});
  if(error){toast(rpcError(error),true);b.disabled=false;return;}const reward=missionRewardMap.get(missionCache.find(m=>m.id===b.dataset.gd21Claim)?.reward_item_id);toast(reward?"Reclamaste "+reward.name+" y tus recompensas.":"Recompensa reclamada.");await Promise.all([loadRewards(),loadShop(),loadInventory()]);
 });
 $("gd21LibrarySearch")?.addEventListener("input",loadLibrary);
 $("gd21LibraryForm")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!signedIn())return;
  const files=Array.from($("gd21LibraryFiles").files||[]),status=$("gd21LibraryStatus");
  if(!files.length){toast("Selecciona al menos un archivo.",true);return;}
  if(files.length>10||files.some(f=>f.size<=0||f.size>50*1024*1024)){toast("Máximo 10 archivos de hasta 50 MB cada uno.",true);return;}
  const folder=$("gd21LibraryFolder").value.trim().split("/").map(x=>x.trim().replace(/[^\p{L}\p{N} _.-]/gu,"").slice(0,40)).filter(Boolean).join("/");
  status.textContent="Subiendo...";
  const uploaded=[];
  try{
   for(const file of files){
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"_").slice(-100)||"archivo";
    const path=uid()+"/"+(folder?folder+"/":"")+crypto.randomUUID()+"_"+safeName;
    const up=await db.storage.from("gollabd-library").upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});
    if(up.error)throw up.error;uploaded.push(path);
    const row=await db.from("gd_library_files").insert({owner_id:uid(),object_path:path,file_name:file.name,mime_type:file.type||"application/octet-stream",size_bytes:file.size,folder_path:folder});
    if(row.error)throw row.error;
   }
   e.target.reset();status.textContent="Carga completada.";toast("Archivos guardados en tu biblioteca.");await loadLibrary();
  }catch(err){if(uploaded.length)await db.storage.from("gollabd-library").remove(uploaded);status.textContent="";toast("No se pudo completar la carga: "+rpcError(err),true);}
 });
 $("gd21LibraryList")?.addEventListener("click",async e=>{
  const open=e.target.closest("[data-gd21-download]"),del=e.target.closest("[data-gd21-file-delete]");
  if(open){const {data,error}=await db.from("gd_library_files").select("object_path").eq("id",open.dataset.gd21Download).eq("owner_id",uid()).single();if(error){toast(rpcError(error),true);return;}const signed=await db.storage.from("gollabd-library").createSignedUrl(data.object_path,600);if(signed.error)toast(rpcError(signed.error),true);else window.open(signed.data.signedUrl,"_blank","noopener");}
  if(del&&confirm("¿Eliminar este archivo de tu biblioteca?")){const {data,error}=await db.from("gd_library_files").select("object_path").eq("id",del.dataset.gd21FileDelete).eq("owner_id",uid()).single();if(error){toast(rpcError(error),true);return;}const removed=await db.storage.from("gollabd-library").remove([data.object_path]);if(removed.error){toast(rpcError(removed.error),true);return;}const row=await db.from("gd_library_files").delete().eq("id",del.dataset.gd21FileDelete).eq("owner_id",uid());if(row.error)toast(rpcError(row.error),true);else loadLibrary();}
 });
 $("gdDetailBody")?.addEventListener("click",async e=>{
  const apply=e.target.closest("[data-gd21-project-apply]"),apps=e.target.closest("[data-gd21-project-apps]"),follow=e.target.closest("[data-gd21-follow]"),saveProject=e.target.closest("[data-gd21-save-project]");
  if(apply)projectApply(apply.dataset.gd21ProjectApply);
  if(apps)showApplications(apps.dataset.gd21ProjectApps);
  if(saveProject&&signedIn()){
   const {data:collections,error}=await db.from("gd_collections").select("id,name").eq("owner_id",uid()).order("created_at",{ascending:false});
   if(error){toast(rpcError(error),true);return;}
   if(!collections?.length){toast("Primero crea una colección en Tu espacio.",true);return;}
   window.gdOpenDetail?.("Guardar proyecto en una colección",'<form id="gd21ProjectSaveForm" data-project-id="'+esc(saveProject.dataset.gd21SaveProject)+'"><p class="gd21-muted">Elige dónde quieres guardar este proyecto.</p><label for="gd21ProjectSaveCollection">Colección</label><select id="gd21ProjectSaveCollection" required>'+collections.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("")+'</select><div class="gd21-actions"><button class="btn" type="submit">Guardar proyecto</button><button class="btn secondary" type="button" onclick="gdCloseDetail()">Cancelar</button></div></form>');
  }
  if(follow)toggleFollow(follow.dataset.gd21Follow,follow);
  const status=e.target.closest("[data-gd21-app-status]");
  if(status){const {error}=await db.from("gd_project_applications").update({status:status.dataset.gd21AppStatus,updated_at:new Date().toISOString()}).eq("id",status.dataset.id);if(error)toast(rpcError(error),true);else{toast("Solicitud actualizada.");const host=$("gd21Applications");if(host)host.remove();}}
  const save=e.target.closest("[data-gd21-save-post]");
  if(save){const {error}=await db.from("gd_saved_posts").insert({user_id:uid(),post_id:save.dataset.gd21SavePost});if(error&&error.code!=="23505")toast(rpcError(error),true);else{save.textContent="★ Guardada";save.disabled=true;toast("Publicación guardada en tu colección.");}}
 });
 document.body.addEventListener("click",async e=>{
  const b=e.target.closest("[data-gd21-save-post]");if(b&&b.closest("#gdPostLikeArea"))return;
  const report=e.target.closest("[data-gd21-report-status]");
  if(report&&typeof currentUser!=="undefined"&&currentUser?.app_metadata?.role==="admin"){
   const {error}=await db.from("user_reports").update({status:report.dataset.gd21ReportStatus}).eq("id",report.dataset.id);
   if(error)toast(rpcError(error),true);else loadAdminReports();
  }
 });
}
function enhanceProjectDetail(){
 const body=$("gdDetailBody");if(!body)return;
 const projectButton=body.querySelector("[data-gd21-project-apply]");if(projectButton)return;
}
function onAuth(){
 if(!uid())return;
 mountAdmin();
 loadInventory();
 startRealtime();
 if($("groups")?.classList.contains("active"))loadGroups();
 if($("friends")?.classList.contains("active"))loadFriends();
 if($("collection")?.classList.contains("active"))loadCollections();
 if($("shop")?.classList.contains("active"))loadShop();
 if($("rewards")?.classList.contains("active"))loadRewards();
 if($("library")?.classList.contains("active"))loadLibrary();
}
window.gd21OpenGroup=async function(id){if(!groupCache.some(g=>g.id===id))await loadGroups();await openGroup(id);};
window.gd21OpenProjectApplications=async function(projectId){
 if(!projectId||!signedIn())return;
 const {data,error}=await db.from("projects").select("id,title").eq("id",projectId).maybeSingle();
 if(error||!data){toast("No se pudo abrir la solicitud del proyecto.",true);return;}
 window.gdOpenDetail(data.title,"<p>Solicitudes de colaboración recibidas para este proyecto.</p>");
 await showApplications(projectId);
};
function installWrappers(){
 const originalGo=window.go;
 if(typeof originalGo==="function")window.go=function(page){
  originalGo(page);
  if(page==="groups")loadGroups();
  if(page==="friends")loadFriends();
  if(page==="admin")loadAdminReports();
  if(page==="collection")loadCollections();
  if(page==="shop")loadShop();
  if(page==="rewards")loadRewards();
  if(page==="library")loadLibrary();
  if(page!=="groups"&&groupChannel){db.removeChannel(groupChannel);groupChannel=null;}
 };
 const originalPost=window.gdOpenPostDetail;
 if(typeof originalPost==="function")window.gdOpenPostDetail=async function(id){
  const result=await originalPost(id);
  await addSaveButton(id);
  return result;
 };
 const originalProfile=window.loadProfile;
 if(typeof originalProfile==="function")window.loadProfile=async function(){
  const result=await originalProfile();
  if(!uid()||!$("profileContent"))return result;
  const [followers,following]=await Promise.all([
   db.from("gd_follows").select("follower_id",{count:"exact",head:true}).eq("followed_id",uid()),
   db.from("gd_follows").select("followed_id",{count:"exact",head:true}).eq("follower_id",uid())
  ]);
  const stats=document.createElement("div");stats.className="gd21-metric";
  stats.innerHTML='<div class="card"><strong>'+(followers.count||0)+'</strong><span class="gd21-muted">Seguidores</span></div><div class="card"><strong>'+(following.count||0)+'</strong><span class="gd21-muted">Siguiendo</span></div>';
  $("profileContent").prepend(stats);return result;
 };
 const originalCreator=window.gdShowCreator;
 if(typeof originalCreator==="function")window.gdShowCreator=async function(id){
  const result=await originalCreator(id);
  if(!uid()||uid()===id)return result;
  const body=$("gdDetailBody");if(!body)return result;
  const [follow,counts]=await Promise.all([
   db.from("gd_follows").select("follower_id").eq("follower_id",uid()).eq("followed_id",id).maybeSingle(),
   db.from("gd_follows").select("follower_id",{count:"exact",head:true}).eq("followed_id",id)
  ]);
  const row=document.createElement("div");row.className="gd21-actions";
  row.innerHTML='<button class="btn" type="button" data-gd21-follow="'+esc(id)+'">'+(follow.data?"Siguiendo":"Seguir")+'</button><span class="gd21-status">'+(counts.count||0)+' seguidores</span>';
  body.prepend(row);return result;
 };
}
function addNavClick(){
 document.querySelector(".sidebar")?.addEventListener("click",e=>{
  const b=e.target.closest("[data-page]");if(b&&["library","admin","friends"].includes(b.dataset.page))window.go(b.dataset.page);
 });
}
function boot(){
 mountPages();bind();installWrappers();addNavClick();
 document.addEventListener("click",e=>{
  const b=e.target.closest("[data-gd21-project-detail-fallback]");
  if(b)projectApply(b.dataset.gd21ProjectDetailFallback);
 });
 if(uid())onAuth();
 if(dbReady()&&uid())startRealtime();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
window.gd21Reload=()=>{loadGroups();loadCollections();loadShop();loadRewards();loadLibrary();loadFriends();};
})();
