// Agrupa los turnos libres por día para el selector de la agenda (src/scripts/selectorDeTurnos.js).
// Funciones puras. Spec: specs/agendaDeGaucho.md. Los días y las horas son siempre los de Argentina.
const ZONA_DE_ARGENTINA = 'America/Argentina/Buenos_Aires';

const formatoDeDiaCorto = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA_DE_ARGENTINA, weekday: 'short', day: 'numeric', month: 'short' });
const formatoDeClave = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_DE_ARGENTINA, year: 'numeric', month: '2-digit', day: '2-digit' });
const formatoDeHora = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA_DE_ARGENTINA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** "Jue 10 dic": sin los puntos ni las comas que agrega el formato del idioma. */
function etiquetaDelDia(fecha) {
  const partes = Object.fromEntries(formatoDeDiaCorto.formatToParts(fecha).map(({ type, value }) => [type, value.replace('.', '')]));
  const diaDeLaSemana = partes.weekday.charAt(0).toUpperCase() + partes.weekday.slice(1);
  return `${diaDeLaSemana} ${partes.day} ${partes.month.slice(0, 3)}`;
}

/**
 * @param {{inicio: string}[]} libres turnos libres, en orden
 * @returns {{clave: string, etiqueta: string, turnos: {inicio: string, hora: string}[]}[]} clave: "2026-12-10"
 */
export function agruparPorDia(libres) {
  const dias = new Map();
  for (const { inicio } of libres) {
    const fecha = new Date(inicio);
    const clave = formatoDeClave.format(fecha);
    if (!dias.has(clave)) dias.set(clave, { clave, etiqueta: etiquetaDelDia(fecha), turnos: [] });
    dias.get(clave).turnos.push({ inicio, hora: formatoDeHora.format(fecha) });
  }
  return [...dias.values()];
}
