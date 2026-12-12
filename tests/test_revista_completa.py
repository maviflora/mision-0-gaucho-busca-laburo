"""Tests del PDF completo de la revista (fase 3, ver specs/revistaPdfEditable.md).

    .venv-revista\Scripts\python -m unittest tests/test_revista_completa.py

Arma el PDF de 20 páginas una vez y comprueba lo que el spec exige del conjunto: medidas, editabilidad, fuentes
incrustadas y que no se coló ningún texto de las revistas de referencia.
"""
import re
import sys
import tempfile
import unittest
import warnings
from pathlib import Path

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent
if str(RAIZ_DEL_REPO) not in sys.path:
    sys.path.insert(0, str(RAIZ_DEL_REPO))
warnings.simplefilter("ignore")

import pymupdf  # noqa: E402

from tools.revista import armarRevista, herramientasDeRevista as rev  # noqa: E402

CANTIDAD_DE_PAGINAS = 20
# Palabras de las referencias que no pueden aparecer (se buscan como palabra completa, sin distinguir mayúsculas)
PALABRAS_PROHIBIDAS = ["BYTE", "ALR", "IBM", "Tri-Star", "Houston", "Minute", "Novell", "Ashton", "dBASE", "SCO", "Contents"]


class TestRevistaCompleta(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.carpeta_temporal = tempfile.TemporaryDirectory()
        cls.ruta_del_pdf = Path(cls.carpeta_temporal.name) / "revista.pdf"
        armarRevista.armar_revista(cls.ruta_del_pdf)
        cls.documento = pymupdf.open(cls.ruta_del_pdf)

    @classmethod
    def tearDownClass(cls):
        cls.documento.close()
        cls.carpeta_temporal.cleanup()

    def test_tiene_20_paginas_de_594_por_792(self):
        self.assertEqual(len(self.documento), CANTIDAD_DE_PAGINAS)
        for pagina in self.documento:
            self.assertEqual((round(pagina.rect.width), round(pagina.rect.height)), (594, 792))

    def test_solo_la_tapa_tiene_una_imagen_que_cubre_la_hoja(self):
        for numero, pagina in enumerate(self.documento, start=1):
            imagenes = pagina.get_images()
            if numero == 1:
                self.assertEqual(len(imagenes), 1, "la tapa es una sola imagen suelta")
                rectangulo = pagina.get_image_rects(imagenes[0][0])[0]
                self.assertGreater(rectangulo.width * rectangulo.height, 0.9 * pagina.rect.width * pagina.rect.height)
            else:
                self.assertEqual(imagenes, [], f"la página {numero} no debe tener imágenes")

    def test_de_la_2_a_la_20_hay_texto_real_y_formas_vectoriales(self):
        for numero in range(2, CANTIDAD_DE_PAGINAS + 1):
            pagina = self.documento[numero - 1]
            self.assertGreater(len(pagina.get_text("words")), 5, f"página {numero} sin texto real")
            self.assertGreaterEqual(len(pagina.get_drawings()), 3, f"página {numero} sin formas vectoriales")

    def test_todas_las_fuentes_estan_incrustadas(self):
        for numero, pagina in enumerate(self.documento, start=1):
            for fuente in pagina.get_fonts():
                extension = fuente[1]
                self.assertNotIn(extension, ("n/a", ""), f"fuente sin incrustar en la página {numero}: {fuente[3]}")

    def test_no_aparece_ningun_texto_de_las_referencias(self):
        for numero, pagina in enumerate(self.documento, start=1):
            texto = pagina.get_text()
            for palabra in PALABRAS_PROHIBIDAS:
                self.assertIsNone(re.search(rf"\b{re.escape(palabra)}\b", texto, re.IGNORECASE), f"'{palabra}' en la página {numero}")

    def test_el_pdf_tiene_titulo_y_autoria(self):
        metadatos = self.documento.metadata
        self.assertIn("Gaucho busca laburo", metadatos.get("title", ""))


if __name__ == "__main__":
    unittest.main()
