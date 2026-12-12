"""Tests de la tanda 2 de la revista: pares 8-9, 10-11 y 12-13 (fase 2, `tools/revista/paginas/`).

Cada página se dibuja sola en un PDF de prueba de una hoja y se verifica con PyMuPDF.
Se corren con:  .venv-revista\\Scripts\\python -m unittest tests/test_revista_tanda2.py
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
from tools.revista.paginas import auxiliares_tanda2 as aux  # noqa: E402
from tools.revista.paginas import par08_09, par10_11, par12_13  # noqa: E402

ANCHO_PAGINA_PT = 594
ALTO_PAGINA_PT = 792
# Tolerancia (pt) al comparar posiciones de texto contra los márgenes.
TOLERANCIA_PT = 1.5

# Función que dibuja cada página de la tanda.
FUNCIONES_DE_DIBUJO = {
    8: par08_09.dibujar_pagina_08, 9: par08_09.dibujar_pagina_09,
    10: par10_11.dibujar_pagina_10, 11: par10_11.dibujar_pagina_11,
    12: par12_13.dibujar_pagina_12, 13: par12_13.dibujar_pagina_13,
}
PARES = [(8, 9), (10, 11), (12, 13)]

# Frases de BYTE y de los avisos de referencia que no pueden aparecer en ningún texto.
FRASES_PROHIBIDAS = ["BYTE", "ALR", "IBM", "PS/2", "Tri-Star", "Generic CADD", "Open Desktop", "SCO", "Ashton",
                     "dBASE", "Houston", "Minute", "Novell", "Contents", "MICROBYTES", "WHAT'S NEW"]
# Las páginas donde el titular enorme (Anton) cruza el par y puede sobresalir de la hoja.
PAGINAS_CON_TITULAR_QUE_CRUZA = {10, 11}


def _dibujar_una_pagina(numero_de_pagina: int, carpeta: Path):
    """Dibuja la página en un PDF de una hoja y devuelve el documento abierto."""
    ruta = carpeta / f"pagina{numero_de_pagina:02d}.pdf"
    lienzo = rev.nuevo_pdf(ruta, f"Prueba página {numero_de_pagina}")
    FUNCIONES_DE_DIBUJO[numero_de_pagina](lienzo)
    lienzo.showPage()
    lienzo.save()
    return pymupdf.open(str(ruta))


def _spans_de(pagina) -> list:
    """Todos los spans de texto de la página (con fuente, tamaño y caja)."""
    return [span for bloque in pagina.get_text("dict")["blocks"] if bloque.get("type") == 0
            for linea in bloque["lines"] for span in linea["spans"]]


def _sin_prefijo_de_subset(nombre_de_fuente: str) -> str:
    """'ABCDEF+PTSerif-Regular' -> 'PTSerif-Regular'."""
    return re.sub(r"^[A-Z]{6}\+", "", nombre_de_fuente)


class _PaginasDibujadas:
    """Base común (no es un TestCase): dibuja las seis páginas una sola vez por clase de tests."""

    @classmethod
    def setUpClass(cls):
        cls.carpeta_temporal = tempfile.TemporaryDirectory()
        cls.documentos = {n: _dibujar_una_pagina(n, Path(cls.carpeta_temporal.name)) for n in FUNCIONES_DE_DIBUJO}
        cls.fuentes_permitidas = {t["nombrePostScript"] for t in rev.cargar_tokens()["tipografias"]}
        cls.colores_permitidos = {tuple(round(canal, 3) for canal in rev.color_rgb(c["nombre"]))
                                  for c in rev.cargar_tokens()["colores"]}

    @classmethod
    def tearDownClass(cls):
        for documento in cls.documentos.values():
            documento.close()
        cls.carpeta_temporal.cleanup()

    def _por_pagina(self):
        """Recorre (número, página) de las seis hojas; si un chequeo falla, el mensaje de pytest/unittest
        muestra el valor, y los tests identifican la página con `self.pagina_en_prueba`."""
        for numero, documento in self.documentos.items():
            self.pagina_en_prueba = numero
            yield numero, documento[0]


class TestPaginasDeLaTanda2(_PaginasDibujadas, unittest.TestCase):
    """Chequeos que valen para las seis páginas."""

    def test_cada_pagina_mide_594_por_792(self):
        for _numero, pagina in self._por_pagina():
            self.assertEqual(len(pagina.parent), 1)
            self.assertAlmostEqual(pagina.rect.width, ANCHO_PAGINA_PT, places=1)
            self.assertAlmostEqual(pagina.rect.height, ALTO_PAGINA_PT, places=1)

    def test_el_texto_se_extrae_en_varios_bloques(self):
        for _numero, pagina in self._por_pagina():
            bloques = [b for b in pagina.get_text("blocks") if b[4].strip()]
            self.assertGreater(len(bloques), 8)

    def test_hay_formas_vectoriales(self):
        for _numero, pagina in self._por_pagina():
            self.assertGreater(len(pagina.get_drawings()), 5)

    def test_no_hay_imagenes(self):
        for _numero, pagina in self._por_pagina():
            self.assertEqual(pagina.get_images(), [])

    def test_solo_fuentes_de_los_tokens_y_todas_incrustadas(self):
        for _numero, pagina in self._por_pagina():
            fuentes = pagina.get_fonts()
            self.assertGreater(len(fuentes), 0)
            for fuente in fuentes:
                nombre = _sin_prefijo_de_subset(fuente[3])
                self.assertIn(nombre, self.fuentes_permitidas)
                self.assertNotEqual(fuente[1], "n/a", "fuente sin incrustar: " + nombre)

    def test_ningun_texto_viene_de_byte_ni_de_los_avisos_de_referencia(self):
        for _numero, pagina in self._por_pagina():
            texto = pagina.get_text()
            texto_sin_espacios = texto.replace(" ", "")
            for frase in FRASES_PROHIBIDAS:
                self.assertNotIn(frase.replace(" ", ""), texto_sin_espacios, f"aparece '{frase}'")

    def test_los_colores_de_las_formas_son_de_los_tokens(self):
        for _numero, pagina in self._por_pagina():
            for dibujo in pagina.get_drawings():
                for clave in ("fill", "color"):
                    color = dibujo.get(clave)
                    if color is not None:
                        self.assertIn(tuple(round(canal, 3) for canal in color), self.colores_permitidos)

    def test_ningun_texto_queda_fuera_de_la_hoja_salvo_los_titulares_que_cruzan(self):
        for numero, pagina in self._por_pagina():
            for span in _spans_de(pagina):
                es_titular_enorme = _sin_prefijo_de_subset(span["font"]) == "Anton-Regular" and span["size"] >= 60
                if numero in PAGINAS_CON_TITULAR_QUE_CRUZA and es_titular_enorme:
                    continue
                x0, y0, x1, y1 = span["bbox"]
                self.assertGreaterEqual(x0, -TOLERANCIA_PT, span["text"])
                self.assertLessEqual(x1, ANCHO_PAGINA_PT + TOLERANCIA_PT, span["text"])
                self.assertGreaterEqual(y0, -TOLERANCIA_PT, span["text"])
                self.assertLessEqual(y1, ALTO_PAGINA_PT + TOLERANCIA_PT, span["text"])

    def test_cada_pagina_tiene_pie_con_su_numero_y_la_fecha(self):
        for numero, pagina in self._por_pagina():
            texto = pagina.get_text().replace(" ", "").replace("\n", "")
            self.assertIn("AGOSTO1984", texto)
            self.assertIn(str(numero), texto)

    def test_los_margenes_exteriores_de_cada_par_son_espejados(self):
        """Ningún texto (salvo los titulares que cruzan) invade el margen exterior de su hoja."""
        margenes = rev.cargar_tokens()["pagina"]["margenes"]
        for izquierda, derecha in PARES:
            for numero in (izquierda, derecha):
                spans = [s for s in _spans_de(self.documentos[numero][0])
                         if not (_sin_prefijo_de_subset(s["font"]) == "Anton-Regular" and s["size"] >= 60)]
                with self.subTest(pagina=numero):
                    if numero == izquierda:
                        self.assertGreaterEqual(min(s["bbox"][0] for s in spans), margenes["exteriorPt"] - TOLERANCIA_PT)
                    else:
                        self.assertLessEqual(max(s["bbox"][2] for s in spans),
                                             ANCHO_PAGINA_PT - margenes["exteriorPt"] + TOLERANCIA_PT)

    def test_el_pie_de_cada_par_esta_pegado_a_su_margen_exterior(self):
        margenes = rev.cargar_tokens()["pagina"]["margenes"]
        for izquierda, derecha in PARES:
            pie_izquierdo = [s for s in _spans_de(self.documentos[izquierda][0]) if s["bbox"][1] > ALTO_PAGINA_PT - 50]
            pie_derecho = [s for s in _spans_de(self.documentos[derecha][0]) if s["bbox"][1] > ALTO_PAGINA_PT - 50]
            with self.subTest(par=(izquierda, derecha)):
                self.assertAlmostEqual(min(s["bbox"][0] for s in pie_izquierdo), margenes["exteriorPt"], delta=2)
                self.assertAlmostEqual(max(s["bbox"][2] for s in pie_derecho),
                                       ANCHO_PAGINA_PT - margenes["exteriorPt"], delta=2)


def _rellenos_de(pagina) -> list:
    """Lista de (color redondeado, rectángulo) de todas las formas con relleno de la página."""
    return [(tuple(round(c, 3) for c in d["fill"]), d["rect"]) for d in pagina.get_drawings() if d.get("fill")]


def _color(nombre: str) -> tuple:
    return tuple(round(canal, 3) for canal in rev.color_rgb(nombre))


# Nota (paleta Gaucho): los colores que acá se llaman "verde", "bordo" y "amarillo" por las referencias de BYTE son hoy
# celeste, marrón sombrero y crema sucio / sol suave; las pruebas buscan los colores nuevos de tokens.json.
class TestPar08_09(_PaginasDibujadas, unittest.TestCase):
    """Aviso verde (8) y sección de novedades chicas (9)."""

    def test_pagina_8_tiene_fondo_verde_a_sangre_y_panel_crema_enmarcado(self):
        rellenos = _rellenos_de(self.documentos[8][0])
        verdes = [r for c, r in rellenos if c == _color("gauchoCeleste")]
        cremas = [r for c, r in rellenos if c == _color("gauchoCremaSucio")]
        self.assertTrue(any(r.width >= ANCHO_PAGINA_PT - 1 and r.height >= ALTO_PAGINA_PT - 1 for r in verdes))
        self.assertTrue(any(300 < r.width < ANCHO_PAGINA_PT and r.height > 500 for r in cremas))

    def test_pagina_8_tiene_titular_marron_sombrero_tres_precios_y_cajas(self):
        spans = _spans_de(self.documentos[8][0])
        self.assertTrue(any(s["size"] >= 40 and s["color"] == 0x523823 for s in spans), "falta el titular marrón sombrero")
        precios = [s for s in spans if _sin_prefijo_de_subset(s["font"]) == "Bevan-Regular" and abs(s["size"] - 18) < 0.1]
        self.assertGreaterEqual(len(precios), 3)

    def test_pagina_9_tiene_titulo_de_seccion_regla_roja_y_tres_columnas(self):
        pagina = self.documentos[9][0]
        self.assertIn("MICROLABURO", pagina.get_text())
        rojas = [r for c, r in _rellenos_de(pagina)] + [d["rect"] for d in pagina.get_drawings()
                                                         if d.get("color") == tuple(rev.color_rgb("gauchoRojoOjos"))]
        self.assertTrue(rojas)
        columnas = {round(b[0]) for b in pagina.get_text("blocks") if 170 < b[1] < 330 and len(b[4]) > 100}
        self.assertEqual(len(columnas), 3)

    def test_pagina_9_tiene_capitular_roja_foto_y_recuadro_amarillo_de_epigrafe(self):
        pagina = self.documentos[9][0]
        capitulares = [s for s in _spans_de(pagina) if s["size"] == 40 and s["color"] == 0x0A2B46]
        self.assertEqual(len(capitulares), 1)
        amarillos = [r for c, r in _rellenos_de(pagina) if c == _color("gauchoCremaSucio")]
        self.assertEqual(len(amarillos), 1)
        self.assertGreater(amarillos[0].height, 250)
        self.assertIn("FOTO", pagina.get_text().replace(" ", ""))


class TestPar10_11(_PaginasDibujadas, unittest.TestCase):
    """Titular enorme que cruza el par y grilla de 8 imágenes."""

    def _titulares(self, numero):
        return [s for s in _spans_de(self.documentos[numero][0])
                if _sin_prefijo_de_subset(s["font"]) == "Anton-Regular" and s["size"] >= 60]

    def test_el_titular_en_anton_esta_en_las_dos_hojas(self):
        self.assertGreaterEqual(len(self._titulares(10)), 2)
        self.assertGreaterEqual(len(self._titulares(11)), 2)

    def test_el_titular_cruza_el_borde_interior_de_cada_hoja(self):
        """En la hoja izquierda el texto llega al borde derecho y en la derecha empieza en el izquierdo."""
        self.assertGreater(max(s["bbox"][2] for s in self._titulares(10)), ANCHO_PAGINA_PT - 20)
        self.assertLess(min(s["bbox"][0] for s in self._titulares(11)), 20)

    def test_el_titular_continua_igual_a_los_dos_lados_del_borde(self):
        """Lo que se ve a la izquierda más lo que se ve a la derecha reconstruye la línea entera."""
        lineas = aux.LINEAS_DEL_TITULAR_SUPERIOR
        texto_izquierdo = "".join(s["text"] for s in self._titulares(10)).replace(" ", "")
        texto_derecho = "".join(s["text"] for s in self._titulares(11)).replace(" ", "")
        completo = "".join(lineas).replace(" ", "").upper()
        self.assertIn(completo[:5], texto_izquierdo)
        self.assertIn(completo[-5:], texto_derecho)

    def test_hay_8_placeholders_de_foto_y_8_epigrafes(self):
        fotos, epigrafes = 0, 0
        for numero in (10, 11):
            pagina = self.documentos[numero][0]
            fotos += pagina.get_text().replace(" ", "").count("FOTO")
            epigrafes += len([s for s in _spans_de(pagina)
                              if _sin_prefijo_de_subset(s["font"]) == "EBGaramond-Italic" and s["size"] == 8])
        self.assertEqual(fotos, 8)
        self.assertGreaterEqual(epigrafes, 8)

    def test_la_grilla_es_de_2_filas_por_4_columnas_en_el_par(self):
        """Cada hoja tiene 2 columnas x 2 filas de fotos (4 en total por hoja)."""
        for numero in (10, 11):
            grises = [r for c, r in _rellenos_de(self.documentos[numero][0])
                      if c == _color("fotoPlaceholder") and r.width > 150 and r.height > 120]
            with self.subTest(pagina=numero):
                self.assertEqual(len(grises), 4)
                self.assertEqual(len({round(r.x0) for r in grises}), 2)
                self.assertEqual(len({round(r.y0) for r in grises}), 2)

    def test_hay_titular_de_cierre_y_pie_de_texto_en_columnas(self):
        self.assertGreaterEqual(len(self._titulares(10)) + len(self._titulares(11)), 4)
        columnas_en_10 = {round(b[0]) for b in self.documentos[10][0].get_text("blocks") if 640 < b[1] < 735 and len(b[4]) > 80}
        self.assertEqual(len(columnas_en_10), 2)


class TestPar12_13(_PaginasDibujadas, unittest.TestCase):
    """Novedades con cintillo rojo (12) y foto con aviso (13)."""

    def test_pagina_12_tiene_cintillo_rojo_capitular_y_recuadro_amarillo(self):
        pagina = self.documentos[12][0]
        rellenos = _rellenos_de(pagina)
        cintillos = [r for c, r in rellenos if c == _color("gauchoRojoOjos") and r.width > 400 and r.height < 20]
        self.assertEqual(len(cintillos), 1)
        amarillos = [r for c, r in rellenos if c == _color("solSuave")]
        self.assertEqual(len(amarillos), 1)
        self.assertGreater(amarillos[0].width, 450)
        self.assertTrue([s for s in _spans_de(pagina) if s["size"] == 40 and s["color"] == 0x0A2B46])

    def test_pagina_12_tiene_foto_con_epigrafe_y_foto_en_el_recuadro(self):
        pagina = self.documentos[12][0]
        self.assertEqual(pagina.get_text().replace(" ", "").count("FOTO"), 2)
        grises = [r for c, r in _rellenos_de(pagina) if c == _color("fotoPlaceholder") and r.width > 200]
        self.assertGreaterEqual(len(grises), 2)

    def test_pagina_13_tiene_foto_superior_a_sangre_triangulo_rojo_y_titular_anton(self):
        pagina = self.documentos[13][0]
        rellenos = _rellenos_de(pagina)
        self.assertTrue(any(r.width >= ANCHO_PAGINA_PT - 1 and r.y0 <= 1 and 200 < r.height < 350
                            for c, r in rellenos if c == _color("fotoPlaceholder")))
        self.assertTrue(any(c == _color("gauchoRojoOjos") for c, _r in rellenos))
        titulares = [s for s in _spans_de(pagina) if _sin_prefijo_de_subset(s["font"]) == "Anton-Regular" and s["size"] >= 40]
        self.assertEqual(len(titulares), 2)

    def test_pagina_13_tiene_dos_columnas_de_texto_y_dos_logos(self):
        pagina = self.documentos[13][0]
        columnas = {round(b[0]) for b in pagina.get_text("blocks") if 400 < b[1] < 600 and len(b[4]) > 100}
        self.assertEqual(len(columnas), 2)
        self.assertEqual(pagina.get_text().replace(" ", "").count("LOGO"), 2)


class TestAuxiliaresTanda2(unittest.TestCase):
    """Las herramientas propias de la tanda."""

    def test_lorem_que_llena_no_se_pasa_del_alto_dado(self):
        estilo = rev.estilo_de("cuerpo")
        for ancho, alto in [(120, 200), (249, 100), (162, 31.5)]:
            texto = aux.lorem_que_llena(ancho, alto, estilo)
            lineas = rev._dividir_en_lineas(texto, estilo, lambda _n: ancho)
            self.assertLessEqual(len(lineas) * estilo["interlineadoPt"], alto)
            # y es el texto más largo que entra: una palabra más ya no entraría
            mas_largo = aux.lorem_con_palabras(len(texto.split()) + 1)
            lineas_mas = rev._dividir_en_lineas(mas_largo, estilo, lambda _n: ancho)
            self.assertGreater(len(lineas_mas) * estilo["interlineadoPt"], alto)

    def test_el_titular_que_cruza_el_par_se_parte_en_el_borde(self):
        carpeta = tempfile.TemporaryDirectory()
        self.addCleanup(carpeta.cleanup)
        pdf = Path(carpeta.name) / "cruce.pdf"
        lienzo = rev.nuevo_pdf(pdf, "cruce")
        aux.titular_que_cruza_el_par(lienzo, ["TITULAR LARGO QUE CRUZA"], 10, 20, aux.ESTILO_TITULAR_CRUZADO)
        lienzo.showPage()
        aux.titular_que_cruza_el_par(lienzo, ["TITULAR LARGO QUE CRUZA"], 11, 20, aux.ESTILO_TITULAR_CRUZADO)
        lienzo.showPage()
        lienzo.save()
        documento = pymupdf.open(str(pdf))
        izquierda = documento[0].get_text().replace(" ", "").replace("\n", "")
        derecha = documento[1].get_text().replace(" ", "").replace("\n", "")
        self.assertTrue(izquierda.startswith("TITULAR"))
        self.assertTrue(derecha.endswith("CRUZA"))
        self.assertLess(len(izquierda), len("TITULARLARGOQUECRUZA"))
        self.assertLess(len(derecha), len("TITULARLARGOQUECRUZA"))
        documento.close()


if __name__ == "__main__":
    unittest.main()
