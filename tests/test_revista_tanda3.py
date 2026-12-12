"""Tests de la TANDA 3 de la revista: pares 14-15, 16-17, 18-19 y la contratapa (página 20).

Se corren desde la raíz del repo con el entorno de la revista:

    .venv-revista\\Scripts\\python -m unittest tests/test_revista_tanda3.py

Cada página se dibuja sola en un PDF de prueba de una hoja y se revisa con PyMuPDF.
Ver el contrato de las páginas en specs/revistaPdfEditable.md.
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

from tools.revista import herramientasDeRevista as rev  # noqa: E402
from tools.revista.paginas import contratapa, par14_15, par16_17, par18_19  # noqa: E402

ANCHO_PAGINA_PT = 594
ALTO_PAGINA_PT = 792
# Un titular tan grande es el único texto que puede cruzar el borde de la hoja (el titular que cruza el par).
TAMANO_MINIMO_DE_TITULAR_QUE_CRUZA_PT = 40
FRASES_PROHIBIDAS = ["BYTE", "ALR", "IBM", r"PS/2", "Tri-Star", "Generic CADD", "Open Desktop", "SCO",
                     "Ashton", "dBASE", "Houston", "Minute", "Novell", "Contents"]

# número de página -> función que la dibuja
PAGINAS_DE_LA_TANDA = {
    14: par14_15.dibujar_pagina_14, 15: par14_15.dibujar_pagina_15,
    16: par16_17.dibujar_pagina_16, 17: par16_17.dibujar_pagina_17,
    18: par18_19.dibujar_pagina_18, 19: par18_19.dibujar_pagina_19,
    20: contratapa.dibujar_pagina_20,
}


def _dibujar_en_un_pdf(funcion_de_la_pagina, carpeta: Path, nombre: str):
    """Dibuja UNA página en un PDF de prueba (como lo hará el armador) y lo abre con PyMuPDF."""
    ruta = carpeta / f"{nombre}.pdf"
    lienzo = rev.nuevo_pdf(ruta, "Prueba tanda 3")
    funcion_de_la_pagina(lienzo)
    lienzo.showPage()
    lienzo.save()
    return pymupdf.open(str(ruta))


def _spans_sin_recorte(pagina) -> list:
    """Spans de texto de la página, incluidos los que sobresalen de la hoja (sin el recorte por defecto)."""
    spans = []
    diccionario = pagina.get_text("dict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE)
    for bloque in diccionario["blocks"]:
        for linea in bloque.get("lines", []):
            spans.extend(span for span in linea["spans"] if span["text"].strip())
    return spans


class TestPaginasDeLaTanda3(unittest.TestCase):
    """Reglas generales que cumple cada una de las 7 páginas."""

    @classmethod
    def setUpClass(cls):
        cls.carpeta_temporal = tempfile.TemporaryDirectory()
        carpeta = Path(cls.carpeta_temporal.name)
        cls.documentos = {numero: _dibujar_en_un_pdf(funcion, carpeta, f"pagina{numero}")
                          for numero, funcion in PAGINAS_DE_LA_TANDA.items()}
        cls.nombres_de_fuente_permitidos = {t["nombrePostScript"] for t in rev.cargar_tokens()["tipografias"]}
        cls.rgb_permitidos = {tuple(round(canal / 255, 2) for canal in color["rgb"])
                              for color in rev.cargar_tokens()["colores"]}

    @classmethod
    def tearDownClass(cls):
        for documento in cls.documentos.values():
            documento.close()
        cls.carpeta_temporal.cleanup()

    def _por_pagina(self):
        for numero, documento in self.documentos.items():
            with self.subTest(pagina=numero):
                yield numero, documento[0]

    def test_cada_pagina_mide_594_por_792_y_es_una_sola_hoja(self):
        for numero, documento in self.documentos.items():
            with self.subTest(pagina=numero):
                self.assertEqual(len(documento), 1)
                self.assertEqual((documento[0].rect.width, documento[0].rect.height), (ANCHO_PAGINA_PT, ALTO_PAGINA_PT))

    def test_el_texto_es_real_y_hay_formas_vectoriales(self):
        for _numero, pagina in self._por_pagina():
            self.assertGreaterEqual(len(pagina.get_text("blocks")), 3)
            self.assertGreaterEqual(len(pagina.get_drawings()), 3)

    def test_no_hay_imagenes_en_ninguna_pagina_de_la_tanda(self):
        for _numero, pagina in self._por_pagina():
            self.assertEqual(pagina.get_images(), [])

    def test_solo_se_usan_fuentes_de_tokens_y_vienen_incrustadas(self):
        for _numero, pagina in self._por_pagina():
            fuentes = pagina.get_fonts()
            self.assertGreater(len(fuentes), 0)
            for fuente in fuentes:
                nombre_sin_prefijo = fuente[3].split("+")[-1]
                self.assertIn(nombre_sin_prefijo, self.nombres_de_fuente_permitidos)
                self.assertNotEqual(fuente[1], "n/a", "fuente sin incrustar: " + fuente[3])

    def test_los_colores_de_las_formas_son_de_tokens(self):
        for _numero, pagina in self._por_pagina():
            for dibujo in pagina.get_drawings():
                for clave in ("fill", "color"):
                    color = dibujo.get(clave)
                    if color is not None:
                        self.assertIn(tuple(round(canal, 2) for canal in color), self.rgb_permitidos,
                                      f"color {clave} fuera de tokens: {color}")

    def test_ningun_texto_viene_de_byte_ni_de_los_avisos_de_referencia(self):
        for _numero, pagina in self._por_pagina():
            texto = pagina.get_text()
            for frase in FRASES_PROHIBIDAS:
                self.assertIsNone(re.search(rf"\b{frase}\b", texto, re.IGNORECASE), f"frase prohibida: {frase}")

    def test_el_texto_no_sale_de_la_hoja_salvo_los_titulares_que_cruzan_el_par(self):
        for _numero, pagina in self._por_pagina():
            for span in _spans_sin_recorte(pagina):
                if span["size"] >= TAMANO_MINIMO_DE_TITULAR_QUE_CRUZA_PT:
                    continue
                x0, y0, x1, y1 = span["bbox"]
                self.assertGreaterEqual(x0, -0.5, span["text"])
                self.assertLessEqual(x1, ANCHO_PAGINA_PT + 0.5, span["text"])
                self.assertGreaterEqual(y0, -0.5, span["text"])
                self.assertLessEqual(y1, ALTO_PAGINA_PT + 0.5, span["text"])

    def test_los_margenes_exteriores_son_espejados(self):
        """Hoja par: margen exterior 36 a la izquierda; hoja impar: 36 a la derecha. El texto no los invade."""
        margenes = rev.cargar_tokens()["pagina"]["margenes"]
        exterior, interior = margenes["exteriorPt"], margenes["interiorPt"]
        for numero, pagina in self._por_pagina():
            if numero == 20:
                continue
            spans = [s for s in _spans_sin_recorte(pagina) if s["size"] < TAMANO_MINIMO_DE_TITULAR_QUE_CRUZA_PT]
            minimo_x = min(s["bbox"][0] for s in spans)
            maximo_x = max(s["bbox"][2] for s in spans)
            if numero % 2 == 0:
                self.assertAlmostEqual(minimo_x, exterior, delta=2)
                self.assertLessEqual(maximo_x, ANCHO_PAGINA_PT - interior + 2)
            else:
                self.assertAlmostEqual(ANCHO_PAGINA_PT - maximo_x, exterior, delta=2)
                self.assertGreaterEqual(minimo_x, interior - 2)

    def test_el_pie_dice_agosto_1984_y_trae_el_numero_de_pagina(self):
        for numero, pagina in self._por_pagina():
            if numero == 20:
                continue
            palabras = [p[4] for p in pagina.get_text("words")]
            self.assertIn(str(numero), palabras)
            self.assertIn("AGOSTO", palabras)
            self.assertIn("1984", palabras)


class TestPar14y15CitasEnCajasNegras(unittest.TestCase):
    """Titular didona que cruza el par y 8 cajas negras (2 por hoja y fila) con cita."""

    @classmethod
    def setUpClass(cls):
        cls.carpeta_temporal = tempfile.TemporaryDirectory()
        carpeta = Path(cls.carpeta_temporal.name)
        cls.documento_14 = _dibujar_en_un_pdf(par14_15.dibujar_pagina_14, carpeta, "p14")
        cls.documento_15 = _dibujar_en_un_pdf(par14_15.dibujar_pagina_15, carpeta, "p15")
        cls.hoja_14, cls.hoja_15 = cls.documento_14[0], cls.documento_15[0]
        cls.negro = tuple(round(c / 255, 2) for c in next(
            color["rgb"] for color in rev.cargar_tokens()["colores"] if color["nombre"] == "gauchoTaller"))

    @classmethod
    def tearDownClass(cls):
        cls.documento_14.close()
        cls.documento_15.close()
        cls.carpeta_temporal.cleanup()

    def _cajas_negras(self, pagina):
        return [d for d in pagina.get_drawings()
                if d.get("fill") and tuple(round(c, 2) for c in d["fill"]) == self.negro
                and d["rect"].width > 150 and d["rect"].height > 100]

    def test_hay_8_cajas_negras_en_total_4_por_hoja(self):
        self.assertEqual(len(self._cajas_negras(self.hoja_14)), 4)
        self.assertEqual(len(self._cajas_negras(self.hoja_15)), 4)

    def test_cada_caja_negra_tiene_una_cita_en_blanco_adentro(self):
        for pagina in (self.hoja_14, self.hoja_15):
            for caja in self._cajas_negras(pagina):
                texto_adentro = [s for s in _spans_sin_recorte(pagina)
                                 if caja["rect"].contains(pymupdf.Rect(s["bbox"])) and s["color"] == 0xF4E2C4]
                self.assertGreater(len(texto_adentro), 2, "la caja oscura no tiene cita en crema")

    def test_el_titular_cruza_el_par_y_sobresale_de_cada_hoja(self):
        """Titular de 2 líneas: en la hoja 14 se corta en el borde derecho y en la 15 arranca en el izquierdo."""
        sobresale_14 = [s for s in _spans_sin_recorte(self.hoja_14)
                        if s["size"] >= TAMANO_MINIMO_DE_TITULAR_QUE_CRUZA_PT and s["bbox"][2] > ANCHO_PAGINA_PT]
        sobresale_15 = [s for s in _spans_sin_recorte(self.hoja_15)
                        if s["size"] >= TAMANO_MINIMO_DE_TITULAR_QUE_CRUZA_PT and s["bbox"][0] < 0]
        self.assertEqual(len(sobresale_14), 2)
        self.assertEqual(len(sobresale_15), 2)
        # Cada línea del titular: la hoja 14 trae el comienzo y la 15 el final (una letra puede estar en las dos
        # porque queda partida por el borde); juntas cubren el titular completo.
        porciones_14 = sorted(sobresale_14, key=lambda s: s["bbox"][1])
        porciones_15 = sorted(sobresale_15, key=lambda s: s["bbox"][1])
        for linea, porcion_14, porcion_15 in zip(par14_15.LINEAS_DEL_TITULAR, porciones_14, porciones_15):
            linea_sin_espacios = linea.replace(" ", "")
            comienzo, final = porcion_14["text"].replace(" ", ""), porcion_15["text"].replace(" ", "")
            self.assertTrue(linea_sin_espacios.startswith(comienzo), (linea, comienzo))
            self.assertTrue(linea_sin_espacios.endswith(final), (linea, final))
            self.assertGreaterEqual(len(comienzo) + len(final), len(linea_sin_espacios))

    def test_el_titular_del_par_esta_en_el_mismo_alto_en_las_dos_hojas(self):
        def altos(pagina):
            return sorted(round(s["bbox"][1]) for s in _spans_sin_recorte(pagina)
                          if s["size"] >= TAMANO_MINIMO_DE_TITULAR_QUE_CRUZA_PT)
        self.assertEqual(altos(self.hoja_14), altos(self.hoja_15))


class TestContratapa(unittest.TestCase):
    """Página 20: fondo de la paleta Gaucho, sello chico y el mástil como texto real."""

    @classmethod
    def setUpClass(cls):
        cls.carpeta_temporal = tempfile.TemporaryDirectory()
        cls.documento = _dibujar_en_un_pdf(contratapa.dibujar_pagina_20, Path(cls.carpeta_temporal.name), "p20")
        cls.pagina = cls.documento[0]

    @classmethod
    def tearDownClass(cls):
        cls.documento.close()
        cls.carpeta_temporal.cleanup()

    def test_el_mastil_gaucho_busca_laburo_es_texto_real(self):
        texto = " ".join(self.pagina.get_text().split()).lower()
        self.assertIn("gaucho busca laburo!", texto)

    def test_el_fondo_cubre_toda_la_hoja_con_un_color_gaucho(self):
        fondo = max(self.pagina.get_drawings(), key=lambda d: d["rect"].width * d["rect"].height)
        self.assertGreaterEqual(fondo["rect"].width, ANCHO_PAGINA_PT - 1)
        self.assertGreaterEqual(fondo["rect"].height, ALTO_PAGINA_PT - 1)
        colores_gaucho = {tuple(round(c / 255, 2) for c in color["rgb"])
                          for color in rev.cargar_tokens()["colores"] if color["nombre"].startswith("gaucho")}
        self.assertIn(tuple(round(c, 2) for c in fondo["fill"]), colores_gaucho)

    def test_hay_un_sello_chico_y_un_rotulo(self):
        formas_chicas = [d for d in self.pagina.get_drawings() if 20 < d["rect"].width < 150 and d["rect"].height < 150]
        self.assertGreaterEqual(len(formas_chicas), 1)
        self.assertGreaterEqual(len(self.pagina.get_text("blocks")), 3)


if __name__ == "__main__":
    unittest.main()
