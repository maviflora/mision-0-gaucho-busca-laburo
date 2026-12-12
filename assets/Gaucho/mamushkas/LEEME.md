# Mamushkas de Gaucho: archivos para imprimir

Copia de la última tanda (11/12/2026). Cómo se generan y cómo se imprimen: `specs/matrioshkaOmnibot.md`.

- `munecas1a3/`: las muñecas 1, 2 y 3 del set de 4 (155, 125 y 100 mm), mitades y brazos. Encastre fino, sin probar en impresora.
- `muneca2Rustica/`: la muñeca 2 (125 mm) con encastre rústico; la 3 rústica entra adentro (cerrada y sin brazos).
  Reemplaza a la 2 de `munecas1a3/`. Usa los mismos pasadores que la 3 y la 4. Sin probar en impresora.
- `muneca3Rustica/`: la muñeca 3 (100 mm) con encastre rústico; la 4 entra adentro (cerrada y sin brazos).
  Reemplaza a la 3 de `munecas1a3/`. Usa los mismos pasadores que la 4. Sin probar en impresora.
- `chicaRustica/`: la muñeca 4 (77,6 mm) con el encastre rústico. Aloja el pendrive. Reemplaza a la 4 anterior.
  Brazos reforzados como los de la 3: si ya está impresa, alcanza con reimprimir `brazo1.stl` y `brazo2.stl`.
  Primero imprimir `prueba_de_encastre.stl` y un pasador.

No están los `*_cerrada.stl` (solo referencia): salen de `python tools/generarMatrioshkaOmnibot.py 155 4 0.6`.
