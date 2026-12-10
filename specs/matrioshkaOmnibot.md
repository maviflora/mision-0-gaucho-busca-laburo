# Matrioshka del Omnibot 5402 (paso 3: muñecas huecas que se abren y se anidan)

## Objetivo
Set de muñecas huecas del Omnibot pelado (el modelo de `specs/omnibot5402Stl.md`), cada una más chica que la anterior,
que entran una dentro de la otra. La más chica guarda un pendrive de **60 × 15 × 10 mm**.

## Decisiones de Mavi
- **Apertura:** dos mitades **frente / espalda** (como las cáscaras del juguete real).
- **Brazos:** pegaditos al cuerpo y con detalle, pero **solo la muñeca exterior los lleva fijos**. Las interiores van sin brazos y los suyos vienen **aparte, encastrables** (espiga + agujero en el costado).
- **Tamaño:** la muñeca más grande de **no más de 100 mm** de alto.

## Cómo se resuelve
1. **Modelo compacto.** Se parte del Omnibot completo y se le hacen tres cambios:
   - se le cortan las ruedas (la base queda plana para imprimir);
   - los brazos se aplastan como **relieve** (espesor ×0,18, manos apoyadas contra el costado del bloque frontal y acortadas ×0,45);
   - se escala para que el alto sea el pedido.
2. **Vaciado.** Pared constante de **1,6 mm**. El hueco es el cuerpo (base, torso, cabeza) achicado 1,6 mm; **los brazos
   fijos de la exterior quedan macizos** (son relieve sobre la cáscara, no tienen hueco propio).
3. **Anidado.** La muñeca siguiente es el cuerpo **sin brazos**, achicado por un factor `k` (el mayor que entra con **0,6 mm de
   holgura**), apoyada en el piso del hueco. `k` se busca por bisección con una grilla de vóxeles de 0,5 mm.
4. **Corte frente / espalda.** Plano `y = y_corte`. Se elige el plano más cercano al centro por el que cada mitad se
   puede sacar **recta hacia adelante o hacia atrás sin chocar con la muñeca de adentro** (se verifica barriendo cada
   mitad en vóxeles). Cierra con una **lengüeta** de 0,4 mm en la mitad de adelante que entra en una **ranura** de
   0,7 mm en la de atrás (1,2 mm de profundidad).
5. **Brazos sueltos.** Cada muñeca interior tiene dos brazos aparte (`muneca{N}_brazo1/2.stl`): el brazo sin la parte que se
   metía en el cuerpo y con una espiga de ⌀2 mm que entra en un agujero de ⌀2,3 mm en el costado del torso.
6. **Pendrive.** El bolsillo es hueco libre dentro de la muñeca más chica. El generador prueba acostado, de canto y parado, y busca el lugar más bajo y verifica que entran 60,6 × 15,6 × 10,6 mm (0,3 mm de aire por lado).

## Salidas (`exports/matrioshkaOmnibot/`)
Por muñeca `N`: `muneca{N}_frente.stl`, `muneca{N}_espalda.stl`, `muneca{N}_cerrada.stl` (referencia) y, en las interiores, `muneca{N}_brazo1.stl` y `muneca{N}_brazo2.stl`, más
`vistaCerrada.png`, `vistaAbierta.png` y un `resumen.txt` con alturas, factor `k`, plano de corte y lugar del pendrive.
Imprimir cada mitad con la cara del corte apoyada en la cama.

## Criterios de aceptación (`tests/test_matrioshka_omnibot.py`)
1. Cada muñeca tiene dos mitades (frente y espalda), cada una hermética y con volumen positivo.
2. La muñeca más grande mide entre 99 y 100,5 mm de alto; cada una es más chica que la anterior.
3. Está **hueca**: el volumen de la cáscara es menos de la mitad del de la silueta.
4. **Anidado:** todos los vértices de la muñeca `N+1` (puesta en su lugar) quedan dentro de la silueta de la `N` y fuera
   de su cáscara, o sea, caen en el hueco.
5. **Se abre:** con las mitades separadas 40 mm (adelante y atrás), la muñeca de adentro no toca ninguna mitad.
6. Las mitades encastran: ningún vértice de la mitad de adelante cae dentro de la de atrás.
7. **Pendrive:** una caja de 60 × 15 × 10 mm (más holgura) cabe en el hueco de la muñeca más chica sin tocar la cáscara.
8. Solo la exterior lleva brazos y quedan pegados (su ancho no supera el de la base); la interior mide lo que su base.
8b. Los brazos de las interiores vienen aparte, herméticos, con la espiga en el lugar del agujero que tiene el cuerpo.
9. Detalle: la cáscara conserva el detalle fino (más de 60 mil triángulos entre las dos muñecas).
10. El STL se escribe y se lee de vuelta con la misma cantidad de triángulos.

## Set de 4 muñecas
`python tools/generarMatrioshkaOmnibot.py 155 4 0.6` deja en `exports/matrioshkaOmnibot_4munecas/` cuatro muñecas de
**155, 125, 100 y 78 mm** de alto (factores 0,806 / 0,801 / 0,776). La cuarta aloja el pendrive parado.
Es la misma cadena que el set de 2 (la tercera de 4 es la de 100 mm). Esta tanda se generó con el generador, pero
los tests (`test_matrioshka_omnibot.py`) solo corren el set de 2.

## Encastre rústico (solo la muñeca chica, por ahora)
Mavi imprimió la muñeca 4: el tamaño va bien y el pendrive entra sobrado, pero la lengüeta (0,4 mm) y las espigas
(⌀2 mm) salieron mal impresas y no encastran. `python tools/generarMunecaChicaRustica.py` deja en
`exports/matrioshkaOmnibot_chica/` la misma muñeca (77,6 mm) con:
- **Mitades de cara plana**, unidas por **4 pasadores cuadrados sueltos** de 3,5 × 3,5 × 8 mm en agujeros de 3,8 mm,
  abrazados por tacos que se meten hacia adentro desde la pared.
- **Brazos más gruesos** (≥3,5 mm) con la espalda plana, cada uno con un pasador de 6 mm a un asiento plano de la espalda.
- `pasadores.stl` (6 + 2 de repuesto), `pasadores_apretados.stl` (3,65 mm), `prueba_de_encastre.stl` (un agujero suelto
  para probar el ajuste) y `pasadores.png` (explicación).
- Imprimir mitades con el corte contra la cama, brazos con la cara plana contra la cama y pasadores acostados.

Criterios (`tests/test_encastre_rustico.py`): mismo alto; piezas herméticas y de un solo cuerpo; cara de corte plana;
pasador ≥3 mm con 0,1–0,25 mm de aire por lado; agujeros enfrentados en cuerpo, mitades y brazos; el pendrive entra.
El ajuste real **no está probado en impresora**. Las muñecas 1 a 3 siguen con el encastre anterior.

## Límite conocido
Con la más grande en 100 mm entran **2 muñecas**: el pendrive pide una muñeca de al menos ~70 mm y cada una es
~0,78–0,8 de la anterior. Para N muñecas la más grande tiene que medir ~ 70 / 0,78^(N-1) mm (3 → ~115, 4 → ~150).
Los tests tardan unos 3 minutos (vóxeles y booleanas) y la exportación con grilla fina, varios minutos más por muñeca.

## Dónde quedan los archivos en el repo
`exports/` no se versiona. La última tanda imprimible está copiada en `assets/Gaucho/mamushkas/` (ver su `LEEME.md`);
`.vercelignore` la deja fuera del despliegue. Al regenerar una tanda hay que volver a copiarla.
