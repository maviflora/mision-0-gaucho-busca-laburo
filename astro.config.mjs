// Configuración de Astro para la web de Gaucho (spec: specs/migracionAstro.md).
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Sitio estático: Vercel publica la carpeta dist/ que genera `npm run build`.
  output: 'static',

  // Se deja el HTML y el CSS sin comprimir para que los tests puedan leerlos
  // (y para que sea fácil inspeccionar lo que se publica).
  compressHTML: false,
  vite: {
    build: { cssMinify: false },
    server: {
      // Los videos viven en el repo pero no se sirven en la web: el servidor de desarrollo
      // sirve cualquier archivo de la raíz, así que se bloquean a propósito (en el build ya no entran).
      fs: { deny: ['**/assets/Gaucho/videitos/**'] },
    },
  },
});
