// El calendario de Gaucho: qué turnos existen y cómo se escriben. Funciones puras, compartidas por servidor y navegador.
// Spec: specs/agendaDeGaucho.md. Argentina no cambia la hora: siempre es UTC-3.
// No contempla feriados: "día hábil" es de lunes a viernes.

export const TIPOS_DE_RESERVA = ['reunion', 'contratacion'];
export const HORA_DE_ENTRADA = 10;
export const HORA_DE_SALIDA = 18;
export const DURACION_DE_REUNION_EN_MINUTOS = 15;
export const DIAS_QUE_SE_OFRECEN = 30; // reuniones, contando hoy
export const DIAS_PARA_CONTRATAR = 365; // la fecha de una contratación se escribe a mano
export const MAXIMO_DE_RESERVAS_FUTURAS = 2; // por email

const ZONA_DE_ARGENTINA = 'America/Argentina/Buenos_Aires';
const HORAS_DETRAS_DE_UTC = 3;
const MINUTO_EN_MS = 60 * 1000;
const HORA_EN_MS = 60 * MINUTO_EN_MS;

/** Turnos de un día (a medianoche UTC) según el tipo: [{inicio, fin}] en milisegundos. */
function turnosDelDia(tipo, medianocheUtc) {
  const apertura = medianocheUtc + (HORA_DE_ENTRADA + HORAS_DETRAS_DE_UTC) * HORA_EN_MS;
  const cierre = medianocheUtc + (HORA_DE_SALIDA + HORAS_DETRAS_DE_UTC) * HORA_EN_MS;
  if (tipo === 'contratacion') return [{ inicio: apertura, fin: cierre }]; // ocupa la jornada entera
  const turnos = [];
  const duracion = DURACION_DE_REUNION_EN_MINUTOS * MINUTO_EN_MS;
  for (let inicio = apertura; inicio < cierre; inicio += duracion) turnos.push({ inicio, fin: inicio + duracion });
  return turnos;
}

/**
 * Todos los turnos que se pueden pedir de acá a 30 días (estén libres u ocupados), sin los que ya empezaron.
 * @returns {{inicio: string, fin: string}[]} fechas ISO en UTC
 */
export function turnosPosibles(tipo, ahoraEnMs) {
  if (!TIPOS_DE_RESERVA.includes(tipo)) return [];
  const hoyEnArgentina = new Date(ahoraEnMs - HORAS_DETRAS_DE_UTC * HORA_EN_MS);
  const turnos = [];
  const diasOfrecidos = tipo === 'contratacion' ? DIAS_PARA_CONTRATAR : DIAS_QUE_SE_OFRECEN;
  for (let diasDesdeHoy = 0; diasDesdeHoy < diasOfrecidos; diasDesdeHoy += 1) {
    const medianocheUtc = Date.UTC(
      hoyEnArgentina.getUTCFullYear(), hoyEnArgentina.getUTCMonth(), hoyEnArgentina.getUTCDate() + diasDesdeHoy,
    );
    const diaDeLaSemana = new Date(medianocheUtc).getUTCDay(); // 0 domingo, 6 sábado
    if (diaDeLaSemana === 0 || diaDeLaSemana === 6) continue;
    for (const { inicio, fin } of turnosDelDia(tipo, medianocheUtc)) {
      if (inicio > ahoraEnMs) turnos.push({ inicio: new Date(inicio).toISOString(), fin: new Date(fin).toISOString() });
    }
  }
  return turnos;
}

/** Los turnos posibles que no se superponen con ninguna reserva ([{inicio, fin}]). */
export function turnosLibres(tipo, ahoraEnMs, reservas) {
  const ocupados = reservas.map(({ inicio, fin }) => ({ inicio: new Date(inicio).getTime(), fin: new Date(fin).getTime() }));
  return turnosPosibles(tipo, ahoraEnMs).filter((turno) => {
    const inicio = Date.parse(turno.inicio);
    const fin = Date.parse(turno.fin);
    return !ocupados.some((ocupado) => inicio < ocupado.fin && fin > ocupado.inicio);
  });
}

const formatoDeDia = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA_DE_ARGENTINA, weekday: 'long', day: 'numeric', month: 'long' });
const formatoDeDiaConAnio = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA_DE_ARGENTINA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const formatoDeHora = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA_DE_ARGENTINA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** "viernes, 11 de diciembre a las 10:00" para una reunión; para una contratación, el día con el año. */
export function textoDelTurno(tipo, inicio) {
  const fecha = new Date(inicio);
  const dia = formatoDeDia.format(fecha);
  return tipo === 'reunion' ? `${dia} a las ${formatoDeHora.format(fecha)}` : formatoDeDiaConAnio.format(fecha);
}
