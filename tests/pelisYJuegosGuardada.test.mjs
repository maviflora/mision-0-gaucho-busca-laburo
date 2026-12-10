// Spec: specs/webGaucho.md ("Mis pelis y mis juegos" quedó guardada, pedido de Mavi del 10/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const COMPONENTE_GUARDADO = join(SRC, 'components', 'PelisYJuegos.astro');

test('la sección "Mis pelis y mis juegos" está guardada en su componente, con sus datos', () => {
  assert.ok(existsSync(COMPONENTE_GUARDADO), 'falta src/components/PelisYJuegos.astro');
  const componente = readFileSync(COMPONENTE_GUARDADO, 'utf8');
  assert.match(componente, /Mis pelis y mis juegos/);
  assert.match(componente, /pelisYJuegos\.map/);
});

test('ningún componente ni página muestra la sección guardada', () => {
  const archivos = ['components', 'pages', 'layouts'].flatMap((carpeta) =>
    readdirSync(join(SRC, carpeta), { recursive: true })
      .filter((nombre) => nombre.endsWith('.astro') && nombre !== 'PelisYJuegos.astro')
      .map((nombre) => join(SRC, carpeta, nombre)));
  for (const archivo of archivos) {
    const contenido = readFileSync(archivo, 'utf8');
    assert.doesNotMatch(contenido, /<PelisYJuegos|Mis pelis y mis juegos<\/h3>/, `${archivo} todavía la muestra`);
  }
});
