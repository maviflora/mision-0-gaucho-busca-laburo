# Spec: despliegue de la web de Gaucho en Vercel

Fecha: 26/11/2026. Mavi importó el repo a Vercel y la URL daba `404 NOT_FOUND`.

**Actualizado el 28/11/2026:** la web pasó a Astro y a la raíz del repo (`specs/migracionAstro.md`). Lo de abajo describe el estado actual; la sección "Historia" cuenta el problema original.

## Cómo se despliega hoy

- Vercel detecta Astro, corre `npm run build` (que antes copia las fotos a `public/assets/` con `scripts/sincronizarAssets.mjs`) y publica `dist/`. La página sale en `/`.
- **No hay `vercel.json`**: ya no hace falta redirigir nada (antes redirigía `/` a `/webGaucho/`).
- El original del cartel de Paisanos (PNG de 62 MB) y `assets/Gaucho/fotitos/fotos/_upscale/` quedan solo en el repo: `scripts/sincronizarAssets.mjs` no los copia a `public/assets/`, así que `dist/` solo lleva las copias livianas (test en `tests/imagenesLivianasParaLaWeb.test.mjs` y `tests/migracionAstro.test.mjs`).
- `.vercelignore` deja afuera lo que la web no necesita, para que el despliegue sea chico y rápido: `docs/`, `specs/`, `tests/`, `tools/`, los videos (`assets/Gaucho/videitos`, 97 MB), la foto de referencia del CV falso, las capturas sueltas de la raíz y los `.md` de instrucciones.
- Lo que el build y la página usan **no** puede quedar ignorado: `src/`, `public/`, `scripts/`, `package.json`, `package-lock.json`, `astro.config.mjs`, `assets/Gaucho/fotitos/` y `assets/Gaucho/cvFalso/gaucho_bikini_cv_falso.png`.
- Vercel corre en Linux y distingue mayúsculas y minúsculas: las rutas de la página tienen que coincidir exactamente con los archivos.

## Configuración en Vercel

Framework preset: **Astro**. Build command: `npm run build`. Output directory: `dist`. Root Directory: la raíz del repo.

## Verificación

`npm test` (o, con la web ya construida, `node --test tests/despliegueVercel.test.mjs`). Los tests leen `dist/index.html`, comprueban que cada imagen existe con las mayúsculas exactas y que `.vercelignore` no ignora nada de lo que usa la página ni de lo que necesita el build.

## Historia (26/11/2026)

Vercel sirve la raíz del repo como sitio estático y no había `index.html` en la raíz: la página estaba en `webGaucho/index.html`. En `/` no había nada, de ahí el 404. Se resolvió con un `vercel.json` que redirigía `/` a `/webGaucho/` (redirect y no rewrite, para que las rutas relativas `favicon-32.png` y `../assets/...` se resolvieran contra `/webGaucho/`). Con la migración a Astro la página quedó en la raíz y ese parche dejó de hacer falta.
