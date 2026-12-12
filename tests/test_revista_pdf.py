"""Tests de la revista "Gaucho busca laburo!" en PDF editable (ver specs/revistaPdfEditable.md).

Se corren desde la raíz del repo con el entorno de la revista:

    .venv-revista\\Scripts\\python -m unittest tests/test_revista_pdf.py
    .venv-revista\\Scripts\\python -m unittest discover -s tests -p "test_revista*.py"

Organización: una clase por tema. La FASE 1 (base de estilos y herramientas) está arriba;
la FASE 2 (las páginas) agrega clases NUEVAS al final del archivo, sin reordenar las existentes.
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

warnings.simplefilter("ignore")  # PyMuPDF y Pillow avisan de cosas que no afectan a las pruebas

import pymupdf  # noqa: E402
from PIL import ImageFont  # noqa: E402

from tools.revista import herramientasDeRevista as rev  # noqa: E402

ANCHO_PAGINA_PT = 594
ALTO_PAGINA_PT = 792
PDF_GUIA_DE_ESTILO = RAIZ_DEL_REPO / "docs" / "revista" / "pdf" / "guiaDeEstiloRevista.pdf"


def _fuentes_de_una_pagina(pagina) -> list:
    """Lista de (nombre, extension) de las fuentes que usa una página, según PyMuPDF."""
    return [(fuente[3], fuente[1]) for fuente in pagina.get_fonts()]


def _dibujar_pagina_de_prueba(ruta_pdf: Path) -> None:
    """Dibuja con las herramientas una página que usa todo: texto, columnas, formas y pie."""
    lienzo = rev.nuevo_pdf(ruta_pdf, "Página de prueba")
    rev.caja_de_texto(lienzo, "Cuerpo de prueba. " + rev.lorem(40), 54, 100, 200, "cuerpo")
    rev.columnas_de_texto(
        lienzo, [rev.lorem(60), rev.lorem(50)], 54, 300, 510, 3, "cuerpo"
    )
    rev.regla(lienzo, 54, 90, 300, 90, "gauchoRojoOjos", 1.5)
    rev.rectangulo(lienzo, 300, 100, 100, 60, relleno="solSuave", borde="gauchoTaller")
    rev.circulo(lienzo, 450, 140, 30, relleno="gauchoAzulOmnibot")
    rev.placeholder_de_foto(lienzo, 54, 500, 200, 150)
    rev.caja_con_capitular(lienzo, rev.lorem(50), 300, 500, 250, "cuerpo")
    rev.numero_de_pagina_y_pie(lienzo, 2)
    lienzo.showPage()
    rev.numero_de_pagina_y_pie(lienzo, 3)
    lienzo.showPage()
    lienzo.save()


class TestTokens(unittest.TestCase):
    """tokens.json: colores, tipografías, estilos de texto, página y grilla."""

    @classmethod
    def setUpClass(cls):
        cls.tokens = rev.cargar_tokens()

    def test_los_colores_tienen_hex_y_rgb_coherentes(self):
        self.assertGreaterEqual(len(self.tokens["colores"]), 14)
        for color in self.tokens["colores"]:
            with self.subTest(color=color["nombre"]):
                self.assertRegex(color["hex"], r"^#[0-9A-F]{6}$")
                rgb_del_hex = [int(color["hex"][i:i + 2], 16) for i in (1, 3, 5)]
                self.assertEqual(rgb_del_hex, color["rgb"])
                self.assertTrue(color["origen"].strip())
                self.assertTrue(color["uso"].strip())

    def test_los_nombres_de_color_no_se_repiten_y_estan_los_basicos(self):
        nombres = [color["nombre"] for color in self.tokens["colores"]]
        self.assertEqual(len(nombres), len(set(nombres)))
        for esperado in ("gauchoCremaTomy", "gauchoTaller", "gauchoRojoOjos", "gauchoCeleste",
                         "gauchoCremaSucio", "gauchoAzulOmnibot", "gauchoMarronSombrero", "gauchoSol",
                         "solSuave", "fotoPlaceholder", "filete"):
            self.assertIn(esperado, nombres)

    def test_los_colores_gaucho_coinciden_con_el_css_de_la_web(self):
        css = (RAIZ_DEL_REPO / "src" / "styles" / "global.css").read_text(encoding="utf-8")
        variables_css = {nombre: valor.upper() for nombre, valor in
                         re.findall(r"--gaucho-([\w-]+):\s*(#[0-9A-Fa-f]{6})", css)}
        colores = {c["nombre"]: c["hex"] for c in self.tokens["colores"]}
        self.assertGreaterEqual(len(variables_css), 11)
        self.assertIn("#F3462E", colores.values())
        for hex_del_css in variables_css.values():
            self.assertIn(hex_del_css, colores.values())

    def test_todas_las_fuentes_existen_y_abren(self):
        self.assertLessEqual(len({t["familiaGoogleFonts"] for t in self.tokens["tipografias"]}), 8)
        for tipografia in self.tokens["tipografias"]:
            with self.subTest(clave=tipografia["clave"]):
                ruta = rev.ruta_de_fuente(tipografia["clave"])
                self.assertTrue(ruta.is_file(), ruta)
                ImageFont.truetype(str(ruta), 20)  # lanza error si el .ttf está roto
                self.assertTrue((ruta.parent / "OFL.txt").is_file(), "falta la licencia OFL")
                for campo in ("rol", "familiaGoogleFonts", "peso", "usoSugerido", "referencia", "motivo"):
                    self.assertTrue(str(tipografia[campo]).strip(), campo)

    def test_los_estilos_de_texto_usan_tipografias_y_colores_existentes(self):
        claves_de_tipografia = {t["clave"] for t in self.tokens["tipografias"]}
        nombres_de_color = {c["nombre"] for c in self.tokens["colores"]}
        estilos = self.tokens["estilosDeTexto"]
        for nombre in ("cuerpo", "cuerpoCapitular", "epigrafe", "etiquetaSeccion", "titularEnorme",
                       "titularDidona", "citaEnCaja", "pieDePagina", "numeroDeIndice"):
            self.assertIn(nombre, estilos)
        for nombre, estilo in estilos.items():
            with self.subTest(estilo=nombre):
                self.assertIn(estilo["tipografia"], claves_de_tipografia)
                self.assertIn(estilo["color"], nombres_de_color)
                self.assertGreater(estilo["tamanoPt"], 0)
                self.assertGreaterEqual(estilo["interlineadoPt"], estilo["tamanoPt"] * 0.8)
                self.assertIn(estilo["alineacion"], ("izquierda", "derecha", "centro", "justificado"))

    def test_pagina_margenes_y_grilla(self):
        pagina = self.tokens["pagina"]
        self.assertEqual((pagina["anchoPt"], pagina["altoPt"]), (ANCHO_PAGINA_PT, ALTO_PAGINA_PT))
        self.assertEqual(pagina["sangradoPt"], 9)
        for margen in ("interiorPt", "exteriorPt", "superiorPt", "inferiorPt"):
            self.assertGreater(pagina["margenes"][margen], 0)
        self.assertEqual(sorted(self.tokens["grilla"]["columnas"]), ["2", "3", "4"])
        self.assertGreater(self.tokens["grilla"]["medianilPt"], 0)

    def test_las_columnas_de_la_grilla_se_espejan_segun_la_pagina(self):
        for columnas in (2, 3, 4):
            impar = rev.columnas_de_la_grilla(columnas, 3)   # hoja derecha: margen interior a la izquierda
            par = rev.columnas_de_la_grilla(columnas, 2)     # hoja izquierda: margen exterior a la izquierda
            self.assertEqual(len(impar), columnas)
            margenes = self.tokens["pagina"]["margenes"]
            self.assertAlmostEqual(impar[0][0], margenes["interiorPt"])
            self.assertAlmostEqual(par[0][0], margenes["exteriorPt"])
            ultimo_x, ancho = impar[-1]
            self.assertAlmostEqual(ultimo_x + ancho, ANCHO_PAGINA_PT - margenes["exteriorPt"])


class TestHerramientasDeRevista(unittest.TestCase):
    """Las herramientas dibujan sobre un PDF de prueba y el resultado es editable."""

    @classmethod
    def setUpClass(cls):
        cls.carpeta_temporal = tempfile.TemporaryDirectory()
        cls.ruta_pdf = Path(cls.carpeta_temporal.name) / "prueba.pdf"
        _dibujar_pagina_de_prueba(cls.ruta_pdf)
        cls.documento = pymupdf.open(str(cls.ruta_pdf))

    @classmethod
    def tearDownClass(cls):
        cls.documento.close()
        cls.carpeta_temporal.cleanup()

    def test_lorem_es_deterministico_y_tiene_la_cantidad_pedida(self):
        self.assertEqual(rev.lorem(25), rev.lorem(25))
        self.assertEqual(len(rev.lorem(25).split()), 25)
        self.assertEqual(len(rev.lorem(300).split()), 300)
        self.assertTrue(rev.lorem(3).startswith("Lorem ipsum"))

    def test_caja_de_texto_devuelve_un_alto_proporcional_a_las_lineas(self):
        with tempfile.TemporaryDirectory() as carpeta:
            lienzo = rev.nuevo_pdf(Path(carpeta) / "a.pdf", "a")
            alto_corto = rev.caja_de_texto(lienzo, rev.lorem(10), 54, 100, 200, "cuerpo")
            alto_largo = rev.caja_de_texto(lienzo, rev.lorem(80), 54, 100, 200, "cuerpo")
            alto_angosto = rev.caja_de_texto(lienzo, rev.lorem(80), 54, 100, 100, "cuerpo")
        interlineado = rev.cargar_tokens()["estilosDeTexto"]["cuerpo"]["interlineadoPt"]
        self.assertGreaterEqual(alto_corto, interlineado)
        self.assertGreater(alto_largo, alto_corto * 2)
        self.assertGreater(alto_angosto, alto_largo)
        self.assertAlmostEqual(alto_largo % interlineado, 0, places=5)

    def test_un_parrafo_es_un_solo_bloque_de_texto(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "b.pdf"
            lienzo = rev.nuevo_pdf(ruta, "b")
            rev.caja_de_texto(lienzo, rev.lorem(120), 54, 100, 220, "cuerpo")
            lienzo.showPage()
            lienzo.save()
            bloques = pymupdf.open(str(ruta))[0].get_text("blocks")
        self.assertEqual(len(bloques), 1)

    def test_pymupdf_extrae_el_texto_con_tildes_y_enie(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "c.pdf"
            lienzo = rev.nuevo_pdf(ruta, "c")
            frase = "Ñandú sabrosón, ¿cómo andás? ¡Gaucho busca laburo!"
            for indice, estilo in enumerate(("cuerpo", "titularDidona", "titularEnorme",
                                             "titularSerifGorda", "etiquetaSeccion", "bajada")):
                rev.caja_de_texto(lienzo, frase, 54, 60 + indice * 100, 480, estilo)
            lienzo.showPage()
            lienzo.save()
            texto = pymupdf.open(str(ruta))[0].get_text()
        # Los estilos con mucho tracking (etiquetas) salen como "Ñ A N D Ú": se comparan sin espacios.
        self.assertEqual(texto.upper().replace(" ", "").count("ÑANDÚ"), 6)

    def test_hay_texto_extraible_en_la_pagina_de_prueba(self):
        texto = self.documento[0].get_text()
        self.assertIn("Cuerpo de prueba", texto)
        self.assertIn("FOTO", texto.replace(" ", ""))  # el rótulo lleva tracking: se extrae como "F O T O"
        self.assertIn("Lorem ipsum", texto)

    def test_hay_formas_vectoriales_y_no_hay_imagenes(self):
        pagina = self.documento[0]
        self.assertGreaterEqual(len(pagina.get_drawings()), 7)  # regla, rect, círculo, placeholder (rect + 2 líneas), etc.
        self.assertEqual(pagina.get_images(), [])

    def test_las_columnas_son_cuadros_de_texto_separados(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "d.pdf"
            lienzo = rev.nuevo_pdf(ruta, "d")
            alturas = rev.columnas_de_texto(lienzo, [rev.lorem(200)], 54, 100, 510, 3, "cuerpo")
            lienzo.showPage()
            lienzo.save()
            bloques = pymupdf.open(str(ruta))[0].get_text("blocks")
        self.assertEqual(len(alturas), 3)
        self.assertEqual(len(bloques), 3)
        self.assertEqual(len({round(bloque[0]) for bloque in bloques}), 3)  # 3 posiciones x distintas
        self.assertLessEqual(max(alturas) - min(alturas), 3 * 10.5)  # columnas parejas

    def test_las_fuentes_quedan_incrustadas_y_no_hay_fuentes_estandar_sin_incrustar(self):
        fuentes = _fuentes_de_una_pagina(self.documento[0])
        self.assertGreater(len(fuentes), 0)
        for nombre, extension in fuentes:
            with self.subTest(fuente=nombre):
                self.assertNotEqual(extension, "n/a", "fuente sin incrustar: " + nombre)
                self.assertNotIn("Helvetica", nombre)

    def test_el_pie_se_espeja_segun_pagina_par_o_impar(self):
        par = self.documento[0]      # página "2" (hoja izquierda): el número va a la izquierda
        impar = self.documento[1]    # página "3" (hoja derecha): el número va a la derecha
        x_par = [palabra[0] for palabra in par.get_text("words") if palabra[4] == "2"][0]
        x_impar = [palabra[0] for palabra in impar.get_text("words") if palabra[4] == "3"][0]
        self.assertLess(x_par, ANCHO_PAGINA_PT / 2)
        self.assertGreater(x_impar, ANCHO_PAGINA_PT / 2)

    def test_la_pagina_mide_594_por_792(self):
        for pagina in self.documento:
            self.assertEqual((pagina.rect.width, pagina.rect.height), (ANCHO_PAGINA_PT, ALTO_PAGINA_PT))

    def test_las_formas_usan_colores_rgb_planos_de_los_tokens(self):
        colores_permitidos = {tuple(round(canal / 255, 3) for canal in c["rgb"])
                              for c in rev.cargar_tokens()["colores"]}
        for dibujo in self.documento[0].get_drawings():
            for clave in ("fill", "color"):
                color = dibujo.get(clave)
                if color is not None:
                    self.assertIn(tuple(round(canal, 3) for canal in color), colores_permitidos)
            self.assertIn(dibujo.get("fill_opacity", 1), (1, 1.0, None))


class TestGuiaDeEstiloPdf(unittest.TestCase):
    """docs/revista/pdf/guiaDeEstiloRevista.pdf: la base que se importa a Canva."""

    @classmethod
    def setUpClass(cls):
        from tools.revista import armarGuiaDeEstilo
        armarGuiaDeEstilo.armar_guia_de_estilo(PDF_GUIA_DE_ESTILO)
        cls.documento = pymupdf.open(str(PDF_GUIA_DE_ESTILO))
        cls.tokens = rev.cargar_tokens()

    @classmethod
    def tearDownClass(cls):
        cls.documento.close()

    def test_tiene_2_o_3_paginas_de_594_por_792(self):
        self.assertIn(self.documento.page_count, (2, 3))
        for pagina in self.documento:
            self.assertEqual((pagina.rect.width, pagina.rect.height), (ANCHO_PAGINA_PT, ALTO_PAGINA_PT))

    def test_muestra_cada_familia_cada_color_y_cada_estilo(self):
        texto = "\n".join(pagina.get_text() for pagina in self.documento)
        for familia in {t["familiaGoogleFonts"] for t in self.tokens["tipografias"]}:
            self.assertIn(familia, texto)
        for color in self.tokens["colores"]:
            self.assertIn(color["hex"], texto)
        for nombre_de_estilo in self.tokens["estilosDeTexto"]:
            self.assertIn(nombre_de_estilo, texto)

    def test_es_editable_texto_real_formas_vectoriales_y_sin_imagenes(self):
        for pagina in self.documento:
            self.assertGreater(len(pagina.get_text("blocks")), 5)
            self.assertGreaterEqual(len(pagina.get_drawings()), 3)  # fondo, regla roja y al menos una forma más
            self.assertEqual(pagina.get_images(), [])

    def test_todas_las_fuentes_estan_incrustadas(self):
        for pagina in self.documento:
            for nombre, extension in _fuentes_de_una_pagina(pagina):
                self.assertNotEqual(extension, "n/a", "fuente sin incrustar: " + nombre)


# --- FASE 2: las clases de cada tanda de páginas se agregan acá abajo, sin reordenar lo de arriba ---

if __name__ == "__main__":
    unittest.main()
