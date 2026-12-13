/* ===== EDITA AQUÍ: cada objeto es un logro. cat crea los filtros automáticamente ===== */
const LOGROS=[
 {cat:'Robótica',medal:'🤖',title:'World Robot Olympiad',place:'Nacional e internacional',color:'#FF5A36',info:[['Año','[AGREGAR]'],['Categoría','[AGREGAR]'],['Resultado','[AGREGAR]']]},
 {cat:'Debate',medal:'🌐',title:'Tecmun',place:'Participación destacada',color:'#9AA4FF',info:[['Año','[AGREGAR]'],['Rol','[AGREGAR]'],['Detalle','[AGREGAR]']]},
 {cat:'Ciencia',medal:'🥈',title:'Expociencias Bosnia y Herzegovina',place:'2.º lugar',color:'#FFD23F',info:[['Año','[AGREGAR]'],['Proyecto','Limpieza de un río en Los Remedios y círculos agroforestales autosostenibles'],['Después','Lo retomé en la carrera']]},
 {cat:'Ciencia',medal:'🌱',title:'BOSEPO · Proyecto social',place:'1.º nacional · 2.º internacional',color:'#B8E986',info:[['Año','2019'],['Contexto','Proyecto social de impacto en la comunidad, desarrollado en secundaria'],['Además','Participé en la iniciativa ambiental «Enchúlame el Río»']]},
 {cat:'Economía',medal:'🏛️',title:'Premio Contacto Banxico 2024',place:'Mención honorífica · Video/Cápsula Animada',color:'#7CE0B0',info:[['Fecha','Diciembre 2024'],['Categoría','Video / Cápsula Animada'],['Trabajo','Cápsula animada sobre los Ejes Fundamentales del Banco de México, con un equipo multidisciplinario del Tec CEM']]},
 {cat:'Liderazgo',medal:'📣',title:'Director de Comunicaciones, SELEC',place:'Grupo estudiantil de economía · Tec Estado de México',color:'#FFA8C5',info:[['Periodo','2026–2027'],['Rol','Director de comunicaciones'],['Detalle','[AGREGAR]']]}
];
const $=s=>document.querySelector(s),root=document.documentElement;
function el(t,a={},...k){const n=document.createElement(t);for(const[x,v]of Object.entries(a)){if(x==='class')n.className=v;else if(x==='text')n.textContent=v;else if(x.startsWith('on'))n.addEventListener(x.slice(2),v);else if(v!=null)n.setAttribute(x,v)}k.flat().forEach(c=>c!=null&&n.append(c));return n}
const dlg=$('#lb');
function open(i){$('#lbb').replaceChildren(el('p',{class:'k',text:i.cat+' · '+i.place}),el('h3',{id:'lbt',text:i.title}),el('dl',{},i.info.flatMap(([a,b])=>[el('dt',{text:a}),el('dd',{text:b})])));document.body.classList.add('lock');dlg.showModal()}
dlg.addEventListener('close',()=>document.body.classList.remove('lock'));dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});$('#lbx').onclick=()=>dlg.close();
let cur='Todos';const cats=['Todos',...new Set(LOGROS.map(l=>l.cat))];
const chips=cats.map(c=>el('button',{type:'button',class:'chip','data-c':c,'aria-pressed':'false',text:c,onclick:()=>{cur=c;draw()}}));$('#chips').append(...chips);
function draw(){const L=cur==='Todos'?LOGROS:LOGROS.filter(l=>l.cat===cur);
 $('#rail').replaceChildren(...L.map(l=>el('article',{class:'slide',style:'background:'+l.color},el('div',{},el('div',{class:'medal','aria-hidden':'true',text:l.medal}),el('p',{class:'k',text:l.cat}),el('h3',{text:l.title}),el('p',{text:l.place})),el('button',{type:'button','aria-label':'Ver detalle: '+l.title,text:'Ver detalle',onclick:()=>open(l)}))));
 $('#st').textContent='Mostrando '+L.length+(L.length===1?' logro':' logros');chips.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.c===cur)))}
draw();
/* stickers arrastrables */
document.querySelectorAll('.st').forEach(s=>{let ox,oy,d=false;s.addEventListener('pointerdown',e=>{d=true;const r=s.getBoundingClientRect();ox=e.clientX-r.left;oy=e.clientY-r.top;s.setPointerCapture(e.pointerId)});
 s.addEventListener('pointermove',e=>{if(!d)return;const p=s.offsetParent.getBoundingClientRect();s.style.left=(e.clientX-p.left-ox)+'px';s.style.top=(e.clientY-p.top-oy)+'px'});
 s.addEventListener('pointerup',()=>d=false);
 s.addEventListener('keydown',e=>{const m={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[e.key];if(!m)return;e.preventDefault();s.style.left=(s.offsetLeft+m[0])+'px';s.style.top=(s.offsetTop+m[1])+'px'})});
/* menú activo */
const links=[...document.querySelectorAll('nav.top a')];
if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.getAttribute('href')==='#'+e.target.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}),{rootMargin:'-45% 0px -50% 0px'});links.forEach(a=>{const s=$(a.getAttribute('href'));s&&io.observe(s)})}
/* tema */
const tg=$('#tg');function th(t,sv){root.setAttribute('data-theme',t);tg.setAttribute('aria-pressed',String(t==='dark'));tg.setAttribute('aria-label',t==='dark'?'Cambiar a modo claro':'Cambiar a modo oscuro');if(sv){try{localStorage.setItem('theme',t)}catch(e){}}}
th(root.getAttribute('data-theme'),false);tg.onclick=()=>th(root.getAttribute('data-theme')==='dark'?'light':'dark',true);
