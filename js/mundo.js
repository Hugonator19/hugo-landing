/* El mundo 3D: un robot sobre un tapete de competencia, siguiendo la línea por la vida de Hugo.
   Three.js dibuja, cannon-es hace la física. Los textos están en datos.js. */
import * as T from '../vendor/three.module.min.js';
import * as C from '../vendor/cannon-es.min.js';
import { LETRAS } from './letras.js';
import { ESTACIONES } from './datos.js';

const $ = s => document.querySelector(s);
const caja = $('#mundo'), lienzo = $('#lienzo');
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const K = { azul: 0x2433f5, azul2: 0x1a26c9, sol: 0xffd23f, coral: 0xff5a36, blanco: 0xffffff, tinta: 0x0b0b1f, marino: 0x111d29, turq: 0x17b8a6, ambar: 0xffb347, hueso: 0xf5ead2, verde: 0x2fae66, verde2: 0x1f8a4e, agua: 0x5ad1ff, piedra: 0xe9dfcb, rosa: 0xffa8c5, gris: 0x5a5f7a };

let motor;
try { motor = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { caja.classList.add('sin3d'); }
if (motor) iniciar();

async function iniciar() {
  try { await document.fonts.load('900 80px Archivo'); } catch (e) {}
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(36, 1, 1, 260);
  motor.shadowMap.enabled = true; motor.shadowMap.type = T.PCFSoftShadowMap;
  const cielo = new T.HemisphereLight(0xffffff, 0x8c95ff, 2.1), sol = new T.DirectionalLight(0xfff3dd, 2.6);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05;
  Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 120 });
  escena.add(cielo, sol, sol.target);

  const banderas = [], ojosArr = [];
  /* ---------- piezas ---------- */
  const mats = {}, mat = (c, o) => o ? new T.MeshLambertMaterial({ color: c, ...o }) : (mats[c] ||= new T.MeshLambertMaterial({ color: c }));
  function malla(geo, c, x, y, z, padre = escena, sombra = true) {
    const m = new T.Mesh(geo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m;
  }
  const cubo = (w, h, d, c, x, y, z, p) => malla(new T.BoxGeometry(w, h, d), c, x, y, z, p);
  const tubo = (r1, r2, h, c, x, y, z, p, n = 20) => malla(new T.CylinderGeometry(r1, r2, h, n), c, x, y, z, p);
  const bola = (r, c, x, y, z, p) => malla(new T.IcosahedronGeometry(r, 2), c, x, y, z, p);
  const grupo = (x, z) => { const g = new T.Group(); g.position.set(x, 0, z); escena.add(g); return g; };

  /* ---------- física ---------- */
  const fis = new C.World({ gravity: new C.Vec3(0, -28, 0) }); fis.allowSleep = true; fis.defaultContactMaterial.friction = .35; fis.defaultContactMaterial.restitution = .15;
  fis.solver.iterations = 8;
  const suelo = new C.Body({ mass: 0, shape: new C.Plane() }); suelo.quaternion.setFromEuler(-Math.PI / 2, 0, 0); fis.addBody(suelo);
  const sueltos = [];
  function fijo(w, h, d, x, y, z) { const b = new C.Body({ mass: 0, shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)) }); b.position.set(x, y, z); fis.addBody(b); }
  function suelto(m, w, h, d, masa) {
    const b = new C.Body({ mass: masa, shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)), sleepSpeedLimit: .35, sleepTimeLimit: .4, linearDamping: .12, angularDamping: .2 });
    b.position.copy(m.position); b.quaternion.copy(m.quaternion); fis.addBody(b); b.sleep();
    b.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 3) golpe(v); });
    const s = { m, b, p0: b.position.clone(), q0: b.quaternion.clone() }; sueltos.push(s); return s;
  }

  /* ---------- tapete ---------- */
  const matPiso = new T.MeshLambertMaterial({ color: K.azul }), piso = malla(new T.PlaneGeometry(420, 320), matPiso, 0, 0, 0, escena, false); piso.rotation.x = -Math.PI / 2;
  function calca(geo, c, x, z, y, op = 1) {
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c, transparent: op < 1, opacity: op, polygonOffset: true, polygonOffsetFactor: -y * 100, polygonOffsetUnits: -y * 100 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; escena.add(m); return m;
  }
  function redondo(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return new T.ShapeGeometry(s, 8); }
  function letrero(txt, alto, x, z, color = '#fff') {
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = '900 150px Archivo, "Arial Black", sans-serif';
    g.font = f; try { g.fontStretch = 'expanded'; } catch (e) {} c.width = Math.ceil(g.measureText(txt).width) + 24; c.height = 170;
    g.font = f; try { g.fontStretch = 'expanded'; } catch (e) {} g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(txt, 12, 92);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(alto * c.width / c.height, alto), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); m.renderOrder = 2; escena.add(m); return m;
  }

  /* la línea que sigue el robot */
  const ruta = new T.CatmullRomCurve3([[0, 8], [16, 8], [30, 8], [46, 8], [58, 6], [64, -4], [57, -14], [42, -16], [30, -15], [15, -14], [0, -14], [-15, -14], [-30, -15], [-45, -15], [-55, -8], [-52, 4], [-42, 8], [-30, 8], [-15, 8]].map(p => new T.Vector3(p[0], 0, p[1])), true);
  const N = 480, pts = ruta.getSpacedPoints(N).slice(0, N);
  { const v = [], ix = []; for (let i = 0; i <= N; i++) { const p = pts[i % N], q = pts[(i + 1) % N], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), nx = -dz / l * .55, nz = dx / l * .55; v.push(p.x + nx, .04, p.z + nz, p.x - nx, .04, p.z - nz); if (i < N) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: K.sol, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); escena.add(m); }

  /* ---------- letras HUGO ---------- */
  const vertical = innerWidth / innerHeight < .85, ALTO = vertical ? 5 : 5.4, esc = ALTO / 686, HONDO = 1.7;
  function geoLetra(l) {
    const p = new T.ShapePath(); let u;
    for (const [op, a] of LETRAS[l].d) {
      if (op === 'moveTo') { p.moveTo(...a[0]); u = a[0]; }
      else if (op === 'lineTo') { p.lineTo(...a[0]); u = a[0]; }
      else if (op === 'qCurveTo') { for (let i = 0; i < a.length - 1; i++) { const c = a[i], f = i === a.length - 2 ? a[i + 1] : [(c[0] + a[i + 1][0]) / 2, (c[1] + a[i + 1][1]) / 2]; p.quadraticCurveTo(...c, ...f); u = f; } }
    }
    const g = new T.ExtrudeGeometry(p.toShapes(), { depth: HONDO / esc, bevelEnabled: true, bevelSize: 9, bevelThickness: 9, bevelSegments: 2, curveSegments: 10 });
    g.scale(esc, esc, esc); g.center(); g.computeBoundingBox(); return g;
  }
  { const cols = [K.blanco, K.sol, K.blanco, K.coral], filas = vertical ? ['HU', 'GO'] : ['HUGO']; let n = 0;
    filas.forEach((f, r) => { const gs = [...f].map(geoLetra), an = gs.map(g => g.boundingBox.max.x * 2), tot = an.reduce((a, b) => a + b) + .45 * (f.length - 1); let x = -tot / 2;
      gs.forEach((g, i) => { const h = g.boundingBox.max.y * 2, m = malla(g, mat(cols[n], {}), x + an[i] / 2, h / 2 + .01 + (vertical && !r ? ALTO + .22 : 0), -1); m.userData.letra = true; suelto(m, an[i], h, HONDO, 3); x += an[i] + .45; n++; }); }); }

  /* ---------- estaciones ---------- */
  const PARADA = { robotica: [30, 8], escenario: [62, -2], banxico: [30, -15], ie: [0, -14], rio: [-30, -15], tractor: [-30, 8] };
  const est = ESTACIONES.map(e => ({ ...e, x: PARADA[e.id][0], z: PARADA[e.id][1], visto: false }));
  est.forEach(e => { let b = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < b) { b = d; e.i = i; } }); e.x = pts[e.i].x; e.z = pts[e.i].z;
    e.aro = calca(new T.RingGeometry(2.3, 2.75, 48), K.blanco, e.x, e.z, .05); });

  /* Robótica: mesa de competencia y bloques */
  calca(redondo(22, 12, 2), K.coral, 30, -1.5, .02); letrero('ROBÓTICA', 2.6, 30, 12.5);
  cubo(18, .5, 1, K.blanco, 30, .25, -6.6); fijo(18, 1, 1, 30, .5, -6.6);
  [21.5, 38.5].forEach(x => { cubo(1, 6, 1, K.tinta, x, 3, -6.6); fijo(1, 6, 1, x, 3, -6.6); });
  cubo(18, 2, .7, K.sol, 30, 6.4, -6.6);
  { const cs = [K.sol, K.blanco, K.agua, K.rosa]; let n = 0; const gb = new T.BoxGeometry(1.9, 1.5, 1.5), gt = new T.CylinderGeometry(.3, .3, .2, 14);
    for (const px of [-5.5, 0, 5.5]) for (let y = 0; y < 3; y++) for (let k = 0; k < 3 - y; k++) { const m = malla(gb, cs[n++ % 4], 30 + px + (k - (2 - y) / 2) * 1.95, .76 + y * 1.51, -2); [-.45, .45].forEach(a => [-.35, .35].forEach(b => malla(gt, m.material, a, .82, b, m))); suelto(m, 1.9, 1.5, 1.5, .5); } }

  /* Escenario: megáfono, atril y banderas */
  { const g = grupo(74, -6); calca(redondo(15, 20, 2), K.rosa, 74, -5, .02); letrero('ESCENARIO', 2.4, 66, 12);
    cubo(10, 1, 12, K.tinta, 1, .5, -1, g); fijo(10, 1, 12, 75, .5, -7); cubo(10.6, .3, 12.6, K.blanco, 1, .1, -1, g);
    const meg = new T.Group(); meg.position.set(1, 4.6, -2); meg.rotation.set(0, -.75, .22); g.add(meg);
    const cono = malla(new T.CylinderGeometry(2.7, .8, 5, 28, 1, true), mat(K.coral, { side: T.DoubleSide }), -2, 0, 0, meg); cono.rotation.z = Math.PI / 2;
    const cu = tubo(.8, .8, 1.8, K.blanco, 1.3, 0, 0, meg); cu.rotation.z = Math.PI / 2; malla(new T.TorusGeometry(2.7, .18, 10, 36), K.blanco, -4.5, 0, 0, meg).rotation.y = Math.PI / 2; cubo(.5, 1.6, .5, K.tinta, 1.2, -1.2, 0, meg);
    tubo(.25, .4, 3, K.blanco, 1.6, 2.4, -1.5, g); 
    [[-3.4, K.sol], [5.6, K.azul], [5.6, K.turq]].forEach(([x, c], i) => { const z = i === 1 ? -6 : i ? 3.6 : -6; tubo(.09, .09, 7, K.blanco, x, 4, z, g, 8); const b = cubo(2.4, 1.5, .08, c, x + 1.2, 6.6, z, g); b.userData.f = i; banderas.push(b); }); }

  /* Banxico: fachada y moneda */
  let moneda; { const g = grupo(30, -26); calca(redondo(24, 13, 2), K.sol, 30, -25.5, .02); letrero('BANXICO', 2.6, 30, -10.6);
    cubo(17, .7, 7, K.blanco, 0, .35, 0, g); cubo(16, .7, 6, K.piedra, 0, 1.05, 0, g); fijo(17, 9, 7, 30, 4.5, -26);
    cubo(13, 5.4, 3.6, K.piedra, 0, 4, -.8, g); cubo(2.2, 3.8, .2, K.tinta, 0, 3.3, 1.1, g);
    for (let i = 0; i < 6; i++) { tubo(.48, .56, 5, K.blanco, -6.25 + i * 2.5, 3.9, 2, g); cubo(1.4, .35, 1.4, K.blanco, -6.25 + i * 2.5, 6.5, 2, g); }
    cubo(15.4, 1.1, 5.6, K.blanco, 0, 7.2, 0, g);
    const s = new T.Shape(); s.moveTo(-8, 0); s.lineTo(8, 0); s.lineTo(0, 2.9); s.closePath(); const f = malla(new T.ExtrudeGeometry(s, { depth: 5.4, bevelEnabled: false }), K.piedra, 0, 7.75, -2.7, g); f.castShadow = true;
    moneda = new T.Group(); moneda.position.set(9.6, 2.6, 5.5); g.add(moneda); const oro = mat(0xffb400), d = tubo(2, 2, .45, oro, 0, 0, 0, moneda, 40); d.rotation.x = Math.PI / 2; malla(new T.TorusGeometry(1.75, .14, 8, 40), 0xffe08a, 0, 0, .22, moneda); malla(new T.TorusGeometry(1.75, .14, 8, 40), 0xffe08a, 0, 0, -.22, moneda);
    [-.34, .34].forEach(x => cubo(.16, 2, .62, 0xffe08a, x * .5, 0, 0, moneda)); const S = new T.CatmullRomCurve3([[.8, .7], [.1, 1], [-.7, .6], [0, 0], [.7, -.6], [-.1, -1], [-.8, -.7]].map(p => new T.Vector3(p[0], p[1], 0))); [.26, -.26].forEach((z, i) => { const t = malla(new T.TubeGeometry(S, 30, .15, 8), 0xffe08a, 0, 0, z, moneda); if (i) t.rotation.y = Math.PI; }); }

  /* Inteligencia Económica: el símbolo, con los datos que se ordenan */
  let puntos, foco, orden = 0; const datos = [], tmp = new T.Object3D(); {
    calca(redondo(28, 14, 2), K.marino, 0, -25, .02); letrero('MI PROYECTO', 2.4, 0, -9.7);
    const g = grupo(0, -27); cubo(21, 12, 1.6, K.marino, 0, 6.6, 0, g); cubo(23, .7, 4, 0x1a2a39, 0, .35, 0, g); fijo(23, 13, 4, 0, 6.5, -27);
    const c = new T.CatmullRomCurve3([[-8.6, 2.6], [-6, 3.6], [-3.4, 7.2], [-.8, 8.2], [1.6, 6.9], [4, 6.6], [6.2, 8.2], [8.2, 11]].map(p => new T.Vector3(p[0], p[1], 1.2)));
    malla(new T.TubeGeometry(c, 90, .42, 12), mat(K.turq, { emissive: K.turq, emissiveIntensity: .35 }), 0, 0, 0, g); bola(.42, mat(K.turq, { emissive: K.turq, emissiveIntensity: .35 }), -8.6, 2.6, 1.2, g);
    foco = bola(1.05, new T.MeshLambertMaterial({ color: 0x3a4a5a, emissive: K.ambar, emissiveIntensity: 0 }), 8.2, 11, 1.4, g);
    let s = 11; const az = () => (s = s * 16807 % 2147483647) / 2147483647; const n = 110; puntos = new T.InstancedMesh(new T.IcosahedronGeometry(.24, 1), mat(K.hueso), n); puntos.castShadow = true; puntos.frustumCulled = false; g.add(puntos);
    for (let i = 0; i < n; i++) { const p = c.getPoint(i / (n - 1)); datos.push({ a: [(az() - .5) * 27, .6 + az() * 13, 1.6 + az() * 8], b: [p.x, p.y, p.z + .42], e: .6 + az() * .9, f: az() * 6.28, d: az() * .4 }); } }

  /* El río: agua, puente de piedra, basura y árboles */
  const basura = [], arboles = []; let limpio = 0; {
    calca(redondo(32, 16, 2.5), K.verde, -33, -26, .02); calca(redondo(6, 16, .4), K.agua, -33, -26, .035); letrero('EL RÍO', 2.6, -30, -10.6);
    const s = new T.Shape(); s.moveTo(-6.5, 0); s.lineTo(-6.5, 1.6); s.quadraticCurveTo(0, 6.6, 6.5, 1.6); s.lineTo(6.5, 0); s.lineTo(3.6, 0); s.absarc(0, 0, 3.6, 0, Math.PI, false); s.lineTo(-6.5, 0);
    malla(new T.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false, curveSegments: 24 }), K.piedra, -33, 0, -32); fijo(3, 3, 2.4, -38, 1.5, -30.8); fijo(3, 3, 2.4, -28, 1.5, -30.8);
    [[-6.4, 1.2, 3.2], [6.4, 1.2, 3.2]].forEach(([x]) => { cubo(2.2, 4.6, 2.8, K.piedra, -33 + x, 2.3, -30.8); const t = malla(new T.ConeGeometry(1.9, 1.5, 4), K.coral, -33 + x, 5.3, -30.8); t.rotation.y = Math.PI / 4; });
    const lugares = [[-45, -28], [-42.5, -31], [-46.5, -31.5], [-22, -28], [-19.5, -31], [-24, -31.5], [-44, -22], [-21, -22.5]];
    lugares.forEach(([x, z], i) => { const g = grupo(x, z); tubo(.22, .32, 1.6, 0x8a5a3c, 0, .8, 0, g, 8); bola(1.35, i % 2 ? K.verde2 : 0x54c983, 0, 2.5, 0, g); bola(.95, i % 2 ? 0x54c983 : K.verde2, .7, 3.3, .2, g); g.scale.setScalar(i < 2 ? .9 : .001); g.userData.q = i < 2 ? .9 : .001; arboles.push(g); });
    [[-34, -20], [-32, -23], [-34.5, -26], [-31.8, -27.5], [-38.5, -21], [-27.5, -21]].forEach(([x, z], i) => { const g = grupo(x, z); if (i % 2) { tubo(.35, .35, .95, K.coral, 0, .5, 0, g, 12); tubo(.36, .36, .2, K.blanco, 0, .5, 0, g, 12); } else { tubo(.3, .38, 1, 0xd7e6ff, 0, .5, 0, g, 10); tubo(.14, .14, .35, K.tinta, 0, 1.15, 0, g, 8); } g.rotation.z = .9; g.position.y = .35; basura.push(g); }); }

  /* GoTrakto: tractocamión articulado con caja de carga */
  {
    const g = grupo(-31, -2.5); g.rotation.y = .5;
    calca(redondo(22, 12, 2), K.blanco, -30, -1.5, .02);
    letrero('GOTRAKTO', 2.6, -30, 12.5);

    /* Chasis y caja del semirremolque */
    cubo(10.2, .42, 3.15, K.tinta, 2.0, 1.55, 0, g);
    cubo(8.8, 4.05, 3.45, K.blanco, 2.55, 4.0, 0, g);
    cubo(8.85, .28, 3.5, K.coral, 2.55, 2.15, 0, g);
    cubo(8.85, .2, 3.5, K.coral, 2.55, 5.92, 0, g);
    /* Paneles y puertas traseras */
    cubo(.12, 3.7, 3.0, K.gris, 7.0, 4.0, 0, g);
    [-.72, 0, .72].forEach(z => cubo(.1, 3.35, .045, K.tinta, 7.08, 4.0, z, g));
    cubo(.14, .18, 3.0, K.sol, 7.1, 2.35, 0, g);

    /* Cabina del tractocamión */
    cubo(3.25, 2.7, 3.05, K.coral, -4.45, 2.65, 0, g);
    cubo(2.35, 1.8, 2.9, K.coral, -4.0, 4.85, 0, g);
    cubo(1.45, 1.12, 2.72, K.agua, -4.03, 4.92, 0, g);
    cubo(.16, 1.15, 2.8, K.tinta, -5.2, 4.9, 0, g);
    cubo(.2, .55, 2.75, K.blanco, -4.0, 5.82, 0, g);
    cubo(.25, .65, 2.8, K.sol, -2.78, 2.55, 0, g);
    cubo(.25, .55, 2.85, K.tinta, -6.12, 2.45, 0, g);
    cubo(.18, .35, 2.65, K.blanco, -6.23, 1.85, 0, g);

    /* Espejos laterales */
    [-1.75, 1.75].forEach(z => {
      tubo(.09, .09, .9, K.tinta, -4.45, 4.45, z, g, 10).rotation.x = Math.PI / 2;
      cubo(.18, .45, .16, K.tinta, -4.45, 4.55, z * 1.22, g);
    });

    /* Ejes y seis ruedas visibles por lado */
    [-4.0, -1.25, 4.35, 5.85].forEach((x, i) => {
      [-1.82, 1.82].forEach(z => {
        const r = i < 2 ? .82 : .88;
        const w = tubo(r, r, .58, K.tinta, x, r + .18, z, g, 28);
        w.rotation.x = Math.PI / 2;
        const h = tubo(r * .48, r * .48, .62, K.sol, x, r + .18, z, g, 20);
        h.rotation.x = Math.PI / 2;
      });
    });
    /* Quinta rueda y patas del remolque */
    cubo(1.0, .22, 1.15, K.gris, -1.45, 1.82, 0, g);
    [-.95, .95].forEach(z => cubo(.16, 1.0, .16, K.tinta, -1.0, .85, z, g));
    fijo(12.5, 6.4, 4.2, -31.1, 3.2, -2.5);
  }

  /* ---------- el robot ---------- */
  const rob = new T.Group(); escena.add(rob); const ruedas = [], cuerpoR = new T.Group(); rob.add(cuerpoR);
  cubo(1.7, .5, 2.2, K.gris, 0, .75, 0, cuerpoR); cubo(1.5, .95, 1.6, K.blanco, 0, 1.42, -.15, cuerpoR); cubo(1.52, .22, 1.62, K.sol, 0, 1.1, -.15, cuerpoR);
  const pant = cubo(1.05, .1, .8, K.tinta, 0, 1.92, -.3, cuerpoR); [-.24, .24].forEach(x => { const o = cubo(.16, .06, .3, mat(0x7cffd0, { emissive: 0x7cffd0, emissiveIntensity: .9 }), x, 1.96, -.3, cuerpoR); ojosArr.push(o); });
  cubo(1.35, .62, .4, K.coral, 0, 1.5, .85, cuerpoR); [-.34, .34].forEach(x => { const a = tubo(.27, .27, .25, K.blanco, x, 1.5, 1.08, cuerpoR); a.rotation.x = Math.PI / 2; const b = tubo(.15, .15, .28, K.tinta, x, 1.5, 1.1, cuerpoR); b.rotation.x = Math.PI / 2; });
  [-.72, .72].forEach(x => { cubo(.18, .22, 1, K.sol, x, .62, 1.45, cuerpoR); cubo(.42, .22, .18, K.sol, x * .82, .62, 1.95, cuerpoR); });
  tubo(.04, .04, 1, K.tinta, -.55, 2.4, -.75, cuerpoR, 6); const punta = bola(.14, mat(K.coral, { emissive: K.coral, emissiveIntensity: .6 }), -.55, 2.95, -.75, cuerpoR);
  [[-1.05, .3], [1.05, .3]].forEach(([x, z]) => { const r = new T.Group(); r.position.set(x, .62, z); rob.add(r); const a = tubo(.62, .62, .36, K.tinta, 0, 0, 0, r, 24); a.rotation.z = Math.PI / 2; const c = tubo(.36, .36, .4, K.sol, 0, 0, 0, r, 6); c.rotation.z = Math.PI / 2; ruedas.push(r); }); bola(.28, K.blanco, 0, .28, -.8, rob);
  const luz = new T.Mesh(new T.CircleGeometry(4.2, 24, Math.PI / 2 - .38, .76), new T.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false })); luz.rotation.set(-Math.PI / 2, 0, Math.PI); luz.position.set(0, .09, 1); luz.scale.setScalar(2); rob.add(luz);
  const cr = new C.Body({ mass: 9, shape: new C.Box(new C.Vec3(1.1, .8, 1.25)), allowSleep: false, linearDamping: 0 }); cr.angularFactor.set(0, 1, 0); cr.material = new C.Material({ friction: 0, restitution: 0 }); fis.addContactMaterial(new C.ContactMaterial(cr.material, suelo.material || (suelo.material = new C.Material()), { friction: 0, restitution: 0 })); fis.addBody(cr);
  let rumbo = Math.PI / 2; const INICIO = [vertical ? -4 : -8, 4.8]; function alInicio() { cr.position.set(INICIO[0], .81, INICIO[1]); cr.velocity.setZero(); rumbo = Math.PI / 2; cr.quaternion.setFromEuler(0, rumbo, 0); } alInicio();

  /* ---------- confeti ---------- */
  const nc = 160, conf = new T.InstancedMesh(new T.BoxGeometry(.3, .3, .06), new T.MeshBasicMaterial(), nc), pc = []; conf.frustumCulled = false; conf.visible = false; escena.add(conf);
  { const cs = [K.sol, K.coral, K.blanco, K.turq, K.rosa].map(c => new T.Color(c)); for (let i = 0; i < nc; i++) conf.setColorAt(i, cs[i % 5]); } let tc = 0;
  function fiesta() { if (quieto) return; tc = 4; conf.visible = true; pc.length = 0; for (let i = 0; i < nc; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 8; pc.push({ p: [cr.position.x, 2, cr.position.z], v: [Math.cos(a) * v, 12 + Math.random() * 12, Math.sin(a) * v], r: Math.random() * 6 }); } }

  /* ---------- sonido (apagado hasta que lo prendan) ---------- */
  let ac, zum, zg, son = false, ultG = 0;
  function sonido(v) { son = v; if (v && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); zum = ac.createOscillator(); zum.type = 'triangle'; zg = ac.createGain(); zg.gain.value = 0; zum.connect(zg).connect(ac.destination); zum.start(); } catch (e) { son = false; } } if (ac) son ? ac.resume() : ac.suspend(); }
  function nota(f, t, vol, tipo = 'square', a = 0) { if (!son || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + a; o.type = tipo; o.frequency.setValueAtTime(f, n); if (tipo === 'sine') o.frequency.exponentialRampToValueAtTime(45, n + t); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t); }
  function golpe(v) { const n = performance.now(); if (n - ultG < 70) return; ultG = n; nota(120 + Math.random() * 60, .16, Math.min(.3, v * .02), 'sine'); }

  /* ---------- interfaz ---------- */
  let jugando = false, meta = null, act = null, salto = 0; const tecla = {}, palanca = { on: false, x: 0, y: 0, id: null };
  const ficha = $('#ficha'), hudN = $('#hudN'), perilla = $('#perilla'), aviso = $('#aviso'); let tAviso;
  function avisa(t) { aviso.textContent = t; aviso.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => aviso.hidden = true, 2600); }
  function cuenta() { const n = est.filter(e => e.visto).length; hudN.textContent = n + ' de ' + est.length + ' paradas'; return n; } cuenta();
  function muestra(e) { act = e; if (!e) { ficha.hidden = true; return; } $('#fT').textContent = e.titulo; $('#fP').textContent = e.texto; const l = $('#fL'); l.hidden = !e.liga; if (e.liga) { l.href = e.liga[0]; l.textContent = e.liga[1] + ' ↗'; } ficha.classList.toggle('es-ie', e.id === 'ie'); ficha.hidden = false;
    if (!e.visto) { e.visto = true; e.aro.material.color.set(K.sol); nota(523, .12, .08); nota(784, .2, .08, 'square', .1); if (cuenta() === est.length) { fiesta(); avisa('Recorriste todo. Abajo están los detalles.'); } } }
  function juega(v) { jugando = v; document.body.classList.toggle('jugando', v); caja.classList.toggle('activo', v); $('#hud').hidden = !v; Object.keys(tecla).forEach(k => tecla[k] = 0); suelta();
    if (v) { meta = null; $('#salir').focus({ preventScroll: true }); avisa(matchMedia('(pointer:coarse)').matches ? 'Pon el dedo en la pantalla y arrastra para manejar' : 'Maneja con las flechas o W A S D. Espacio para saltar'); }
    else { muestra(null); meta = null; if (son) { sonido(false); $('#bSon').setAttribute('aria-pressed', 'false'); } alInicio(); acomoda(); $('#jugar').focus({ preventScroll: true }); } mide(); }
  function acomoda() { sueltos.forEach(({ b, p0, q0 }) => { b.position.copy(p0); b.quaternion.copy(q0); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep(); }); }
  function cerca() { let b = 1e9, j = 0; pts.forEach((p, i) => { const d = (p.x - cr.position.x) ** 2 + (p.z - cr.position.z) ** 2; if (d < b) { b = d; j = i; } }); return j; }
  function siguiente() { const j = cerca(); const f = est.filter(e => e !== act && !e.visto), L = f.length ? f : est.filter(e => e !== act); meta = L.map(e => ({ e, d: (e.i - j + N) % N })).sort((a, b) => a.d - b.d)[0].e; avisa('Siguiendo la línea: ' + meta.titulo); }
  $('#jugar').onclick = () => juega(true); $('#salir').onclick = () => juega(false); $('#bSig').onclick = siguiente; $('#bAco').onclick = () => { acomoda(); avisa('Todo en su lugar'); };
  $('#bSon').onclick = e => { sonido(!son); e.currentTarget.setAttribute('aria-pressed', String(son)); }; $('#bSal').onclick = () => salto = 1; $('#fX').onclick = () => { ficha.hidden = true; };
  $('#jugar').disabled = false;
  const mapa = { ArrowUp: 'n', KeyW: 'n', ArrowDown: 's', KeyS: 's', ArrowLeft: 'o', KeyA: 'o', ArrowRight: 'e', KeyD: 'e' };
  addEventListener('keydown', e => { if (!jugando) return; if (e.key === 'Escape') return juega(false); if (mapa[e.code]) { tecla[mapa[e.code]] = 1; meta = null; e.preventDefault(); } if (e.code === 'Space' && e.target.tagName !== 'BUTTON' || e.code === 'Space' && e.target.id === 'salir') { salto = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { if (mapa[e.code]) tecla[mapa[e.code]] = 0; }); addEventListener('blur', () => { Object.keys(tecla).forEach(k => tecla[k] = 0); suelta(); });
  /* sin jugar: tocar una letra la avienta */
  const rayo = new T.Raycaster(), v2 = new T.Vector2();
  lienzo.addEventListener('pointerdown', e => { const r = lienzo.getBoundingClientRect();
    if (jugando) { if (palanca.on) return; palanca.on = true; palanca.id = e.pointerId; palanca.cx = e.clientX; palanca.cy = e.clientY; palanca.x = palanca.y = 0; try { lienzo.setPointerCapture(e.pointerId); } catch (x) {} perilla.style.left = e.clientX + 'px'; perilla.style.top = e.clientY + 'px'; perilla.firstElementChild.style.transform = ''; perilla.hidden = false; meta = null; return; } });
  lienzo.addEventListener('click', e => { if (jugando) return; const r = lienzo.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); rayo.setFromCamera(v2, camara); const h = rayo.intersectObjects(sueltos.map(s => s.m), false)[0]; if (!h) return; const s = sueltos.find(s => s.m === h.object); s.b.wakeUp(); const d = rayo.ray.direction, m = s.b.mass; s.b.applyImpulse(new C.Vec3(d.x * 9 * m, 11 * m, d.z * 9 * m), new C.Vec3((h.point.x - s.b.position.x) * .5, (h.point.y - s.b.position.y) * .5, 0)); clearTimeout(tVuelve); tVuelve = setTimeout(() => { if (!jugando) acomoda(); }, 6000); }); let tVuelve;
  lienzo.addEventListener('pointermove', e => { if (!palanca.on || e.pointerId !== palanca.id) return; let x = e.clientX - palanca.cx, y = e.clientY - palanca.cy; const l = Math.hypot(x, y), R = 56; if (l > R) { x *= R / l; y *= R / l; } palanca.x = x / R; palanca.y = y / R; perilla.firstElementChild.style.transform = `translate(${x}px,${y}px)`; });
  function suelta() { palanca.on = false; palanca.x = palanca.y = 0; perilla.hidden = true; } ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => lienzo.addEventListener(n, e => { if (e.pointerId === palanca.id) suelta(); }));

  /* ---------- día y noche ---------- */
  function tema() { const n = document.documentElement.dataset.theme === 'dark'; const p = n ? 0x10134a : K.azul; matPiso.color.set(p); escena.background = new T.Color(p); escena.fog = new T.Fog(p, 70, 135); cielo.intensity = n ? .85 : 2.1; sol.intensity = n ? .8 : 2.6; sol.color.set(n ? 0xaab4ff : 0xfff3dd); luz.material.opacity = n ? .42 : 0; pinta = true; }
  let pinta = true; new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); tema();

  /* ---------- cámara y ciclo ---------- */
  const mira = new T.Vector3(), quiere = new T.Vector3(); let elev = .36, dist = 50, distQ = 50, W = 1, H = 1, primero = true;
  function mide() { W = caja.clientWidth; H = caja.clientHeight; motor.setPixelRatio(Math.min(devicePixelRatio || 1, W < 800 ? 2 : 1.6)); motor.setSize(W, H, false); camara.aspect = W / H; camara.updateProjectionMatrix(); pinta = true; }
  new ResizeObserver(mide).observe(caja); mide();
  let visible = true; new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(caja);
  const ang = a => Math.atan2(Math.sin(a), Math.cos(a)); let tAnt = performance.now(), fase = 0, saltoOk = 0;
  function paso(dt, t) {
    let ix = 0, iz = 0;
    if (jugando) { ix = (tecla.e || 0) - (tecla.o || 0) + palanca.x; iz = (tecla.s || 0) - (tecla.n || 0) + palanca.y; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
      if (meta) { const j = cerca(), d = (meta.i - j + N) % N; if (d < 3 || d > N - 4) meta = null; else { const p = pts[(j + Math.min(d, 7)) % N], dx = p.x - cr.position.x, dz = p.z - cr.position.z, m = Math.hypot(dx, dz) || 1; ix = dx / m; iz = dz / m; } } }
    else if (!quieto) { fase += dt * .33; const rx = vertical ? 8.2 : 18.5, a = fase + 2.2, px = Math.cos(-a) * rx, pz = -.6 - Math.sin(-a) * 5.4, dx = px - cr.position.x, dz = pz - cr.position.z, m = Math.hypot(dx, dz); const f = Math.min(1, m / 4) * .8; ix = dx / (m || 1) * f; iz = dz / (m || 1) * f; }
    const mag = Math.hypot(ix, iz); let vel = 0, giro = 0;
    if (mag > .08) { const q = Math.atan2(ix, iz), df = ang(q - rumbo); giro = Math.max(-8, Math.min(8, df * 11)); vel = mag * 14 * Math.max(0, Math.cos(df)); }
    rumbo = ang(rumbo + giro * dt); const k = 1 - Math.exp(-dt * 9); cr.velocity.x += (Math.sin(rumbo) * vel - cr.velocity.x) * k; cr.velocity.z += (Math.cos(rumbo) * vel - cr.velocity.z) * k; cr.quaternion.setFromEuler(0, rumbo, 0); cr.angularVelocity.setZero();
    if (salto) { if (cr.position.y < 1.1 && t - saltoOk > .3) { cr.velocity.y = 11; saltoOk = t; nota(300, .15, .06); } salto = 0; }
    cr.position.x = Math.max(-68, Math.min(84, cr.position.x)); cr.position.z = Math.max(-40, Math.min(24, cr.position.z)); if (cr.position.y < 0 || cr.position.y > 30) cr.position.y = 1;
    fis.step(1 / 60, dt, 3);
    const v = Math.hypot(cr.velocity.x, cr.velocity.z); rob.position.set(cr.position.x, cr.position.y - .8, cr.position.z); rob.rotation.y = rumbo; ruedas.forEach((r, i) => r.rotation.x += (v / .62 + (i ? -giro : giro) * .8) * dt); cuerpoR.rotation.x = -Math.min(.08, v * .004); cuerpoR.position.y = Math.sin(t * 22) * .012 * Math.min(1, v); punta.material.emissiveIntensity = .4 + .6 * (Math.sin(t * 5) > 0);
    if (zg && son) { zum.frequency.value = 60 + v * 11; zg.gain.value += ((v > .4 ? .035 : 0) - zg.gain.value) * .1; }
    sueltos.forEach(({ m, b }) => { m.position.copy(b.position); m.quaternion.copy(b.quaternion); });
    /* estaciones, río y datos */
    if (jugando) { const e = est.find(e => Math.hypot(e.x - cr.position.x, e.z - cr.position.z) < 5.5); if (e && e !== act) muestra(e); else if (!e && act && Math.hypot(act.x - cr.position.x, act.z - cr.position.z) > 8) muestra(null);
      basura.forEach(b => { if (b.visible && Math.hypot(b.position.x - cr.position.x, b.position.z - cr.position.z) < 2) { b.visible = false; limpio++; arboles[limpio + 1].userData.q = 1.15; nota(660 + limpio * 60, .14, .07); avisa(limpio < basura.length ? 'Basura recogida: ' + limpio + ' de ' + basura.length : 'Río limpio. Mira los árboles.'); if (limpio === basura.length) fiesta(); } }); }
    arboles.forEach(a => { const s = a.scale.x; a.scale.setScalar(s + (a.userData.q - s) * Math.min(1, dt * 5)); });
    const cercaIE = jugando ? Math.hypot(cr.position.x, cr.position.z + 16) < 13 : Math.sin(t * .45) > -.2; orden += ((cercaIE ? 1 : 0) - orden) * Math.min(1, dt * 1.6);
    datos.forEach((d, i) => { const e = T.MathUtils.smoothstep(orden, d.d, d.d + .55), o = (1 - e) * .5; tmp.position.set(d.a[0] + (d.b[0] - d.a[0]) * e + Math.sin(t * d.e + d.f) * o, d.a[1] + (d.b[1] - d.a[1]) * e + Math.cos(t * d.e + d.f) * o, d.a[2] + (d.b[2] - d.a[2]) * e); tmp.scale.setScalar(d.e * (1 - e * .35)); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); puntos.setMatrixAt(i, tmp.matrix); }); puntos.instanceMatrix.needsUpdate = true; foco.material.emissiveIntensity = orden > .85 ? 1 : orden * .3; foco.scale.setScalar(1 + (orden > .85 ? Math.sin(t * 3) * .06 : 0));
    moneda.rotation.y = t * 1.3; banderas.forEach(b => b.rotation.y = Math.sin(t * 2.4 + b.userData.f) * .22);
    if (tc > 0) { tc -= dt; pc.forEach((p, i) => { p.v[1] -= 22 * dt; for (let k = 0; k < 3; k++) p.p[k] += p.v[k] * dt; if (p.p[1] < .1) { p.p[1] = .1; p.v = [0, 0, 0]; } tmp.position.set(...p.p); tmp.rotation.set(p.r + t * 5, p.r + t * 3, 0); tmp.scale.setScalar(Math.min(1, tc)); tmp.updateMatrix(); conf.setMatrixAt(i, tmp.matrix); }); conf.instanceMatrix.needsUpdate = true; if (tc <= 0) conf.visible = false; }
    /* cámara: en portada encuadra HUGO; al manejar sigue al robot */
    const kc = primero ? 1 : 1 - Math.exp(-dt * 3.2), asp = W / H, tan = Math.tan(camara.fov * Math.PI / 360);
    if (jugando) { quiere.set(cr.position.x, 1, cr.position.z - 3.5); const ab = act && !ficha.hidden; if (ab) { quiere.z += asp < 1 ? 5.5 : -3; quiere.x += act.id === 'escenario' ? (asp < 1 ? 4 : 6) : 0; } distQ = asp < 1 ? (ab ? 46 : 40) : 31; }
    else { const ancho = vertical ? 16 : 37; distQ = Math.max(ancho / 2 / (tan * asp), vertical ? 34 : 40); const alto = 2 * distQ * tan; quiere.set(0, vertical ? 5.4 - alto * .2 : 3 - alto * .045, 0); }
    elev += ((jugando ? .75 : vertical ? .3 : .36) - elev) * kc;
    mira.lerp(quiere, kc); dist += (distQ - dist) * kc; primero = false;
    camara.position.set(mira.x, mira.y + dist * Math.sin(elev), mira.z + dist * Math.cos(elev)); camara.lookAt(mira); sol.position.set(mira.x - 16, 38, mira.z + 20); sol.target.position.set(mira.x, 0, mira.z - 6);
  }
  let t = 0; function ciclo(n) { requestAnimationFrame(ciclo); const dt = Math.min(.05, (n - tAnt) / 1000); tAnt = n; if (!visible || document.hidden || dt <= 0) return; if (quieto && !jugando && !pinta && !sueltos.some(s => s.b.sleepState !== 2)) return; t += dt; paso(dt, t); motor.render(escena, camara); if (pinta) { pinta = false; caja.classList.add('listo'); } }
  requestAnimationFrame(ciclo);
}
