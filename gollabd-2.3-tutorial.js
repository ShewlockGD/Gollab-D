/* Gollab-D 2.4 — recorrido público, permanente y ampliable.
   Regla del proyecto: cada nueva sección/función pública debe reflejarse en este tutorial.
   El recorrido no requiere cuenta. La preferencia de primera visita se guarda localmente.
*/
(function(){
"use strict";
const KEY="gollabd_tutorial_seen_v24_guided";
const lessons=[
{chapter:"BIENVENIDA",title:"Bienvenido a Gollab-D",subtitle:"Mucho más que una página de Geometry Dash",symbol:"G",color:"#69f1d7",body:"Gollab-D es una comunidad pensada para quienes crean Geometry Dash: personas que diseñan layouts, decoran, verifican, componen música, hacen arte, prueban niveles o simplemente quieren encontrar un equipo. La idea es que no tengas que buscar colaboradores en diez lugares distintos: aquí puedes descubrir gente, enseñar lo que haces y organizar proyectos.",detail:"Este recorrido te enseñará cómo está organizada la plataforma, qué puedes hacer en cada apartado y cómo empezar. Puedes avanzar a tu ritmo, volver atrás y repetirlo siempre que quieras.",example:"Piensa en Gollab-D como el punto de encuentro de tu próximo proyecto: desde encontrar a un músico hasta reunir un equipo completo."},
{chapter:"PRIMEROS PASOS",title:"Conoce la navegación",subtitle:"Encuentra cada herramienta sin perderte",symbol:"⌘",color:"#78b8ff",body:"La barra superior te permite volver al inicio, buscar y acceder a tu cuenta. La navegación lateral agrupa las secciones por propósito: descubrir creadores y contenido, colaborar en proyectos y grupos, y administrar tu espacio personal.",detail:"En pantallas pequeñas, la navegación se adapta para que puedas recorrer las secciones horizontalmente. El logotipo GOLLAB-D te devuelve al inicio. El botón «Tutorial» permanece disponible para repetir esta visita guiada.",example:"¿Quieres conocer equipos? Entra en Proyectos o Grupos. ¿Quieres conocer personas? Abre Creadores. ¿Quieres revisar tus objetos y progreso? Ve a Colección o Recompensas."},
{chapter:"DESCUBRIR",title:"Inicio: tu punto de partida",subtitle:"Lo importante de la comunidad, reunido",symbol:"⌂",color:"#69e6d4",body:"Inicio es el centro de actividad. Aquí se presenta Gollab-D, hay accesos a las áreas principales y puedes consultar la actividad de la comunidad y los proyectos recientes. También encontrarás el acceso a publicar y, cuando tengas una cuenta, información de tu cartera.",detail:"Las cifras de creadores, proyectos y publicaciones dependen de los datos disponibles. Si todavía hay pocos miembros, no significa que la plataforma esté rota: la comunidad crece con las aportaciones de sus usuarios.",example:"Una buena primera visita es explorar el inicio, mirar algunas publicaciones y después abrir Creadores para descubrir quién comparte tus intereses."},
{chapter:"DESCUBRIR",title:"El feed y las publicaciones",subtitle:"Comparte avances, ideas y preguntas",symbol:"▤",color:"#7ce3a5",body:"El feed reúne publicaciones de la comunidad. Una publicación puede servir para mostrar un avance, presentar un proyecto, pedir opinión, enseñar una decoración, compartir una captura o anunciar que buscas colaboradores.",detail:"Lee el contenido y su categoría antes de responder. Mantén las conversaciones útiles y respetuosas. No publiques datos privados, contraseñas ni información personal que no quieras hacer pública.",example:"Puedes publicar algo como: «Estoy trabajando en el layout de un nivel y busco feedback sobre el ritmo». Añade el contexto necesario para que otros puedan ayudarte."},
{chapter:"DESCUBRIR",title:"Explorar: encuentra lo que buscas",subtitle:"Pasa de navegar a descubrir oportunidades",symbol:"⌕",color:"#9c8bff",body:"Explorar te ayuda a descubrir contenido y proyectos. Utiliza la búsqueda y las opciones disponibles para encontrar creadores, ideas y oportunidades que encajen con lo que quieres hacer.",detail:"Prueba distintas palabras: el nombre de un proyecto, una especialidad o el tipo de colaboración. Si no aparece algo, intenta una búsqueda más general y revisa de nuevo más adelante.",example:"Busca «decorator», «layout», «verifier» o «music» para localizar personas y proyectos relacionados con esas áreas."},
{chapter:"CREADORES",title:"Creadores: encuentra a tu equipo",subtitle:"La comunidad está hecha de habilidades distintas",symbol:"♟",color:"#ff8aa9",body:"En Creadores puedes descubrir perfiles de personas que forman parte de Gollab-D. Cada creador puede mostrar su nombre de usuario, información de Geometry Dash, biografía y especialidades, según lo que haya completado en su perfil.",detail:"No busques solamente a alguien con experiencia: busca a alguien cuyo estilo, disponibilidad y forma de trabajar encajen con tu proyecto. Trata a los demás con respeto y explica claramente qué necesitas.",example:"Si estás creando un nivel, quizá necesites un decorator, un verificador, un músico o alguien que te ayude con efectos. Revisa los perfiles y conoce sus trabajos."},
{chapter:"CREADORES",title:"Perfiles y seguimiento",subtitle:"Construye tu identidad como creador",symbol:"◉",color:"#ff91c4",body:"Tu perfil es tu tarjeta de presentación. Completa tu nombre de usuario, usuario de Geometry Dash, biografía y especialidades para que otras personas entiendan qué haces y qué tipo de colaboraciones te interesan.",detail:"Puedes seguir a otros creadores para mantenerte conectado con su actividad. Un perfil claro y actualizado facilita que te encuentren y que las propuestas de colaboración tengan sentido.",example:"En tu biografía puedes explicar qué tipo de niveles te gusta crear, qué roles puedes desempeñar y qué clase de proyecto te gustaría encontrar."},
{chapter:"COLABORAR",title:"Proyectos: convierte una idea en equipo",subtitle:"Publica una oportunidad de colaboración",symbol:"◇",color:"#b18aff",body:"Proyectos es el espacio para presentar una idea de Geometry Dash y reunir a las personas necesarias para realizarla. Al crear un proyecto, describe su objetivo, indica su estado y señala los roles o habilidades que buscas.",detail:"Una buena publicación de proyecto incluye un nombre reconocible, una descripción concreta, los roles que faltan y expectativas realistas. Mantén la información actualizada si el proyecto cambia o ya no necesita colaboradores.",example:"En lugar de escribir «necesito gente», explica: «Busco dos decorators para un nivel de estilo futurista; el layout ya está terminado y comparto referencias al entrar al equipo»."},
{chapter:"COLABORAR",title:"Solicitudes, invitaciones y equipos",subtitle:"Organiza quién participa",symbol:"＋",color:"#8f9dff",body:"Las herramientas de colaboración permiten gestionar el interés en los proyectos y reunir participantes. Revisa las solicitudes, conversa con las personas interesadas y confirma qué tarea realizará cada integrante antes de empezar.",detail:"Acordar responsabilidades desde el principio evita confusiones. Define quién se encarga de cada parte, cómo se compartirán avances y dónde se comunicarán los cambios importantes.",example:"Un equipo puede repartir el trabajo entre layout, decoración, efectos, música y verificación. Cada integrante debe saber qué se espera de su parte."},
{chapter:"COMUNICACIÓN",title:"Mensajes privados",subtitle:"Habla directamente con otros creadores",symbol:"✉",color:"#ef86d2",body:"Los mensajes privados sirven para hablar de una colaboración sin llenar el feed de detalles. Puedes mantener conversaciones, compartir archivos compatibles y continuar una coordinación directamente con otra persona.",detail:"Antes de enviar archivos, confirma que estás hablando con la persona correcta y que el material es adecuado para compartir. No envíes contraseñas, códigos de acceso ni datos sensibles.",example:"Después de encontrar un decorator, puedes escribirle para preguntarle por su disponibilidad, mostrarle referencias y acordar el siguiente paso."},
{chapter:"COMUNICACIÓN",title:"Compartir publicaciones en chats",subtitle:"Lleva una publicación a la conversación",symbol:"↗",color:"#68d8e8",body:"Cuando encuentres una publicación útil, puedes utilizar «Compartir» para enviarla a una conversación privada o a uno de tus grupos. La conversación incluye una tarjeta que permite volver a abrir la publicación original.",detail:"Añade una nota para explicar por qué la compartes. Así la otra persona entiende qué debe mirar. Si la publicación original deja de estar disponible o sus permisos cambian, el acceso puede dejar de funcionar.",example:"Comparte el anuncio de un proyecto con tu equipo y escribe: «Este es el estilo visual que estaba comentando»."},
{chapter:"COMUNICACIÓN",title:"Grupos: una sala para tu equipo",subtitle:"Coordina a varias personas en un solo lugar",symbol:"♧",color:"#58d9c7",body:"Los grupos reúnen a varias personas en una conversación compartida. Según la configuración, puedes crear un grupo público o privado, invitar integrantes y utilizarlo para coordinar el trabajo.",detail:"Usa el grupo para anuncios, decisiones y avances que todos deban conocer. Mantén los mensajes ordenados y evita añadir a personas que no hayan aceptado participar.",example:"Un equipo de nivel puede tener un grupo para compartir referencias, preguntar por avances y avisar cuando una parte esté lista para revisión."},
{chapter:"COMUNICACIÓN",title:"Notificaciones",subtitle:"Entérate de lo que ocurre",symbol:"◉",color:"#ffb16b",body:"Las notificaciones te ayudan a estar al tanto de la actividad relacionada con tu cuenta, como interacciones, invitaciones y eventos de la comunidad que el sistema tenga habilitados.",detail:"Revisa las notificaciones con regularidad, pero recuerda que no necesitas responder inmediatamente a todo. Si recibes una invitación inesperada, comprueba quién la envió y de qué grupo o proyecto se trata.",example:"Si alguien te invita a un grupo para un proyecto, podrás revisar la notificación y decidir si quieres participar."},
{chapter:"TU ESPACIO",title:"Colección e inventario",subtitle:"Guarda y organiza lo que te interesa",symbol:"✧",color:"#d7a0ff",body:"Colección reúne tus elementos guardados y tu inventario. Puedes organizar publicaciones que quieras consultar después y revisar los objetos de personalización que hayas conseguido.",detail:"Guardar una publicación no significa que te hayas unido al proyecto ni que tengas permiso para reutilizar sus archivos. Respeta siempre el trabajo y las condiciones indicadas por su autor.",example:"Guarda una publicación con referencias visuales para volver a consultarla cuando estés decorando tu propio nivel."},
{chapter:"TU ESPACIO",title:"La tienda y las vistas previas",subtitle:"Mira los cosméticos antes de elegir",symbol:"✦",color:"#f5d16f",body:"La tienda contiene objetos de personalización para tu experiencia en Gollab-D, como temas, marcos, insignias y otros elementos cosméticos. Cada artículo dispone de una vista previa para que puedas hacerte una idea de cómo se verá.",detail:"Revisa el aspecto y el precio del objeto antes de comprarlo. Los objetos cosméticos no deben ser necesarios para participar en proyectos, enviar mensajes o utilizar las funciones esenciales de la comunidad.",example:"Abre un artículo, pulsa «Vista previa» y revisa su apariencia antes de decidir si quieres adquirirlo con tus GD Orbs."},
{chapter:"PROGRESO",title:"GD Orbs: la moneda de la comunidad",subtitle:"Consigue recompensas participando",symbol:"✧",color:"#ffd66f",body:"GD Orbs es la moneda de recompensa de Gollab-D. No se consigue por pulsar botones al azar: el sistema está pensado para reconocer actividad válida, como completar misiones y alcanzar objetivos de la comunidad.",detail:"Entra en Recompensas, revisa los objetivos y su progreso. Cuando una misión alcance el 100%, pulsa «Reclamar recompensa» si aparece habilitado. El saldo de tu cartera refleja las Orbs que tengas disponibles. No compres nada fuera de la plataforma ni compartas tu cuenta para conseguirlas.",example:"Completa una misión de participación, vuelve a Recompensas y reclama su recompensa cuando esté lista. Las cantidades y objetivos dependen de las misiones activas."},
{chapter:"PROGRESO",title:"Misiones diarias y semanales",subtitle:"Pequeños objetivos para mantenerte activo",symbol:"◎",color:"#7be5c2",body:"Las misiones son objetivos con una frecuencia, una meta y una recompensa. Algunas se centran en publicar, comentar, seguir creadores, conversar o participar en proyectos. El catálogo puede cambiar conforme evolucione Gollab-D.",detail:"Lee el objetivo completo, comprueba cuánto progreso llevas y utiliza los filtros para encontrar misiones por categoría o dificultad. Las misiones diarias y semanales se reinician según su periodo; no tienes que hacer todas para disfrutar de la comunidad.",example:"Si una misión pide realizar varias acciones válidas, completa esas acciones dentro del periodo indicado y después reclama la recompensa desde la propia tarjeta."},
{chapter:"PROGRESO",title:"Experiencia, niveles y logros",subtitle:"Tus aportaciones construyen tu trayectoria",symbol:"★",color:"#ff9c70",body:"Además de GD Orbs, Gollab-D puede registrar experiencia (XP), niveles y logros. Los logros representan hitos de actividad, mientras que la experiencia refleja el progreso acumulado en la comunidad.",detail:"Algunos logros se desbloquean automáticamente cuando se cumple su condición. Otros objetivos pueden depender de que una actividad quede registrada correctamente. Consulta la sección Recompensas para revisar tu estado.",example:"Participar en proyectos, contribuir con publicaciones y alcanzar metas de comunidad puede ayudarte a avanzar y desbloquear hitos."},
{chapter:"TU ESPACIO",title:"Biblioteca y archivos",subtitle:"Mantén tus recursos de trabajo organizados",symbol:"▤",color:"#80b9ff",body:"La Biblioteca es tu espacio privado para guardar archivos y organizarlos en carpetas. Te ayuda a mantener referencias y recursos de trabajo localizables sin tener que buscarlos entre todas tus conversaciones.",detail:"Comprueba los nombres y el contenido antes de subir archivos. Sube únicamente material que tengas derecho a compartir y evita almacenar información personal o credenciales.",example:"Puedes crear una carpeta para un proyecto y guardar ahí referencias, capturas o recursos que quieras tener a mano."},
{chapter:"SEGURIDAD",title:"Privacidad, respeto y seguridad",subtitle:"Una buena comunidad se construye entre todos",symbol:"⬡",color:"#ff8b8b",body:"Cuida tu privacidad y la de los demás. No publiques datos personales, contraseñas, códigos de acceso ni información privada de otras personas. Mantén el respeto incluso cuando no estés de acuerdo con una opinión o una decisión creativa.",detail:"Si alguien te molesta o una publicación parece inapropiada, utiliza las herramientas disponibles para bloquear o reportar. No abras archivos inesperados ni compartas recursos de terceros sin permiso. Gollab-D es una comunidad creativa: el objetivo es colaborar, no presionar a nadie.",example:"Si recibes una invitación que no esperabas, puedes ignorarla, pedir contexto o rechazarla. No tienes obligación de aceptar cada propuesta."},

{chapter:"PROGRESO",title:"Misiones con premios especiales",subtitle:"Conoce la recompensa antes de reclamar",symbol:"✧",color:"#f2cb72",body:"Las tarjetas de misión ahora enseñan su recompensa desde el principio. Verás la experiencia y GD Orbs, y en retos especiales también aparecerá el cosmético que puedes ganar, con su nombre, rareza y categoría.",detail:"Los premios cosméticos se añaden a tu inventario al reclamar la misión. Después puedes ir a Colección o Tienda, equiparlo y decidir qué personalización mostrar en tu perfil.",example:"Busca una misión con la etiqueta «Premio especial» para ver el objeto que entrega sin pulsar ningún botón."},
{chapter:"TU ESPACIO",title:"Personalización visible en perfiles",subtitle:"Muestra los cosméticos que llevas equipados",symbol:"◈",color:"#b18cff",body:"Los perfiles públicos incluyen una colección de cosméticos conseguidos. Ahí otras personas pueden ver tus temas, estilos de nombre, marcos, insignias y demás artículos, junto con una etiqueta que indica cuáles tienes equipados.",detail:"La colección muestra los cosméticos que has comprado o ganado. Los artículos equipados aparecen marcados como «Equipado» y los demás como «En colección»; tu cartera y otros datos privados no se muestran.",example:"Consigue el estilo Glow y abre tu perfil público: aparecerá en tu colección. Cuando lo equipes, también se aplicará a tu nombre."},
{chapter:"ASISTENCIA",title:"Golli: tu asistente de Geometry Dash",subtitle:"Pregunta, aprende y consulta novedades",symbol:"G",color:"#9d8dff",body:"Golli es una asistente virtual especializada en Geometry Dash. Puede explicar triggers, ayudarte a diseñar niveles, orientar sobre decoración y editor, y buscar novedades recientes cuando una respuesta necesite información actual.",detail:"Golli puede equivocarse y no controla tu juego ni puede editar niveles por ti. En preguntas actuales mostrará fuentes; si no puede confirmar algo, debe decírtelo. Necesitas iniciar sesión y hay un límite diario para controlar el coste del servicio.",example:"Pulsa el botón Golli de la esquina inferior derecha y pregúntale, por ejemplo, cómo sincronizar un drop o cómo organizar un layout."},
{chapter:"LISTO PARA CREAR",title:"Tu primera ruta por Gollab-D",subtitle:"Un comienzo sencillo para aprovecharlo todo",symbol:"➜",color:"#6ef0d4",body:"Ya conoces las áreas principales. Para empezar, completa tu perfil, explora creadores, sigue a personas cuyo trabajo te interese, revisa proyectos y participa en una conversación. Cuando tengas una idea, publícala con suficiente contexto para que otros puedan sumarse.",detail:"No necesitas dominar todas las herramientas hoy. Puedes volver a esta guía cuando quieras y consultar cada sección mientras utilizas la plataforma. El tutorial se actualizará junto con las nuevas funciones de Gollab-D.",example:"Una buena primera misión personal: descubre tres creadores, encuentra un proyecto interesante y comparte una publicación que pueda ayudar a tu futuro equipo."}
];;
const lessonTargets={
 "Bienvenido a Gollab-D":{selector:".logo-home, .topbar"},
 "Conoce la navegación":{selector:".sidebar"},
 "Inicio: tu punto de partida":{selector:"#home .hero"},
 "El feed y las publicaciones":{selector:"#home .feed"},
 "Explorar: encuentra lo que buscas":{selector:"#explore .sectionhead"},
 "Creadores: encuentra a tu equipo":{selector:"#creatorFilter"},
 "Perfiles y seguimiento":{selector:"#creatorList .creator-card, #creatorList, #creatorFilter"},
 "Proyectos: convierte una idea en equipo":{selector:"#projects .sectionhead"},
 "Solicitudes, invitaciones y equipos":{selector:"#projectList, #projectFilterStatus"},
 "Mensajes privados":{selector:"#gdDmList, #gdDmThread, #messages .sectionhead"},
 "Compartir publicaciones en chats":{selector:"#gdDmThread, #gdDmList, #messages .sectionhead"},
 "Grupos: una sala para tu equipo":{selector:"#gd21GroupList, #groups .sectionhead"},
 "Notificaciones":{selector:"#gdNotifContent, #gdNotificationCenter"},
 "Colección e inventario":{selector:"#collection .sectionhead"},
 "La tienda y las vistas previas":{selector:"#gd21ShopSearch, #shop .sectionhead"},
 "GD Orbs: la moneda de la comunidad":{selector:"#gd21RewardBalance, #rewards .sectionhead"},
 "Misiones diarias y semanales":{selector:"#gd21Missions"},
 "Experiencia, niveles y logros":{selector:"#gd21Achievements"},
 "Biblioteca y archivos":{selector:"#gd21LibraryForm, #gd21LibraryList"},
 "Privacidad, respeto y seguridad":{selector:"#gdDmSafetyStatus, #gdDmBlock, #gdDmReport, #profileContent"},
 "Misiones con premios especiales":{selector:"#gd21Missions .gd24-mission-reward, #gd21Missions"},
 "Personalización visible en perfiles":{selector:"#creatorList .creator-card, #creatorList"},
 "Golli: tu asistente de Geometry Dash":{selector:"#golliLauncher"},
 "Tu primera ruta por Gollab-D":{selector:"#gd23TutorialButton"}
};

let index=0,guideRoot=null,guideSvg=null,guideCard=null,guideTarget=null,guideRaf=0,guideObserver=null;

const $=id=>document.getElementById(id);
const overlay=$("gdTutorial");
function setSeen(){try{localStorage.setItem(KEY,"1");}catch(_){}}
function show(){overlay.classList.add("show");overlay.classList.remove("guided");overlay.setAttribute("aria-hidden","false");document.body.classList.add("gd23-tutorial-open");}
function removeGuide(){
 if(guideObserver){guideObserver.disconnect();guideObserver=null;}
 if(guideRaf){cancelAnimationFrame(guideRaf);guideRaf=0;}
 if(guideRoot){guideRoot.remove();guideRoot=null;guideSvg=null;guideCard=null;}
 guideTarget=null;document.body.classList.remove("gd23-guided-open");
}
function close(){removeGuide();overlay.classList.remove("show","guided");overlay.setAttribute("aria-hidden","true");document.body.classList.remove("gd23-tutorial-open");setSeen();}
function ensureGuide(){
 if(guideRoot)return;
 guideRoot=document.createElement("div");guideRoot.className="gd23-guide-root";guideRoot.id="gd23GuideRoot";
 guideRoot.innerHTML='<svg class="gd23-guide-svg" aria-hidden="true" preserveAspectRatio="none"><defs><mask id="gd23SpotMask" maskUnits="userSpaceOnUse"><rect id="gd23MaskFull" x="0" y="0" width="0" height="0" fill="white"></rect><rect id="gd23MaskHole" x="0" y="0" width="0" height="0" rx="14" fill="black"></rect></mask><marker id="gd23ArrowHead" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="none" stroke="#79f0dc" stroke-width="1.8"></path></marker></defs><rect id="gd23DimRect" x="0" y="0" width="0" height="0" fill="rgba(3,8,18,.78)" mask="url(#gd23SpotMask)"></rect><rect id="gd23SpotOutline" x="0" y="0" width="0" height="0" rx="14" fill="none" stroke="#79f0dc" stroke-width="3"></rect><path id="gd23ArrowPath" d="" fill="none" stroke="#79f0dc" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 7" marker-end="url(#gd23ArrowHead)"></path></svg><section class="gd23-guide-card" role="dialog" aria-modal="false" aria-live="polite"><div class="gd23-guide-top"><span class="gd23-guide-kicker" id="gd23GuideChapter"></span><button type="button" class="gd23-guide-close" data-gd23-action="close" aria-label="Cerrar tutorial">×</button></div><div class="gd23-guide-count" id="gd23GuideCount"></div><h2 id="gd23GuideTitle"></h2><p id="gd23GuideBody"></p><div class="gd23-guide-detail" id="gd23GuideDetail"></div><div class="gd23-guide-example" id="gd23GuideExample"></div><div class="gd23-guide-actions"><button type="button" class="gd23-btn" data-gd23-action="prev">← Atrás</button><button type="button" class="gd23-btn" data-gd23-action="skip">Salir</button><button type="button" class="gd23-btn primary" data-gd23-action="next">Continuar →</button></div></section>';
 document.body.appendChild(guideRoot);
 guideSvg=guideRoot.querySelector("svg");guideCard=guideRoot.querySelector(".gd23-guide-card");
 if(typeof ResizeObserver!=="undefined"){
  guideObserver=new ResizeObserver(scheduleGuidePosition);
  guideObserver.observe(guideCard);
 }
 guideRoot.addEventListener("click",event=>{
  const action=event.target.closest("[data-gd23-action]")?.dataset.gd23Action;
  if(action==="close"||action==="skip")close();
  if(action==="prev")previous();
  if(action==="next")next();
 });
 window.addEventListener("resize",scheduleGuidePosition,{passive:true});
 window.addEventListener("scroll",scheduleGuidePosition,{passive:true,capture:true});
 window.addEventListener("orientationchange",scheduleGuidePosition,{passive:true});
}
function findLessonTarget(item){
 const selector=lessonTargets[item.title]?.selector||".sidebar";
 const candidates=selector.split(",").map(s=>s.trim());
 for(const candidate of candidates){
  const node=document.querySelector(candidate);
  if(node)return node;
 }
 return document.querySelector(".sidebar")||document.querySelector(".topbar");
}
function scheduleGuidePosition(){
 if(guideRaf)return;
 guideRaf=requestAnimationFrame(()=>{
  guideRaf=0;
  positionGuide();
 });
}
function positionGuide(){
 if(!guideRoot||!guideTarget||guideRoot.hidden||!guideTarget.isConnected)return;
 const rect=guideTarget.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight;
 if(!vw||!vh)return;
 const pad=10;
 const x=Math.max(6,Math.min(vw-12,rect.left-pad));
 const y=Math.max(6,Math.min(vh-12,rect.top-pad));
 const w=Math.max(12,Math.min(vw-12-x,rect.width+pad*2));
 const h=Math.max(12,Math.min(vh-12-y,rect.height+pad*2));
 guideSvg.setAttribute("viewBox","0 0 "+vw+" "+vh);
 guideSvg.setAttribute("width",vw);guideSvg.setAttribute("height",vh);
 const full=guideSvg.querySelector("#gd23MaskFull"),hole=guideSvg.querySelector("#gd23MaskHole"),dim=guideSvg.querySelector("#gd23DimRect"),outline=guideSvg.querySelector("#gd23SpotOutline");
 full.setAttribute("width",vw);full.setAttribute("height",vh);
 hole.setAttribute("x",x);hole.setAttribute("y",y);hole.setAttribute("width",w);hole.setAttribute("height",h);
 dim.setAttribute("width",vw);dim.setAttribute("height",vh);
 outline.setAttribute("x",x);outline.setAttribute("y",y);outline.setAttribute("width",w);outline.setAttribute("height",h);
 const cardRect=guideCard.getBoundingClientRect();
 const gap=22;
 let left=Math.max(12,Math.min(vw-cardRect.width-12,rect.left+rect.width/2-cardRect.width/2));
 let top;
 if(rect.bottom+cardRect.height+gap<vh)top=rect.bottom+gap;
 else if(rect.top-cardRect.height-gap>8)top=rect.top-cardRect.height-gap;
 else{
  top=Math.max(12,Math.min(vh-cardRect.height-12,rect.bottom+gap));
  if(top+cardRect.height>vh-8)top=Math.max(8,rect.top-cardRect.height-gap);
 }
 guideCard.style.left=Math.round(left)+"px";
 guideCard.style.top=Math.round(top)+"px";
 const cr=guideCard.getBoundingClientRect();
 const tx=Math.max(x,Math.min(x+w,x+w/2)),ty=Math.max(y,Math.min(y+h,y+h/2));
 const sx=Math.max(cr.left+16,Math.min(tx,cr.right-16));
 const sy=ty>cr.bottom?cr.bottom:ty<cr.top?cr.top:(cr.top+cr.height/2);
 const ex=tx,ey=ty;
 const dx=ex-sx,dy=ey-sy;
 const bend=Math.max(-42,Math.min(42,dx*.12));
 const path="M "+sx.toFixed(1)+" "+sy.toFixed(1)+" C "+(sx+bend).toFixed(1)+" "+(sy+dy*.28).toFixed(1)+", "+(ex-bend).toFixed(1)+" "+(ey-dy*.28).toFixed(1)+", "+ex.toFixed(1)+" "+ey.toFixed(1);
 guideSvg.querySelector("#gd23ArrowPath").setAttribute("d",path);
}
function showGuidedStep(item){
 ensureGuide();overlay.classList.remove("show");overlay.classList.add("guided");overlay.setAttribute("aria-hidden","true");document.body.classList.remove("gd23-tutorial-open");document.body.classList.add("gd23-guided-open");
 guideRoot.hidden=false;guideRoot.querySelector("#gd23GuideChapter").textContent=item.chapter;
 guideRoot.querySelector("#gd23GuideCount").textContent="ETAPA "+String(index+1).padStart(2,"0")+" / "+String(lessons.length).padStart(2,"0");
 guideRoot.querySelector("#gd23GuideTitle").textContent=item.title;
 guideRoot.querySelector("#gd23GuideBody").textContent=item.body;
 guideRoot.querySelector("#gd23GuideDetail").textContent=item.detail;
 guideRoot.querySelector("#gd23GuideExample").textContent=item.example;
 guideRoot.querySelector('[data-gd23-action="prev"]').disabled=index===0;
 guideRoot.querySelector('[data-gd23-action="next"]').textContent=index===lessons.length-1?"Finalizar recorrido":"Continuar →";
 let target=findLessonTarget(item);const page=target?.closest(".page");
 if(page&&!page.classList.contains("active")&&typeof window.go==="function")window.go(page.id);
 if(!target?.getClientRects().length)target=document.querySelector(".sidebar")||document.querySelector(".topbar");
 guideTarget=target;
 if(guideObserver){guideObserver.disconnect();if(guideTarget)guideObserver.observe(guideTarget);guideObserver.observe(guideCard);}
 if(guideTarget)guideTarget.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center",inline:"nearest"});
 scheduleGuidePosition();
 setTimeout(scheduleGuidePosition,180);
 setTimeout(scheduleGuidePosition,420);
 setTimeout(scheduleGuidePosition,760);
}
function render(){
 const item=lessons[index];overlay.style.setProperty("--tut-accent",item.color);
 $("gd23Welcome").hidden=true;$("gd23Lesson").hidden=false;$("gd23Finish").hidden=true;
 $("gd23Chapter").textContent=item.chapter;$("gd23Symbol").textContent=item.symbol;
 $("gd23Title").textContent=item.title;$("gd23Subtitle").textContent=item.subtitle;
 $("gd23Body").textContent=item.body;$("gd23Detail").textContent=item.detail;$("gd23Example").textContent=item.example;
 $("gd23Counter").textContent="ETAPA "+String(index+1).padStart(2,"0")+" / "+String(lessons.length).padStart(2,"0");
 $("gd23Progress").style.width=((index+1)/lessons.length*100)+"%";
 $("gd23Prev").disabled=index===0;$("gd23Next").textContent=index===lessons.length-1?"Finalizar recorrido":"Continuar →";
 $("gd23Window").scrollTop=0;showGuidedStep(item);
}
function start(){index=0;render();}
function finish(){
 setSeen();removeGuide();overlay.classList.remove("guided");$("gd23Welcome").hidden=true;$("gd23Lesson").hidden=true;$("gd23Finish").hidden=false;show();
 $("gd23Window").scrollTop=0;
}
function next(){if(index<lessons.length-1){index++;render();}else finish();}
function previous(){if(index>0){index--;render();}}
function enter(){
 close();
 if(typeof window.showAuth==="function")window.showAuth();
 else if(typeof window.go==="function")window.go("auth");
}
// Delegación global: los botones siguen funcionando aunque otros módulos
// se carguen antes/después o el contenido se vuelva a montar.
document.addEventListener("click",event=>{
 const control=event.target.closest("#gd23Start,#gd23Skip,#gd23Prev,#gd23Next,#gd23SkipLesson,#gd23Restart,#gd23Login,#gd23Explore,#gd23FinishLogin,#gd23FinishExplore,#gd23Close,#gd23TutorialButton,#gd23SidebarButton");
 if(!control)return;
 switch(control.id){
  case "gd23Start": case "gd23Restart": start(); break;
  case "gd23Skip": case "gd23SkipLesson": case "gd23Close": close(); break;
  case "gd23Prev": previous(); break;
  case "gd23Next": next(); break;
  case "gd23Login": case "gd23FinishLogin": enter(); break;
  case "gd23Explore": case "gd23FinishExplore": close(); window.go?.("home"); break;
  case "gd23TutorialButton": case "gd23SidebarButton": start(); break;
 }
});
if(overlay)overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&(overlay?.classList.contains("show")||guideRoot))close();});
function init(){
 if(!overlay||!$("gd23Welcome")||!$("gd23Lesson")||!$("gd23Finish"))return;
 let seen=false;try{seen=localStorage.getItem(KEY)==="1";}catch(_){}
 if(!seen){$("gd23Welcome").hidden=true;$("gd23Lesson").hidden=false;$("gd23Finish").hidden=true;start();}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
window.gdTutorialStart=start;window.gdTutorialFinish=close;window.gdTutorialRestart=start;
window.gdTutorialLessons=lessons;
})();