# Fuente a partir de la letra de Mavi

Objetivo: una fuente `.otf` (no variable) con la imprenta de Mavi, para subir al Kit de marca de Canva Pro.

## Pasos
1. **Plantilla** (hecha, 10/12/2026): `tools/fuente/armarPlantillaDeLetra.py` genera `docs/fuente/plantillaDeLetra.pdf`
   (3 hojas A4: mayúsculas, minúsculas, números y signos). Tests: `tests/test_fuente_plantilla.py`.
2. **Escaneo**: Mavi la imprime al 100 %, la completa y manda escaneo o foto de frente.
3. **Procesado** (hecho, 10/12/2026): `tools/fuente/armarFuente.py` lee `docs/fuente/plantillaCompletada.pdf` (la tinta viene como
   imagen aparte), calcula el renglón a partir de las propias letras, vectoriza y genera `docs/fuente/LetraDeMavi.ttf` (no variable,
   incrustable), con Á É Í Ó Ú Ü á é í ó ú ü compuestas. Se corre con el Python del sistema (tiene cv2) y
   `PYTHONPATH=.venv-revista/Lib/site-packages` (pymupdf). Tests: `tests/test_fuente_letra_de_mavi.py`.
4. **Prueba** (hecha): `docs/fuente/muestraDeLaLetra.png`. Falta subirla al Kit de marca de Canva.

No están en la plantilla (y por eso tampoco en la fuente): / + = _ # * « » € º ª.

Pendiente de decidir: nombre de la fuente (por defecto, "Letra de Mavi").
