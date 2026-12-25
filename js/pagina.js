/* Todo lo que no es el mundo 3D: menú, noche, Inteligencia Económica, logros, río y contacto. */
import { LOGROS } from './datos.js';
const $ = s => document.querySelector(s), raiz = document.documentElement;
const el = (t, a = {}, ...h) => { const n = document.createElement(t); for (const k in a) k === 'text' ? n.textContent = a[k] : n.setAttribute(k, a[k]); n.append(...h); return n; };

/* día y noche */
const tg = $('#tg');
function tema(t, guarda) { raiz.dataset.theme = t; tg.setAttribute('aria-pressed', String(t === 'dark')); tg.setAttribute('aria-label', t === 'dark' ? 'Cambiar a día' : 'Cambiar a noche'); if (guarda) try { localStorage.setItem('theme', t); } catch (e) {} }
tema(raiz.dataset.theme === 'dark' ? 'dark' : 'light'); tg.onclick = () => tema(raiz.dataset.theme === 'dark' ? 'light' : 'dark', true);

/* menú: marca la sección que se ve */
const ligas = [...document.querySelectorAll('.ligas a')], caja = $('.ligas');
const ojo = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; ligas.forEach(a => { const si = a.hash === '#' + e.target.id; si ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (si) caja.scrollTo({ left: a.offsetLeft - caja.offsetLeft - 40, behavior: 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' });
ligas.forEach(a => ojo.observe($(a.hash))); ojo.observe($('#inicio'));

/* logros */
$('#lista').append(...LOGROS.map((l, i) => {
  const b = el('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'lg' + i }, el('b', { text: l.titulo }), el('span', { text: l.premio }));
  const d = el('div', { id: 'lg' + i }, el('dl', {}, ...l.info.map(([a, c]) => el('div', { style: 'display:block' }, el('dt', { text: a }), el('dd', { text: c })))));
  const r = el('article', { class: 'lg', style: '--c:' + l.color }, b, d);
  b.onclick = () => { const v = r.classList.toggle('ab'); b.setAttribute('aria-expanded', String(v)); }; if (!i) b.click(); return r;
}));

/* Inteligencia Económica: los puntos sueltos se ordenan en la curva */
{
  const cv = $('#curva'), g = cv.getContext('2d'), r = $('#ordena'), lee = $('#lee'), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const seg = [[.03, .84, .2, .84, .28, .4, .44, .4], [.44, .4, .55, .4, .57, .54, .68, .54], [.68, .54, .82, .54, .87, .34, .95, .15]], T = [];
  seg.forEach(c => { for (let i = 0; i < 60; i++) { const t = i / 60, u = 1 - t; T.push([0, 1].map(k => u * u * u * c[k] + 3 * u * u * t * c[k + 2] + 3 * u * t * t * c[k + 4] + t * t * t * c[k + 6])); } }); T.push([.95, .15]);
  let s = 23; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
  const P = Array.from({ length: innerWidth < 700 ? 110 : 230 }, () => ({ x: az(), y: .03 + az() * .94, k: az(), r: 1.6 + az() * 3.6, f: az() * 6.28, ox: 0, oy: 0 }));
  const F = ['Ventas', 'Compras', 'Inventario', 'Gastos', 'Nómina'], D = ['Cada punto es un registro suelto. Así llegan: en Excel, en tickets y en libretas.', 'Con las ventas ya se ve qué se vende y a qué hora.', 'Con las compras aparece a quién se le compra y cuánto.', 'Con el inventario se sabe qué falta reponer.', 'Con los gastos se ve en qué se va el dinero.', 'Las cinco fuentes cuentan la misma historia. Ahora sí se puede decidir.'];
  let W = 1, H = 1, v = 0, m = null, vis = false, ult = -1; const sv = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const mide = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (quieto) pinta(0); };
  function pon() { const n = +r.value; r.style.setProperty('--p', n + '%'); const i = n >= 97 ? 5 : Math.floor(n / 20); if (i !== ult) { ult = i; lee.textContent = D[i]; } if (quieto) { v = n / 100; pinta(0); } }
  function pinta(t) {
    const q = +r.value / 100; v += (q - v) * (quieto ? 1 : .12); g.clearRect(0, 0, W, H); const an = Math.max(9, W * .014); g.lineCap = g.lineJoin = 'round';
    const traza = (h, c) => { g.strokeStyle = c; g.lineWidth = an; g.beginPath(); for (let i = 0; i <= h; i++) g[i ? 'lineTo' : 'moveTo'](T[i][0] * W, T[i][1] * H); g.stroke(); };
    traza(180, '#1d2f3f'); const h = Math.round(v * 180); if (h > 0) traza(h, '#17b8a6');
    g.fillStyle = '#ecdfc8'; P.forEach(p => { const e = sv((v * 1.25 - p.k) / .2), c = T[Math.round(p.k * 180)]; if (e >= 1) return; let x = (p.x + (c[0] - p.x) * e) * W, y = (p.y + (c[1] - p.y) * e) * H; if (!quieto) { x += Math.sin(t / 900 + p.f) * 5 * (1 - e); y += Math.cos(t / 1100 + p.f) * 5 * (1 - e); } let rx = 0, ry = 0; if (m) { const dx = x - m[0], dy = y - m[1], d = Math.hypot(dx, dy) || 1; if (d < 110) { rx = dx / d * (110 - d) * .5; ry = dy / d * (110 - d) * .5; } } p.ox += (rx - p.ox) * .15; p.oy += (ry - p.oy) * .15; g.beginPath(); g.arc(x + p.ox, y + p.oy, p.r * (1 - e * .4), 0, 7); g.fill(); });
    g.font = `750 ${W < 600 ? 14 : 18}px Archivo, sans-serif`; g.textAlign = 'center'; F.forEach((f, i) => { const p = T[Math.round((i + .5) * 34)], on = v >= (i + .8) / 5; g.fillStyle = on ? '#fff' : '#a9bac8'; g.fillText(f, Math.max(36, p[0] * W), p[1] * H + (i === 1 ? -an * 1.8 : an * 1.4 + 18)); });
    const f = T[180], R = an * 1.7 + (v > .97 && !quieto ? Math.sin(t / 260) * 2.5 : 0); g.fillStyle = v > .97 ? '#e6a84d' : '#33475a'; g.beginPath(); g.arc(f[0] * W, f[1] * H, R, 0, 7); g.fill();
  }
  const ciclo = t => { if (!vis || quieto) return; pinta(t); requestAnimationFrame(ciclo); };
  r.addEventListener('input', pon); pon(); cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); m = [e.clientX - b.left, e.clientY - b.top]; }); ['pointerleave', 'pointercancel'].forEach(n => cv.addEventListener(n, () => m = null));
  const ro = new ResizeObserver(mide); ro.observe(cv); const io = new IntersectionObserver(e => { const a = vis; vis = e[0].isIntersecting; if (vis && !a) requestAnimationFrame(ciclo); }); io.observe(cv);
}

/* el río: cada pieza de basura que se recoge siembra un árbol */
{
  const sv = $('#escena'), n = $('#rioN'), otra = $('#rioR'), lata = '<rect x="-13" y="-22" width="26" height="44" rx="5" fill="#FF5A36"/><rect x="-13" y="-7" width="26" height="13" fill="#fff"/><rect x="-10" y="-25" width="20" height="5" rx="2" fill="#d7d7e6"/>', bot = '<path d="M-11 26V-6c0-9 6-9 6-17H5c0 8 6 8 6 17v32z" fill="#e8f2ff" stroke="#0B0B1F" stroke-width="3"/><rect x="-7" y="-33" width="14" height="10" rx="2" fill="#2433F5"/><rect x="-11" y="0" width="22" height="13" fill="#2433F5"/>', llanta = '<circle r="27" fill="#0B0B1F"/><circle r="12" fill="#8d8a62"/>', bolsa = '<path d="M-24 22c-6-20 4-30 14-34l-6-14 14 7 14-7-5 14c12 5 20 16 13 34z" fill="#fff" stroke="#0B0B1F" stroke-width="3"/>';
  const B = [[372, 268, lata, 'lata'], [455, 208, llanta, 'llanta'], [560, 268, bot, 'botella'], [668, 212, bolsa, 'bolsa'], [752, 262, lata, 'lata'], [826, 208, bot, 'botella']], A = [[250, 118], [400, 88], [560, 112], [330, 436], [520, 446], [700, 436], [720, 92], [870, 120], [880, 442], [150, 440], [1040, 430], [1010, 100]];
  const arbol = ([x, y], i) => `<g class="a" transform-origin="${x} ${y}"><ellipse cx="${x + 8}" cy="${y}" rx="38" ry="9" fill="#1f8a4e" opacity=".45"/><path d="M${x - 5} ${y}v-34h10v34z" fill="#7a4a2e"/><circle cx="${x}" cy="${y - 52}" r="33" fill="${i % 2 ? '#1f8a4e' : '#2fae66'}"/><circle cx="${x - 10}" cy="${y - 62}" r="16" fill="${i % 2 ? '#2fae66' : '#7be0a3'}"/></g>`;
  sv.innerHTML = '<path id="agua" d="M-10 170C200 120 330 200 560 170S960 130 1210 180V310C1000 350 800 270 580 310S180 270-10 320z"/><path class="ola" d="M90 230q20-14 40 0t40 0M610 246q20-14 40 0t40 0M985 236q20-14 40 0t40 0M385 290q18-12 36 0t36 0"/>' + A.map(arbol).join('') + B.map(b => `<g transform="translate(${b[0]} ${b[1]})"><g class="b" tabindex="0" role="button" aria-label="Recoger ${b[3]}"><circle class="t" r="46" fill="transparent"/><g transform="rotate(${b[0] % 50 - 25})">${b[2]}</g></g></g>`).join('');
  const bs = [...sv.querySelectorAll('.b')], as = [...sv.querySelectorAll('.a')], agua = $('#agua'), col = ['#8d8a62', '#83957a', '#76a294', '#69afae', '#5cbccb', '#4fc6e6', '#3fd0ff']; let c = 0;
  const toma = b => { if (b.classList.contains('ya')) return; b.classList.add('ya'); b.setAttribute('tabindex', '-1'); as[c * 2].classList.add('ya'); as[c * 2 + 1].classList.add('ya'); c++; agua.style.fill = col[c]; const f = c === B.length; n.textContent = f ? 'Río limpio y doce árboles nuevos. Esa era la idea.' : `Llevas ${c} de ${B.length}. Cada pieza siembra dos árboles.`; otra.hidden = !f; };
  bs.forEach(b => { b.addEventListener('click', () => toma(b)); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toma(b); } }); });
  otra.onclick = () => { c = 0; bs.forEach(b => { b.classList.remove('ya'); b.setAttribute('tabindex', '0'); }); as.forEach(a => a.classList.remove('ya')); agua.style.fill = ''; n.textContent = 'Toca la basura para limpiar el río.'; otra.hidden = true; };
}

/* contacto */
$('#copia').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText('hugonator.centeno@icloud.com'); b.textContent = 'Correo copiado'; } catch (x) { b.textContent = 'Mantén presionado el correo para copiarlo'; } setTimeout(() => b.textContent = 'Copiar correo', 2500); };
