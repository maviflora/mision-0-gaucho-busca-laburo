// Detecta si en la llamada contrataron a Gaucho y lo recuerda en este navegador, para que la web festeje.
// Spec: specs/felicidadDeContratacion.md. La detección es pura (se prueba en Node).

const CLAVE_DE_LA_FELICIDAD = 'gaucho-feliz';

// Formas de decir "te contrato", sobre el texto en minúsculas y sin tildes.
const EQUIPO = '(?:al equipo|en el equipo|en nuestro equipo|parte del equipo|con nosotros|en la empresa)';
const FRASES_DE_CONTRATACION = [
  'te contrat(?:o|amos)\\b', 'te (?:voy|vamos) a contratar', '(?:quiero|queremos|vamos a) contratarte',
  '(?:estas|quedas|quedaste|sos) contratado', 'contratado\\b.*\\bsos',
  `(?:quiero|queremos|queria|queriamos|gustaria|encantaria) que (?:estes|seas|te sumes|vengas|trabajes)\\b.*${EQUIPO}`,
  `te (?:quiero|queremos|sumamos) ${EQUIPO}`, 'sumate al equipo', 'bienvenido (?:al equipo|a bordo)',
  '(?:ya )?sos parte del equipo', '(?:el puesto|el laburo|el trabajo) es tuyo', '(?:arrancas|empezas) el lunes',
].map((frase) => new RegExp(`\\b(?:${frase})`));

const normalizar = (texto) => String(texto ?? '')
  .toLowerCase()
  .replace(/\bsí(?![\p{L}])/gu, 'claro') // "sí, te contrato" no es un condicional ("si te contrato…")
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '');

/** 'si' = lo están contratando, 'no' = lo están descartando, null = no habla de eso. */
export function leerSenalDeContratacion(texto) {
  // Se mira de a una frase: lo que está entre puntos y comas. Las preguntas no cuentan.
  const frases = normalizar(texto).match(/[^.,;!?¿¡]+\??/g) ?? [];
  let senal = null;
  for (const frase of frases) {
    if (frase.endsWith('?')) continue;
    const encontrada = FRASES_DE_CONTRATACION.map((patron) => patron.exec(frase)).find(Boolean);
    if (!encontrada) continue;
    const antes = frase.slice(0, encontrada.index).trim().split(/\s+/).slice(-3);
    if (antes.at(-1) === 'si') continue; // condicional: "si te contrato…"
    senal = antes.includes('no') ? 'no' : 'si';
  }
  return senal;
}

/** True si, según lo último que dijo la persona sobre el tema, Gaucho quedó contratado. */
export function huboCierreDeContratacion(mensajes) {
  const senales = mensajes
    .filter(({ autor }) => autor === 'visitante')
    .map(({ texto }) => leerSenalDeContratacion(texto))
    .filter(Boolean);
  return senales.at(-1) === 'si';
}

/** Anota (solo en este navegador) que Gaucho quedó contratado. */
export function recordarFelicidad({ empresa = '' } = {}) {
  try {
    localStorage.setItem(CLAVE_DE_LA_FELICIDAD, JSON.stringify({ empresa }));
  } catch {
    // Sin almacenamiento (ventana privada o bloqueado): festeja en la sala, pero la portada no se entera.
  }
}

export function leerFelicidad() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_DE_LA_FELICIDAD) ?? 'null');
  } catch {
    return null;
  }
}

export function olvidarFelicidad() {
  try {
    localStorage.removeItem(CLAVE_DE_LA_FELICIDAD);
  } catch {
    // nada que borrar
  }
}
