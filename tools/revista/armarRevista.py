"""Arma el PDF completo de la revista "Gaucho busca laburo!" (20 páginas de 594 x 792 pt).

Uso (desde la raíz del repo):

    .venv-revista\Scripts\python -m tools.revista.armarRevista

Escribe docs/revista/pdf/revistaGauchoEditable.pdf. Cada página sale de un módulo de tools/revista/paginas/
(una función `dibujar_pagina_NN(lienzo)` por hoja); acá solo se las llama en orden y se pasa de hoja.
La página 1 es la tapa, de la 2 a la 19 van los pares (2-3, 4-5, ... 18-19) y la 20 es la contratapa.
Spec: specs/revistaPdfEditable.md
"""
from pathlib import Path

from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import (
    contratapa, par02_03, par04_05, par06_07, par08_09, par10_11, par12_13, par14_15, par16_17, par18_19, portada,
)

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent.parent
RUTA_DEL_PDF_FINAL = RAIZ_DEL_REPO / "docs" / "revista" / "pdf" / "revistaGauchoEditable.pdf"
TITULO_DEL_PDF = "Gaucho busca laburo! (revista, versión editable)"

# Las 20 hojas en orden: (número de página, función que la dibuja)
HOJAS_EN_ORDEN = [
    (1, portada.dibujar_pagina_01),
    (2, par02_03.dibujar_pagina_02), (3, par02_03.dibujar_pagina_03),
    (4, par04_05.dibujar_pagina_04), (5, par04_05.dibujar_pagina_05),
    (6, par06_07.dibujar_pagina_06), (7, par06_07.dibujar_pagina_07),
    (8, par08_09.dibujar_pagina_08), (9, par08_09.dibujar_pagina_09),
    (10, par10_11.dibujar_pagina_10), (11, par10_11.dibujar_pagina_11),
    (12, par12_13.dibujar_pagina_12), (13, par12_13.dibujar_pagina_13),
    (14, par14_15.dibujar_pagina_14), (15, par14_15.dibujar_pagina_15),
    (16, par16_17.dibujar_pagina_16), (17, par16_17.dibujar_pagina_17),
    (18, par18_19.dibujar_pagina_18), (19, par18_19.dibujar_pagina_19),
    (20, contratapa.dibujar_pagina_20),
]


def armar_revista(ruta_del_pdf=RUTA_DEL_PDF_FINAL):
    """Dibuja las 20 hojas en orden y guarda el PDF en `ruta_del_pdf`. Devuelve la ruta."""
    ruta_del_pdf = Path(ruta_del_pdf)
    ruta_del_pdf.parent.mkdir(parents=True, exist_ok=True)
    lienzo = rev.nuevo_pdf(ruta_del_pdf, TITULO_DEL_PDF)
    for _numero, dibujar_hoja in HOJAS_EN_ORDEN:
        dibujar_hoja(lienzo)
        lienzo.showPage()  # las hojas nunca llaman a showPage: lo hace el armador
    lienzo.save()
    return ruta_del_pdf


if __name__ == "__main__":
    print(f"Revista armada en {armar_revista()}")
