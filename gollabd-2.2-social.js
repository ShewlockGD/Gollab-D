/* Gollab-D 2.2 — experiencia social, compartir publicaciones y panel de comunidad */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const user=()=>typeof currentUser!=="undefined"&&currentUser?currentUser:null;
const client=()=>typeof db!=="undefined"&&db?db:null;
let sharePost=null,shareTargets={friends:[],groups:[]};

function toast22(message,error=false){
 let node=$("gd22Toast");
 if(!node){node=document.createElement("div");node.id="gd22Toast";node.className="gd22-toast";document.body.appendChild(node);}
 node.textContent=message;node.classList.toggle("error",!!error);node.classList.add("show");
 clearTimeout(node._hideTimer);node._hideTimer=setTimeout(()=>node.classList.remove("show"),3200);
}
function openModal(post){
 sharePost=post;
 let modal=$("gd22ShareModal");
 if(!modal){
  modal=document.createElement("div");modal.id="gd22ShareModal";modal.className="gd22-modal";
  modal.innerHTML='<div class="gd22-modal-panel" role="dialog" aria-modal="true" aria-labelledby="gd22ShareTitle"><div class="gd22-modal-head"><div><span class="gd22-eyebrow">LLEVA LA CONVERSACIÓN MÁS LEJOS</span><h2 id="gd22ShareTitle">Compartir publicación</h2></div><button type="button" class="gd22-close" data-gd22-close aria-label="Cerrar">×</button></div><div id="gd22SharePostPreview" class="gd22-share-preview"></div><form id="gd22ShareForm"><label for="gd22ShareType">Compartir en</label><select id="gd22ShareType"><option value="friend">Mensaje privado</option><option value="group">Grupo</option></select><label for="gd22ShareTarget">Destino</label><select id="gd22ShareTarget" required><option value="">Cargando destinos...</option></select><label for="gd22ShareNote">Añade un mensaje (opcional)</label><textarea id="gd22ShareNote" maxlength="500" rows="3" placeholder="Mira esto, creo que te puede interesar..."></textarea><div class="gd22-modal-actions"><button type="button" class="btn secondary" data-gd22-close>Cancelar</button><button type="submit" class="btn" id="gd22ShareSend">Compartir ↗</button></div><p id="gd22ShareStatus" class="gd22-muted" aria-live="polite"></p></form></div>';
  document.body.appendChild(modal);
  modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest("[data-gd22-close]"))modal.classList.remove("open");});
  $("gd22ShareType").addEventListener("change",renderTargets);
  $("gd22ShareForm").addEventListener("submit",sendSharedPost);
 }
 const preview=$("gd22SharePostPreview");
 preview.innerHTML='<span>PUBLICACIÓN</span><strong>'+esc((post.content||"Publicación con archivos").slice(0,180))+'</strong><small>'+esc(post.category||"Comunidad")+'</small>';
 modal.classList.add("open");
 loadTargets();
}
async function loadTargets(){
 const dbx=client(),me=user();if(!dbx||!me){$("gd22ShareStatus").textContent="Inicia sesión para compartir.";return;}
 $("gd22ShareStatus").textContent="Buscando tus amistades y grupos...";
 const [friends,memberRows,conversations]=await Promise.all([
  dbx.from("gd_friendships").select("user_low_id,user_high_id").or("user_low_id.eq."+me.id+",user_high_id.eq."+me.id),
  dbx.from("gd_group_members").select("group_id").eq("user_id",me.id),
  dbx.from("direct_messages").select("sender_id,receiver_id").or("sender_id.eq."+me.id+",receiver_id.eq."+me.id).limit(500)
 ]);
 if(friends.error||memberRows.error||conversations.error){$("gd22ShareStatus").textContent="No se pudieron cargar los destinos: "+(friends.error?.message||memberRows.error?.message||conversations.error?.message);return;}
 const friendIds=(friends.data||[]).map(x=>x.user_low_id===me.id?x.user_high_id:x.user_low_id);
 const dmIds=(conversations.data||[]).map(x=>x.sender_id===me.id?x.receiver_id:x.sender_id);
 const ids=[...new Set([...friendIds,...dmIds].filter(id=>id&&id!==me.id))];
 const [profiles,groups]=await Promise.all([
  ids.length?dbx.from("profiles").select("id,username").in("id",ids):Promise.resolve({data:[]}),
  memberRows.data?.length?dbx.from("gd_groups").select("id,name").in("id",memberRows.data.map(x=>x.group_id)):Promise.resolve({data:[]})
 ]);
 if(profiles.error||groups.error){$("gd22ShareStatus").textContent="No se pudieron consultar los destinos.";return;}
 shareTargets.friends=profiles.data||[];shareTargets.groups=groups.data||[];
 renderTargets();
 $("gd22ShareStatus").textContent=shareTargets.friends.length+" conversaciones privadas y "+shareTargets.groups.length+" grupos disponibles.";
}
function renderTargets(){
 const type=$("gd22ShareType")?.value||"friend",select=$("gd22ShareTarget");if(!select)return;
 const items=type==="friend"?shareTargets.friends:shareTargets.groups;
 select.innerHTML=items.length?'<option value="">Elige un destino...</option>'+items.map(x=>'<option value="'+esc(x.id)+'">'+esc(type==="friend"?(x.username||"Creador"):(x.name||"Grupo"))+'</option>').join(""):'<option value="">'+(type==="friend"?"No tienes amistades todavía":"No perteneces a ningún grupo")+'</option>';
}
async function sendSharedPost(event){
 event.preventDefault();
 const dbx=client(),me=user(),type=$("gd22ShareType").value,target=$("gd22ShareTarget").value,note=$("gd22ShareNote").value.trim(),button=$("gd22ShareSend");
 if(!dbx||!me||!sharePost||!target){toast22("Elige una conversación o grupo.",true);return;}
 button.disabled=true;button.textContent="Compartiendo...";
 const excerpt=(sharePost.content||"Publicación con archivos").replace(/\s+/g," ").slice(0,220);
 const content=(note?note+"\n\n":"")+"↗ Compartió una publicación: "+excerpt;
 try{
  const result=type==="friend"
   ?await dbx.from("direct_messages").insert({sender_id:me.id,receiver_id:target,content,shared_post_id:sharePost.id})
   :await dbx.from("gd_group_messages").insert({group_id:target,author_id:me.id,content,shared_post_id:sharePost.id});
  if(result.error)throw result.error;
  $("gd22ShareModal").classList.remove("open");toast22(type==="friend"?"Publicación enviada por mensaje privado.":"Publicación compartida en el grupo.");
  if(type==="friend"&&typeof window.gdStartMessage==="function"){
   const person=shareTargets.friends.find(x=>x.id===target);window.go?.("messages");window.gdStartMessage(target,person?.username||"Creador");
  }else if(type==="group"&&typeof window.gd21OpenGroup==="function"){
   window.go?.("groups");await window.gd21OpenGroup(target);
  }
 }catch(error){toast22("No se pudo compartir: "+(error.message||"Error"),true);}
 finally{button.disabled=false;button.textContent="Compartir ↗";}
}
async function openSharedPost(id){
 const dbx=client();if(!dbx)return;
 const cache=window.gdPostCache13||[];
 if(cache.some(p=>String(p.id)===String(id))){window.gdOpenPostDetail?.(id);return;}
 const {data:post,error}=await dbx.from("posts").select("id,author_id,content,category,created_at").eq("id",id).maybeSingle();
 if(error||!post){toast22("Esta publicación ya no está disponible.",true);return;}
 const [profile,media]=await Promise.all([
  dbx.from("profiles").select("id,username,avatar_path").eq("id",post.author_id).maybeSingle(),
  dbx.from("post_media").select("id,post_id,bucket_id,object_path,file_name,mime_type,media_type,caption,position").eq("post_id",id).order("position")
 ]);
 const item={...post,author:profile.data||{},attachments:media.data||[]};
 window.gdPostCache13=[...cache,item];window.gdOpenPostDetail?.(id);
}
function installFeedSharing(){
 const feed=$("feedList");if(feed&&!feed.dataset.gd22ShareBound){feed.dataset.gd22ShareBound="1";feed.addEventListener("click",e=>{
  const b=e.target.closest("[data-gd22-share]");if(!b)return;
  e.preventDefault();const post=(window.gdPostCache13||[]).find(p=>String(p.id)===String(b.dataset.gd22Share));
  if(post)openModal(post);else toast22("Actualiza la lista de publicaciones e inténtalo de nuevo.",true);
 });}
 document.addEventListener("click",e=>{
  const shared=e.target.closest("[data-gd22-open-shared]");
  if(shared){e.preventDefault();openSharedPost(shared.dataset.gd22OpenShared);}
  const open=e.target.closest("[data-open-post]");
  if(open){const id=open.dataset.openPost;setTimeout(()=>{
   const area=$("gdPostLikeArea");if(!area||area.querySelector("[data-gd22-share-detail]"))return;
   const btn=document.createElement("button");btn.type="button";btn.className="btn secondary";btn.dataset.gd22ShareDetail=id;btn.textContent="↗ Compartir publicación";
   btn.addEventListener("click",()=>{const post=(window.gdPostCache13||[]).find(p=>String(p.id)===String(id));if(post)openModal(post);});
   area.appendChild(btn);
  },180);}
 });
}
async function loadHomePulse(){
 const dbx=client();if(!dbx)return;
 const host=$("home");if(!host||$("gd22CommunityPulse"))return;
 const pulse=document.createElement("section");pulse.id="gd22CommunityPulse";pulse.className="gd22-community-pulse";
 pulse.innerHTML='<div class="gd22-pulse-head"><div><span class="gd22-eyebrow">LA COMUNIDAD ESTÁ EN MOVIMIENTO</span><h2>Un mundo de creadores. Un solo lugar.</h2><p>Encuentra personas, comparte avances y convierte ideas en colaboraciones.</p></div><button class="btn secondary" type="button" id="gd22PulseExplore">Explorar la comunidad ↗</button></div><div class="gd22-pulse-stats"><div><strong id="gd22CreatorCount">—</strong><span>Creadores</span></div><div><strong id="gd22ProjectCount">—</strong><span>Proyectos</span></div><div><strong id="gd22PostCount">—</strong><span>Publicaciones</span></div></div>';
 const hero=host.querySelector(".hero");if(hero)hero.after(pulse);else host.prepend(pulse);
 $("gd22PulseExplore").addEventListener("click",()=>window.go?.("creators"));
 const [creators,projects,posts]=await Promise.all([
  dbx.from("profiles").select("id",{count:"exact",head:true}),
  dbx.from("projects").select("id",{count:"exact",head:true}),
  dbx.from("posts").select("id",{count:"exact",head:true})
 ]);
 $("gd22CreatorCount").textContent=creators.error?"—":(creators.count||0).toLocaleString("es-MX");
 $("gd22ProjectCount").textContent=projects.error?"—":(projects.count||0).toLocaleString("es-MX");
 $("gd22PostCount").textContent=posts.error?"—":(posts.count||0).toLocaleString("es-MX");
}
async function syncHomeWallet(){
 const me=user(),dbx=client();if(!me||!dbx)return;
 const {data,error}=await dbx.from("gd_wallets").select("balance,level,experience").eq("user_id",me.id).maybeSingle();
 if(error||!data)return;
 const wallet=document.querySelector("#home .wallet");
 if(wallet){wallet.innerHTML='<div class="gd22-wallet-head"><span>✦ TU CARTERA</span><span class="gd21-pill">Nivel '+data.level+'</span></div><strong>'+Number(data.balance).toLocaleString("es-MX")+' GD Orbs</strong><p>Completa misiones y reclama recompensas para personalizar tu espacio.</p><button class="btn secondary" type="button" id="gd22GoRewards">Ver misiones ↗</button>';$("gd22GoRewards").addEventListener("click",()=>window.go?.("rewards"));}
}
function enhanceHero(){
 const h=$("home")?.querySelector(".hero h1");if(h)h.innerHTML='Crea algo que<br><em>nadie pueda hacer solo.</em>';
 const p=$("home")?.querySelector(".hero p");if(p)p.textContent="Encuentra a tu próximo colaborador, comparte tus avances y lleva tus proyectos de Geometry Dash más lejos.";
 const quick=$("home")?.querySelector(".grid");
 if(quick&&!$("gd22QuickActions")){
  const bar=document.createElement("div");bar.id="gd22QuickActions";bar.className="gd22-quick-actions";
  bar.innerHTML='<button type="button" data-gd22-go="projects"><span>▣</span><strong>Crear proyecto</strong><small>Reúne a tu equipo</small></button><button type="button" data-gd22-go="creators"><span>♟</span><strong>Encontrar creadores</strong><small>Conecta por habilidades</small></button><button type="button" data-gd22-go="rewards"><span>✦</span><strong>Ganar GD Orbs</strong><small>Completa misiones</small></button><button type="button" data-gd22-go="groups"><span>◈</span><strong>Entrar a un grupo</strong><small>Construye en comunidad</small></button>';
  quick.after(bar);
 }
}
function bindQuickActions(){
 document.addEventListener("click",e=>{const b=e.target.closest("[data-gd22-go]");if(b)window.go?.(b.dataset.gd22Go);});
}
function boot(){
 enhanceHero();installFeedSharing();bindQuickActions();loadHomePulse();
 if(user())syncHomeWallet();
 if(window.go&&!window.go.__gd22Wrapped){
  const old=window.go;const wrapped=function(page){const r=old.apply(this,arguments);if(page==="home"){loadHomePulse();if(user())syncHomeWallet();}return r;};wrapped.__gd22Wrapped=true;window.go=wrapped;
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
window.gd22SharePost=id=>{const p=(window.gdPostCache13||[]).find(x=>String(x.id)===String(id));if(p)openModal(p);else toast22("No se encontró esa publicación.",true);};
})();