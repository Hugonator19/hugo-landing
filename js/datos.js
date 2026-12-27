/* ===== EDITA AQUÍ =====
   LOGROS: cada objeto es un renglón de «Lo que he logrado».
   ESTACIONES: lo que dice el robot al llegar a cada parada del mundo 3D. */
export const URL_IE = 'https://hugonator19.github.io/Inteligencia-economica/';

export const LOGROS = [
  { titulo: 'Bosnia y Herzegovina', premio: '2.º internacional', color: '#FFD23F', info: [
    ['Concurso', 'BOSEPO, olimpiada internacional de proyectos'],
    ['Año', '2019'],
    ['Antes', '1.er lugar nacional con el mismo proyecto social'],
    ['Proyecto', 'Limpiar un río en Los Remedios y crear círculos agroforestales autosostenibles']] },
  { titulo: 'Premio Contacto Banxico', premio: 'Mención honorífica', color: '#7CE0B0', info: [
    ['Fecha', 'Diciembre de 2024'],
    ['Categoría', 'Video / Cápsula animada'],
    ['Trabajo', 'Una cápsula animada sobre los ejes fundamentales del Banco de México, con un equipo multidisciplinario del Tec CEM']] },
  { titulo: 'World Robot Olympiad', premio: 'Nacional e internacional', color: '#FF7A5C', info: [
    ['Qué es', 'Competencia mundial de robótica para estudiantes'],
    ['Hasta dónde', 'Competí en la etapa nacional y en la internacional'],
    ['Además', 'Participé en varios retos de robótica más']] },
  { titulo: 'Comunicación de SELEC', premio: 'Director, 2026–2027', color: '#FFA8C5', info: [
    ['Qué es', 'Grupo estudiantil de economía del Tec de Monterrey, campus Estado de México'],
    ['Mi parte', 'Dirijo la comunicación']] },
  { titulo: 'Tecmun', premio: 'Participación destacada', color: '#A9B2FF', info: [
    ['Qué es', 'Modelo de Naciones Unidas del Tec: investigar una postura y defenderla frente a un comité']] }
];

export const ESTACIONES = [
  { id: 'robotica', piso: 'ROBÓTICA', titulo: 'World Robot Olympiad', texto: 'Aquí empezó todo. Competí con robots como este a nivel nacional e internacional. Anda, tira los bloques.' },
  { id: 'escenario', piso: 'ESCENARIO', titulo: 'Tecmun y SELEC', texto: 'Participé en Tecmun y hoy dirijo la comunicación de SELEC, el grupo estudiantil de economía del Tec, campus Estado de México.' },
  { id: 'banxico', piso: 'BANXICO', titulo: 'Premio Contacto Banxico 2024', texto: 'Mención honorífica por una cápsula animada sobre los ejes fundamentales del Banco de México.' },
  { id: 'ie', piso: 'MI PROYECTO', titulo: 'Inteligencia Económica', texto: 'Mi proyecto insignia. Los datos sueltos de una empresa se ordenan hasta que se puede decidir con ellos.', liga: [URL_IE, 'Entrar al sitio'] },
  { id: 'rio', piso: 'EL RÍO', titulo: 'De Los Remedios a Bosnia', texto: 'Un proyecto para limpiar un río y crear círculos agroforestales me llevó a Bosnia y Herzegovina: 2.º lugar. Recoge la basura y mira qué pasa.' },
  { id: 'tractor', piso: 'GOTRAKTO', titulo: 'GoTrakto', texto: 'Comercializadora de tractorefacciones para transporte pesado. Trabajé en cobranza, almacén, logística y control interno; también desarrollé su blog y lideré un catálogo en línea para solicitar cotizaciones.', liga: ['https://gotrakto.com.mx/', 'Conocer GoTrakto'] }
];
