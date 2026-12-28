/* Galería mundial — Supabase Auth, Postgres y Storage. */
import * as LeafletModule from 'https://esm.sh/leaflet@1.9.4';
const L = LeafletModule.default || LeafletModule;
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase-config.js';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const BUCKET = 'gallery-photos';
const $ = (selector) => document.querySelector(selector);
const nodo = $('#mapa-mundo');
let mapa = null;
let fotos = [];
let usuario = null;
let esAdministrador = false;
let capasGaleria = [];

function urlFoto(path) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

function crearMapa() {
  if (!nodo || mapa) return;
  mapa = L.map(nodo, {
    center: [20, 0], zoom: 2, minZoom: 2, maxZoom: 18,
    worldCopyJump: true, scrollWheelZoom: false
  });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    referrerPolicy: 'strict-origin-when-cross-origin',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Reportar un problema del mapa</a>'
  }).addTo(mapa);
}

function escaparHTML(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[caracter]);
}

function pintarMapa() {
  crearMapa();
  if (!mapa) return;
  capasGaleria.forEach(capa => mapa.removeLayer(capa));
  capasGaleria = [];
  const vacio = $('#mapa-vacio');
  const puntos = fotos.map(foto => ({ foto, lat: Number(foto.latitude), lng: Number(foto.longitude) }))
    .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  // Muestra de aproximadamente 10%, estable entre visitas y recargas.
  const hashEstable = valor => {
    let hash = 2166136261;
    for (const caracter of String(valor)) {
      hash ^= caracter.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };
  const cantidadDestacadas = puntos.length ? Math.max(1, Math.ceil(puntos.length * 0.1)) : 0;
  const fotosDestacadas = new Set(
    [...puntos]
      .sort((a, b) => hashEstable(a.foto.id) - hashEstable(b.foto.id) ||
        String(a.foto.id).localeCompare(String(b.foto.id)))
      .slice(0, cantidadDestacadas)
      .map(p => String(p.foto.id))
  );
  if (puntos.length > 1) {
    const hilo = L.polyline(puntos.map(p => [p.lat, p.lng]), {
      color: '#d94f83', weight: 3, opacity: .9, dashArray: '2 9',
      lineCap: 'round', lineJoin: 'round', interactive: false
    }).addTo(mapa);
    capasGaleria.push(hilo);
  }
  puntos.forEach(({ foto, lat, lng }) => {
    const imagenUrl = urlFoto(foto.storage_path);
    const safe = escaparHTML;
    const destacada = fotosDestacadas.has(String(foto.id));
    const claseDestacada = destacada ? ' pin-recuerdo--destacado' : '';
    const atributoImagen = destacada
      ? 'src="' + imagenUrl + '"'
      : 'data-src="' + imagenUrl + '"';
    const html = '<span class="pin-recuerdo' + claseDestacada + '" aria-label="' + safe(foto.title) + '">' +
      '<span class="pin-foto"><img ' + atributoImagen + ' alt="' + safe(foto.alt_text || foto.title) + '" loading="lazy"></span>' +
      '<span class="pin-bolita" aria-hidden="true"></span><span class="pin-aguja" aria-hidden="true"></span></span>';
    const icono = L.divIcon({ className: 'pin-recuerdo-contenedor', html, iconSize: [116,112], iconAnchor: [58,105], popupAnchor: [0,-100] });
    const marcador = L.marker([lat, lng], { icon: icono, riseOnHover: true }).addTo(mapa);
    const imagenMiniatura = marcador.getElement()?.querySelector('.pin-foto img');
    const ajustarMiniatura = () => {
      if (!imagenMiniatura?.naturalWidth || !imagenMiniatura?.naturalHeight) return;
      const marco = imagenMiniatura.closest('.pin-foto');
      if (imagenMiniatura.naturalHeight > imagenMiniatura.naturalWidth) {
        const altoInterior = 84;
        const anchoExterior = altoInterior * (imagenMiniatura.naturalWidth / imagenMiniatura.naturalHeight) + 12;
        marco.classList.add('pin-foto--vertical');
        marco.style.width = anchoExterior + 'px';
        marco.style.left = (58 - anchoExterior / 2) + 'px';
      } else {
        marco.classList.remove('pin-foto--vertical');
        marco.style.width = '';
        marco.style.left = '';
      }
    };
    if (imagenMiniatura) {
      imagenMiniatura.addEventListener('load', ajustarMiniatura);
      if (imagenMiniatura.complete) ajustarMiniatura();
    }
    marcador.on('mouseover', () => {
      const imagen = marcador.getElement()?.querySelector('.pin-foto img');
      if (imagen && !imagen.getAttribute('src')) imagen.src = imagen.dataset.src;
    });
    const contenido = document.createElement('div');
    const titulo = document.createElement('strong'); titulo.textContent = foto.title;
    const lugar = document.createElement('p'); lugar.textContent = [foto.city, foto.country].filter(Boolean).join(', ');
    const imagen = document.createElement('img'); imagen.src = imagenUrl; imagen.alt = foto.alt_text || foto.title; imagen.loading = 'lazy';
    imagen.style.cssText = 'display:block;width:190px;max-height:130px;object-fit:cover;border-radius:8px;margin-top:8px';
    contenido.append(titulo, lugar, imagen); marcador.bindPopup(contenido); capasGaleria.push(marcador);
  });
  if (vacio) vacio.hidden = fotos.some(f => f.is_published);
  requestAnimationFrame(() => mapa.invalidateSize());
}

function mensaje(texto, error = false) {
  const el = $('#galeria-mensaje');
  if (!el) return;
  el.textContent = texto;
  el.dataset.error = error ? 'true' : 'false';
}

function renderPanel() {
  const acceso = $('#galeria-acceso');
  const panel = $('#galeria-panel');
  const sesion = $('#galeria-sesion');
  if (!acceso || !panel) return;
  acceso.hidden = esAdministrador;
  panel.hidden = !esAdministrador;
  if (sesion) sesion.textContent = usuario?.email || '';
}

async function verificarAdministrador(user) {
  if (!user) {
    esAdministrador = false;
    return false;
  }
  const { data, error } = await supabase
    .from('gallery_admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  esAdministrador = Boolean(data);
  return esAdministrador;
}

function renderLista() {
  const lista = $('#galeria-lista');
  if (!lista) return;
  lista.replaceChildren();
  fotos.forEach(foto => {
    const item = document.createElement('article');
    item.className = 'galeria-item';
    const img = document.createElement('img');
    img.src = urlFoto(foto.storage_path);
    img.alt = foto.alt_text || foto.title;
    img.loading = 'lazy';
    const info = document.createElement('div');
    const titulo = document.createElement('strong');
    titulo.textContent = foto.title;
    const lugar = document.createElement('p');
    lugar.textContent = [foto.city, foto.country].filter(Boolean).join(', ') +
      (foto.is_published ? ' · Publicada' : ' · Borrador');
    const acciones = document.createElement('div');
    acciones.className = 'galeria-acciones';
    const editar = document.createElement('button');
    editar.type = 'button';
    editar.textContent = 'Editar';
    editar.addEventListener('click', () => cargarEdicion(foto));
    const borrar = document.createElement('button');
    borrar.type = 'button';
    borrar.textContent = 'Eliminar';
    borrar.addEventListener('click', () => eliminarFoto(foto));
    acciones.append(editar, borrar);
    info.append(titulo, lugar, acciones);
    item.append(img, info);
    lista.append(item);
  });
}

function cargarEdicion(foto) {
  $('#foto-id').value = foto.id;
  $('#foto-titulo').value = foto.title;
  $('#foto-descripcion').value = foto.description || '';
  $('#foto-ciudad').value = foto.city;
  $('#foto-pais').value = foto.country;
  $('#foto-lat').value = foto.latitude;
  $('#foto-lng').value = foto.longitude;
  $('#foto-fecha').value = foto.taken_at || '';
  $('#foto-alt').value = foto.alt_text || '';
  $('#foto-publicada').checked = foto.is_published;
  $('#foto-archivo').value = '';
  $('#foto-guardar').textContent = 'Guardar cambios';
  $('#foto-cancelar').hidden = false;
  $('#galeria-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function limpiarFormulario() {
  $('#galeria-form').reset();
  $('#foto-id').value = '';
  $('#foto-guardar').textContent = 'Agregar fotografía';
  $('#foto-cancelar').hidden = true;
}

async function cargarFotos() {
  const { data, error } = await supabase
    .from('gallery_photos')
    .select('id,title,description,city,country,latitude,longitude,taken_at,storage_path,alt_text,is_published,created_at')
    .order('taken_at', { ascending: false, nullsFirst: false });
  if (error) throw error;
  fotos = data || [];
  pintarMapa();
  renderLista();
}

async function eliminarFoto(foto) {
  if (!confirm('¿Eliminar esta fotografía y su registro de la galería?')) return;
  const { error } = await supabase.from('gallery_photos').delete().eq('id', foto.id);
  if (error) return mensaje(error.message, true);
  const { error: storageError } = await supabase.storage.from(BUCKET).remove([foto.storage_path]);
  if (storageError) mensaje('Registro eliminado; no se pudo borrar el archivo: ' + storageError.message, true);
  else mensaje('Fotografía eliminada.');
  await cargarFotos();
}

async function guardarFoto(event) {
  event.preventDefault();
  const id = $('#foto-id').value;
  const archivo = $('#foto-archivo').files[0];
  if (!id && !archivo) return mensaje('Selecciona una fotografía.', true);
  if (archivo && (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(archivo.type) ||
      archivo.size > 12 * 1024 * 1024)) {
    return mensaje('Usa JPG, PNG, WebP o AVIF de máximo 12 MB.', true);
  }

  const datos = {
    title: $('#foto-titulo').value.trim(),
    description: $('#foto-descripcion').value.trim() || null,
    city: $('#foto-ciudad').value.trim(),
    country: $('#foto-pais').value.trim(),
    latitude: Number($('#foto-lat').value),
    longitude: Number($('#foto-lng').value),
    taken_at: $('#foto-fecha').value || null,
    alt_text: $('#foto-alt').value.trim(),
    is_published: $('#foto-publicada').checked,
    updated_at: new Date().toISOString()
  };
  if (!datos.title || !datos.city || !datos.country || !datos.alt_text ||
      !Number.isFinite(datos.latitude) || !Number.isFinite(datos.longitude) ||
      datos.latitude < -90 || datos.latitude > 90 || datos.longitude < -180 || datos.longitude > 180) {
    return mensaje('Completa título, ciudad, país, texto alternativo y coordenadas válidas.', true);
  }

  const boton = $('#foto-guardar');
  boton.disabled = true;
  let ruta = null;
  try {
    if (archivo) {
      const extension = archivo.name.split('.').pop().toLowerCase();
      ruta = usuario.id + '/' + crypto.randomUUID() + '.' + extension;
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(ruta, archivo, {
        contentType: archivo.type, upsert: false, cacheControl: '3600'
      });
      if (uploadError) throw uploadError;
    }

    if (id) {
      const anterior = fotos.find(f => f.id === id);
      if (ruta) datos.storage_path = ruta;
      const { error } = await supabase.from('gallery_photos').update(datos).eq('id', id);
      if (error) throw error;
      if (ruta && anterior?.storage_path) {
        const { error: removeError } = await supabase.storage.from(BUCKET).remove([anterior.storage_path]);
        if (removeError) mensaje('Actualizado; quedó pendiente retirar el archivo anterior: ' + removeError.message, true);
      }
      if (!ruta) mensaje('Cambios guardados.');
      else mensaje('Fotografía reemplazada.');
    } else {
      datos.storage_path = ruta;
      const { error } = await supabase.from('gallery_photos').insert(datos);
      if (error) throw error;
      mensaje('Fotografía agregada.');
    }
    limpiarFormulario();
    await cargarFotos();
  } catch (error) {
    if (ruta) await supabase.storage.from(BUCKET).remove([ruta]);
    mensaje(error.message || 'No se pudo guardar la fotografía.', true);
  } finally {
    boton.disabled = false;
  }
}

async function iniciarSesion(event) {
  event.preventDefault();
  const email = $('#galeria-email').value.trim();
  const password = $('#galeria-password').value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return mensaje(error.message, true);
  $('#galeria-password').value = '';
  usuario = data.user;
  try {
    if (!await verificarAdministrador(usuario)) {
      await supabase.auth.signOut();
      usuario = null;
      renderPanel();
      return mensaje('Esta cuenta no tiene permisos para administrar la galería.', true);
    }
    renderPanel();
    await cargarFotos();
    mensaje('Sesión iniciada.');
  } catch (err) {
    mensaje(err.message, true);
  }
}

async function cerrarSesion() {
  const { error } = await supabase.auth.signOut();
  if (error) return mensaje(error.message, true);
  usuario = null;
  esAdministrador = false;
  limpiarFormulario();
  renderPanel();
  await cargarFotos();
  mensaje('Sesión cerrada. La galería pública sigue visible.');
}

async function iniciar() {
  crearMapa();
  $('#galeria-login')?.addEventListener('submit', iniciarSesion);
  $('#galeria-form')?.addEventListener('submit', guardarFoto);
  $('#galeria-salir')?.addEventListener('click', cerrarSesion);
  $('#foto-cancelar')?.addEventListener('click', limpiarFormulario);

  const { data, error } = await supabase.auth.getSession();
  if (error) mensaje(error.message, true);
  usuario = data.session?.user || null;
  try {
    if (usuario && !await verificarAdministrador(usuario)) {
      await supabase.auth.signOut();
      usuario = null;
    }
    renderPanel();
    await cargarFotos();
  } catch (err) {
    mensaje(err.message, true);
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    usuario = session?.user || null;
    if (!usuario) {
      esAdministrador = false;
      renderPanel();
      setTimeout(async () => {
        try { await cargarFotos(); } catch (err) { mensaje(err.message, true); }
      }, 0);
      return;
    }
    setTimeout(async () => {
      try {
        if (!await verificarAdministrador(usuario)) {
          await supabase.auth.signOut();
          usuario = null;
          esAdministrador = false;
          renderPanel();
          return;
        }
        renderPanel();
        await cargarFotos();
      } catch (err) {
        mensaje(err.message, true);
      }
    }, 0);
  });

  requestAnimationFrame(() => mapa?.invalidateSize());
}

iniciar();
