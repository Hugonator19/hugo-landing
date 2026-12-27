/* Mapa público de la galería. No contiene credenciales ni ubicaciones privadas. */
import L from 'https://unpkg.com/leaflet@1.9.4/dist/leaflet-src.esm.js';

/* La fuente de fotos se conectará al backend privado después de configurar Auth y Storage.
   No inventar coordenadas: el arreglo permanece vacío hasta que el propietario agregue fotos. */
const FOTOGRAFIAS = [];

const nodo = document.querySelector('#mapa-mundo');
if (nodo) {
  const mapa = L.map(nodo, {
    center: [20, 0],
    zoom: 2,
    minZoom: 2,
    maxZoom: 18,
    worldCopyJump: true,
    scrollWheelZoom: false
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);

  const vacio = document.querySelector('#mapa-vacio');
  FOTOGRAFIAS.forEach(foto => {
    if (!Number.isFinite(foto.lat) || !Number.isFinite(foto.lng) || !foto.titulo || !foto.imagen) return;
    const marcador = L.marker([foto.lat, foto.lng]).addTo(mapa);
    const contenido = document.createElement('div');
    const titulo = document.createElement('strong');
    titulo.textContent = foto.titulo;
    const imagen = document.createElement('img');
    imagen.src = foto.imagen;
    imagen.alt = foto.alt || foto.titulo;
    imagen.loading = 'lazy';
    imagen.style.cssText = 'display:block;width:190px;max-height:130px;object-fit:cover;border-radius:8px;margin-top:8px';
    contenido.append(titulo, imagen);
    marcador.bindPopup(contenido);
  });
  if (FOTOGRAFIAS.length && vacio) vacio.hidden = true;
  requestAnimationFrame(() => mapa.invalidateSize());
}
