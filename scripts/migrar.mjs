// Aplica las migraciones SQL de db/migraciones/ a la base de Neon.
// Uso:  node --env-file=.env scripts/migrar.mjs
// (necesita DATABASE_URL en el entorno; las migraciones son idempotentes).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { neon } from '@neondatabase/serverless';

const urlDeBaseDeDatos = process.env.DATABASE_URL;
if (!urlDeBaseDeDatos) {
  console.error('Falta DATABASE_URL. Cargala en .env y corré: node --env-file=.env scripts/migrar.mjs');
  process.exit(1);
}

const carpetaDeMigraciones = join(import.meta.dirname, '..', 'db', 'migraciones');
const archivosEnOrden = readdirSync(carpetaDeMigraciones).filter((nombre) => nombre.endsWith('.sql')).sort();

const sql = neon(urlDeBaseDeDatos);

/** Parte un archivo SQL en sentencias (el driver HTTP ejecuta una por vez). Quita comentarios de línea. */
function separarSentencias(contenidoSql) {
  return contenidoSql
    .split('\n')
    .map((linea) => linea.replace(/--.*$/, ''))
    .join('\n')
    .split(';')
    .map((sentencia) => sentencia.trim())
    .filter(Boolean);
}

for (const archivo of archivosEnOrden) {
  console.log(`Aplicando ${archivo}...`);
  for (const sentencia of separarSentencias(readFileSync(join(carpetaDeMigraciones, archivo), 'utf8'))) {
    await sql.query(sentencia);
  }
}
console.log('Listo: base de datos al día.');
