// Copia a public/assets/ SOLO las fotos que usa la web, desde assets/ (que es donde viven los originales).
// Así los videos (97 MB) y las referencias del CV no viajan en el build.
// Se corre solo antes de `npm run dev` y `npm run build`. Spec: specs/migracionAstro.md
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

// Rutas (desde assets/) de lo que la web necesita publicar: carpetas enteras y un archivo suelto.
const ASSETS_QUE_USA_LA_WEB = [
  'Gaucho/fotitos',
  'Gaucho/fondosVideollamada',
  'Gaucho/videosDeLaWeb', // copias livianas de los videos que sí se ven en la web (specs/videoDelCv.md)
  'Gaucho/cvFalso/gaucho_bikini_cv_falso.png',
];

// Rutas (desde assets/) que NO se publican: las referencias para generar imágenes (la web no las usa) y el
// original del cartel de Paisanos (PNG de 62 MB, upscale intencional): queda solo en el repo y la web sirve
// sus copias livianas (fondo JPG de la videollamada y WebP del hero, hechas con scripts/generarCopiasLivianas.py).
// También _upscale/: versiones intermedias del upscale (17 MB), material de trabajo que la web no usa.
const RUTAS_QUE_NO_SE_PUBLICAN = [
  'Gaucho/fondosVideollamada/referencias',
  'Gaucho/fotitos/fotos/gaucho_robot_cartel_neon_paisanos_bandera.png',
  'Gaucho/fotitos/fotos/_upscale',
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
    cpSync(origen, destino, {
      recursive: true,
      filter: (rutaDeOrigen) => !RUTAS_QUE_NO_SE_PUBLICAN.some((excluida) => rutaDeOrigen.replaceAll('\\', '/').endsWith(`/assets/${excluida}`)),
    });
  }
}

// Si se ejecuta directo (`node scripts/sincronizarAssets.mjs`), sincroniza; si se importa, no hace nada solo.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  sincronizarAssets();
  console.log('Fotos sincronizadas en public/assets/');
}
