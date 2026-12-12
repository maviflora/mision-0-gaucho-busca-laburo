r"""Tests de la tanda 1 de la revista: portada (p1) y pares 2-3, 4-5 y 6-7 (ver specs/revistaPdfEditable.md).

Se corren desde la raíz del repo:

    .venv-revista\Scripts\python -m unittest tests/test_revista_tanda1.py

Cada página se dibuja sola en un PDF de una hoja y se verifica con PyMuPDF.
"""
import importlib
import json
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

from tools.revista import herramientasDeRevista as rev  # noqa: E402

ANCHO_PAGINA_PT = 594
ALTO_PAGINA_PT = 792
MARGEN_EXTERIOR_PT = 36
TOLERANCIA_PT = 2
Y_INFERIOR_DEL_TITULAR_QUE_CRUZA_PT = 170

# Módulo y número de página de cada hoja de la tanda.
HOJAS_DE_LA_TANDA = [
    ("portada", 1), ("par02_03", 2), ("par02_03", 3), ("par04_05", 4),
    ("par04_05", 5), ("par06_07", 6), ("par06_07", 7),
]
PARES_DE_LA_TANDA = [(2, 3), (4, 5), (6, 7)]

# Frases de BYTE y de los avisos de referencia que no pueden aparecer en ninguna hoja.
FRASES_PROHIBIDAS = [
    "BYTE", "ALR", "IBM", "PS/2", "Tri-Star", "Generic CADD", "Open Desktop", "SCO", "Ashton",
    "dBASE", "Houston", "Minute", "Novell", "Contents",
]


def _dibujar_hoja(nombre_del_modulo: str, numero_de_pagina: int, ruta_pdf: Path) -> pymupdf.Document:
    """Dibuja UNA hoja en un PDF de prueba y lo abre con PyMuPDF."""
    modulo = importlib.import_module(f"tools.revista.paginas.{nombre_del_modulo}")
    lienzo = rev.nuevo_pdf(ruta_pdf, f"Prueba página {numero_de_pagina}")
    getattr(modulo, f"dibujar_pagina_{numero_de_pagina:02d}")(lienzo)
    lienzo.showPage()
    lienzo.save()
    return pymupdf.open(str(ruta_pdf))


