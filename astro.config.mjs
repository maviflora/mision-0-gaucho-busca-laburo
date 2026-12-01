// Configuración de Astro para la web de Gaucho (spec: specs/migracionAstro.md).
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  // Sitio estático: Vercel publica la carpeta dist/ que genera `npm run build`.
  output: 'static',

  // Adaptador de Vercel: solo las rutas con `export const prerender = false` (src/pages/api/) corren
  // como funciones del servidor; el resto de la web sigue siendo HTML estático.
  adapter: vercel(),

  // Con adaptador Astro separaría dist/client y dist/server; se deja el HTML directo en dist/
  // (ahí lo leen los tests) y el código del servidor en dist/server/.
  build: { client: './', server: './server/' },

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
