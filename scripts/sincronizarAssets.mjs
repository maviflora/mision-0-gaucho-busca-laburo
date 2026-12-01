// Copia a public/assets/ SOLO las fotos que usa la web, desde assets/ (que es donde viven los originales).
// Así los videos (97 MB) y las referencias del CV no viajan en el build.
// Se corre solo antes de `npm run dev` y `npm run build`. Spec: specs/migracionAstro.md
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

// Rutas (desde assets/) de lo que la web necesita publicar: una carpeta entera y un archivo suelto.
const ASSETS_QUE_USA_LA_WEB = [
  'Gaucho/fotitos',
  'Gaucho/cvFalso/gaucho_bikini_cv_falso.png',
];

/** Copia cada asset que usa la web de assets/ a public/assets/, manteniendo la misma ruta. */
export function sincronizarAssets() {
  for (const rutaDelAsset of ASSETS_QUE_USA_LA_WEB) {
    const origen = join(RAIZ_DEL_REPO, 'assets', rutaDelAsset);
    const destino = join(RAIZ_DEL_REPO, 'public', 'assets', rutaDelAsset);
    if (!existsSync(origen)) {
      throw new Error(`No existe assets/${rutaDelAsset}: la web lo necesita`);
    }
    mkdirSync(dirname(destino), { recursive: true });
    cpSync(origen, destino, { recursive: true });
  }
}

// Si se ejecuta directo (`node scripts/sincronizarAssets.mjs`), sincroniza; si se importa, no hace nada solo.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  sincronizarAssets();
  console.log('Fotos sincronizadas en public/assets/');
}