class TestHojasDeLaTanda1(unittest.TestCase):
    """Chequeos comunes a cada hoja de la tanda."""

    @classmethod
    def setUpClass(cls):
        cls.carpeta = tempfile.TemporaryDirectory()
        cls.hojas = {}
        for modulo, numero in HOJAS_DE_LA_TANDA:
            cls.hojas[numero] = _dibujar_hoja(modulo, numero, Path(cls.carpeta.name) / f"p{numero}.pdf")
        tokens = json.loads(rev.RUTA_DE_TOKENS.read_text(encoding="utf-8"))
        cls.nombres_de_fuentes_permitidas = {t["nombrePostScript"] for t in tokens["tipografias"]}

    @classmethod
    def tearDownClass(cls):
        for documento in cls.hojas.values():
            documento.close()
        cls.carpeta.cleanup()

    def _hoja(self, numero):
        return self.hojas[numero][0]

    def test_cada_hoja_mide_594_por_792(self):
        for numero, documento in self.hojas.items():
            with self.subTest(pagina=numero):
                self.assertEqual(len(documento), 1)
                self.assertAlmostEqual(documento[0].rect.width, ANCHO_PAGINA_PT, places=1)
                self.assertAlmostEqual(documento[0].rect.height, ALTO_PAGINA_PT, places=1)

    def test_las_hojas_con_maqueta_tienen_texto_real_y_formas_vectoriales(self):
        for numero in range(2, 8):
            with self.subTest(pagina=numero):
                self.assertGreater(len(self._hoja(numero).get_text("blocks")), 1)
                self.assertGreater(len(self._hoja(numero).get_drawings()), 3)

    def test_solo_la_portada_tiene_una_imagen_y_cubre_toda_la_hoja(self):
        imagenes_de_la_portada = self._hoja(1).get_image_info()
        self.assertEqual(len(imagenes_de_la_portada), 1)
        rectangulo = pymupdf.Rect(imagenes_de_la_portada[0]["bbox"])
        self.assertGreater(rectangulo.width * rectangulo.height, 0.9 * ANCHO_PAGINA_PT * ALTO_PAGINA_PT)
        for numero in range(2, 8):
            with self.subTest(pagina=numero):
                self.assertEqual(self._hoja(numero).get_images(), [])

    def test_las_fuentes_son_de_tokens_y_estan_incrustadas(self):
        for numero in range(2, 8):
            for fuente in self._hoja(numero).get_fonts():
                nombre, extension = fuente[3], fuente[1]
                with self.subTest(pagina=numero, fuente=nombre):
                    self.assertNotEqual(extension, "n/a", "fuente sin incrustar")
                    self.assertIn(nombre.split("+")[-1], self.nombres_de_fuentes_permitidas)

    def test_ningun_texto_viene_de_byte_ni_de_los_avisos_de_referencia(self):
        for numero in range(2, 8):
            texto = self._hoja(numero).get_text()
            for frase in FRASES_PROHIBIDAS:
                with self.subTest(pagina=numero, frase=frase):
                    # Se busca la frase como palabra completa (así "SCO" no salta por "discos").
                    self.assertIsNone(re.search(r"" + re.escape(frase) + r"", texto, re.IGNORECASE))

    def test_el_indice_se_llama_sumario(self):
        self.assertIn("Sumario", self._hoja(2).get_text())

    def test_no_hay_texto_fuera_de_la_hoja(self):
        hoja_completa = pymupdf.Rect(-1, -1, ANCHO_PAGINA_PT + 1, ALTO_PAGINA_PT + 1)
        for numero in range(2, 8):
            for palabra in self._hoja(numero).get_text("words"):
                es_del_titular_que_cruza = numero in (6, 7) and palabra[3] <= Y_INFERIOR_DEL_TITULAR_QUE_CRUZA_PT
                if es_del_titular_que_cruza:
                    continue   # el titular del par 6-7 es texto real que sobresale de la hoja, a propósito
                with self.subTest(pagina=numero, palabra=palabra[4]):
                    self.assertTrue(hoja_completa.contains(pymupdf.Rect(palabra[:4])))

    def test_las_paginas_con_maqueta_llevan_la_fecha_agosto_1984_en_el_pie(self):
        for numero in (2, 3, 5, 6, 7):
            with self.subTest(pagina=numero):
                self.assertIn("AGOSTO1984", self._hoja(numero).get_text().replace(" ", ""))

    def test_los_margenes_exteriores_de_cada_par_son_espejados(self):
        for izquierda, derecha in PARES_DE_LA_TANDA:
            palabras_izq = self._hoja(izquierda).get_text("words")
            palabras_der = self._hoja(derecha).get_text("words")
            margen_izquierdo = min(p[0] for p in palabras_izq)
            margen_derecho = ANCHO_PAGINA_PT - max(p[2] for p in palabras_der)
            with self.subTest(par=(izquierda, derecha)):
                self.assertAlmostEqual(margen_izquierdo, MARGEN_EXTERIOR_PT, delta=TOLERANCIA_PT)
                self.assertAlmostEqual(margen_derecho, MARGEN_EXTERIOR_PT, delta=TOLERANCIA_PT)

    def test_las_funciones_de_pagina_no_llaman_a_showpage(self):
        # Si alguna llamara a showPage(), el PDF de prueba tendría 2 hojas (el test de medidas lo cubre);
        # acá se confirma además que el lienzo no quedó con páginas de más.
        for numero, documento in self.hojas.items():
            self.assertEqual(documento.page_count, 1, f"la hoja {numero} cerró páginas por su cuenta")


if __name__ == "__main__":
    unittest.main()
