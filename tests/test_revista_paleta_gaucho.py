"""Tests de la paleta de la revista: SOLO colores de la marca Gaucho (y derivados calculados de ellos).

    .venv-revista\\Scripts\\python -m unittest tests/test_revista_paleta_gaucho.py

Qué se comprueba (ver specs/revistaPdfEditable.md y docs/revista/base/guiaDeEstilo.md):
1. tokens.json no conserva los nombres de color de las revistas BYTE (papel, azulRey, verdeAviso...).
2. Los colores derivados (fotoPlaceholder, filete, solSuave) son exactamente la mezcla que declaran.
3. El código de tools/revista no nombra ningún color viejo.
4. Ningún color de relleno, trazo ni texto del PDF queda fuera de la paleta de tokens.
5. CONTRASTE WCAG: cada texto del PDF, contra el fondo que tiene realmente detrás, llega a 4.5
   (3 si es texto grande: desde 18 pt, o desde 14 pt en negrita).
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

from tools.revista import armarGuiaDeEstilo, armarRevista, herramientasDeRevista as rev  # noqa: E402

# Nombres que venían de las revistas BYTE: ya no pueden existir (los valores cambiaron de color).
NOMBRES_DE_COLOR_VIEJOS = [
    "papel", "negroTinta", "blanco", "rojoIndice", "rojoCintillo", "rojoTitular", "verdeAviso",
    "cremaAviso", "azulRey", "amarilloRecuadro", "amarilloEpigrafe", "grisFoto", "grisRegla",
]
# Colores que no son de global.css sino mezclas de los de la marca (cada uno declara su "mezcla" en tokens.json).
NOMBRES_DE_COLORES_DERIVADOS = {"fotoPlaceholder", "filete", "solSuave"}

CONTRASTE_MINIMO_TEXTO = 4.5
CONTRASTE_MINIMO_TEXTO_GRANDE = 3.0


def luminancia_relativa(rgb_0_a_255) -> float:
    """Luminancia relativa WCAG 2.x de un color (r, g, b) con canales de 0 a 255."""
    canales_lineales = []
    for canal in rgb_0_a_255:
        proporcion = canal / 255
        canales_lineales.append(proporcion / 12.92 if proporcion <= 0.03928 else ((proporcion + 0.055) / 1.055) ** 2.4)
    rojo, verde, azul = canales_lineales
    return 0.2126 * rojo + 0.7152 * verde + 0.0722 * azul


def contraste_wcag(rgb_a, rgb_b) -> float:
    """Razón de contraste WCAG entre dos colores (entre 1 y 21)."""
    luminancia_a, luminancia_b = luminancia_relativa(rgb_a), luminancia_relativa(rgb_b)
    claro, oscuro = max(luminancia_a, luminancia_b), min(luminancia_a, luminancia_b)
    return (claro + 0.05) / (oscuro + 0.05)


def _entero_a_rgb(color_entero: int) -> tuple:
    """El color de un span de PyMuPDF (0xRRGGBB) a (r, g, b) de 0 a 255."""
    return ((color_entero >> 16) & 255, (color_entero >> 8) & 255, color_entero & 255)


def _flotantes_a_rgb(color_flotante) -> tuple:
    """El color de un dibujo de PyMuPDF (canales 0 a 1) a (r, g, b) de 0 a 255."""
    return tuple(round(canal * 255) for canal in color_flotante)


def _colores_de_los_tokens() -> dict:
    return {color["nombre"]: tuple(color["rgb"]) for color in rev.cargar_tokens()["colores"]}


class TestTokensDeColor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.colores = rev.cargar_tokens()["colores"]

    def test_no_queda_ningun_nombre_de_color_de_byte(self):
        nombres = {color["nombre"] for color in self.colores}
        self.assertEqual(nombres & set(NOMBRES_DE_COLOR_VIEJOS), set())

    def test_todos_los_colores_son_gaucho_o_derivados_declarados(self):
        for color in self.colores:
            with self.subTest(color=color["nombre"]):
                self.assertTrue(color["nombre"].startswith("gaucho") or color["nombre"] in NOMBRES_DE_COLORES_DERIVADOS)

    def test_el_json_no_menciona_los_nombres_viejos_en_ningun_lado(self):
        texto_del_json = (RAIZ_DEL_REPO / "docs" / "revista" / "base" / "tokens.json").read_text(encoding="utf-8")
        for nombre in NOMBRES_DE_COLOR_VIEJOS:
            with self.subTest(nombre=nombre):
                self.assertIsNone(re.search(rf'"{nombre}"', texto_del_json))

    def test_los_derivados_son_exactamente_la_mezcla_que_declaran(self):
        por_nombre = {color["nombre"]: color for color in self.colores}
        derivados = [color for color in self.colores if color["nombre"] in NOMBRES_DE_COLORES_DERIVADOS]
        self.assertEqual({c["nombre"] for c in derivados}, NOMBRES_DE_COLORES_DERIVADOS)
        for derivado in derivados:
            with self.subTest(derivado=derivado["nombre"]):
                mezcla = derivado["mezcla"]
                base, otro = por_nombre[mezcla["base"]]["rgb"], por_nombre[mezcla["con"]]["rgb"]
                proporcion = mezcla["porcentajeDeCon"] / 100
                esperado = [round(b * (1 - proporcion) + o * proporcion) for b, o in zip(base, otro)]
                self.assertEqual(derivado["rgb"], esperado)
                # Una mezcla solo se hace entre colores de la marca (no entre derivados)
                self.assertTrue(mezcla["base"].startswith("gaucho") and mezcla["con"].startswith("gaucho"))

    def test_los_estilos_de_texto_usan_colores_de_la_paleta(self):
        nombres = {color["nombre"] for color in self.colores}
        for nombre_de_estilo, estilo in rev.cargar_tokens()["estilosDeTexto"].items():
            with self.subTest(estilo=nombre_de_estilo):
                self.assertIn(estilo["color"], nombres)


class TestElCodigoNoNombraColoresViejos(unittest.TestCase):
    def test_ningun_archivo_de_tools_revista_usa_un_nombre_de_color_viejo(self):
        for archivo in (RAIZ_DEL_REPO / "tools" / "revista").rglob("*.py"):
            texto = archivo.read_text(encoding="utf-8")
            for nombre in NOMBRES_DE_COLOR_VIEJOS:
                with self.subTest(archivo=archivo.name, nombre=nombre):
                    self.assertIsNone(re.search(rf'["\']{nombre}["\']', texto))


def _rectangulos_con_relleno_en_orden(pagina) -> list:
    """[(rect, rgb)] de las formas rellenas en el orden en que se dibujaron (la última queda arriba).

    Se consideran rectángulos (items 're') y círculos (curvas 'c'); los triángulos y estrellas (solo
    líneas) se ignoran porque su caja no es su forma y nunca llevan texto encima.
    """
    formas = []
    for dibujo in pagina.get_drawings():
        if dibujo.get("fill") is None:
            continue
        tipos_de_item = {item[0] for item in dibujo["items"]}
        if tipos_de_item <= {"re", "qu", "c"}:
            formas.append((pymupdf.Rect(dibujo["rect"]), _flotantes_a_rgb(dibujo["fill"])))
    return formas


def _spans_de_texto(pagina) -> list:
    spans = []
    for bloque in pagina.get_text("dict")["blocks"]:
        for linea in bloque.get("lines", []):
            spans.extend(span for span in linea["spans"] if span["text"].strip())
    return spans


def _es_texto_grande(span) -> bool:
    """WCAG: grande = desde 18 pt, o desde 14 pt en negrita."""
    es_negrita = bool(span["flags"] & 16) or "bold" in span["font"].lower() or span["font"].startswith(("Anton", "Bevan"))
    return span["size"] >= 18 or (es_negrita and span["size"] >= 14)


def combinaciones_de_texto_y_fondo(documento) -> list:
    """Lista de dicts {pagina, texto, tamano, color_del_texto, color_del_fondo} de las páginas 2 a 20.

    El fondo de un span es la forma rellena más alta (la última dibujada) que contiene el centro del span.
    """
    combinaciones = []
    for numero, pagina in enumerate(documento, start=1):
        if numero == 1:
            continue  # la tapa es una imagen: su texto no es texto del PDF
        formas = _rectangulos_con_relleno_en_orden(pagina)
        for span in _spans_de_texto(pagina):
            centro = pymupdf.Rect(span["bbox"]).tl + (pymupdf.Rect(span["bbox"]).br - pymupdf.Rect(span["bbox"]).tl) * 0.5
            fondo = next((rgb for rect, rgb in reversed(formas) if rect.contains(centro)), None)
            combinaciones.append({
                "pagina": numero, "texto": span["text"].strip()[:30], "tamano": span["size"],
                "es_grande": _es_texto_grande(span), "color_del_texto": _entero_a_rgb(span["color"]),
                "color_del_fondo": fondo,
            })
    return combinaciones


class TestPaletaYContrasteDelPdf(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.carpeta_temporal = tempfile.TemporaryDirectory()
        ruta_de_la_revista = Path(cls.carpeta_temporal.name) / "revista.pdf"
        ruta_de_la_guia = Path(cls.carpeta_temporal.name) / "guia.pdf"
        armarRevista.armar_revista(ruta_de_la_revista)
        armarGuiaDeEstilo.armar_guia_de_estilo(ruta_de_la_guia)
        cls.revista = pymupdf.open(ruta_de_la_revista)
        cls.guia = pymupdf.open(ruta_de_la_guia)
        cls.paleta = set(_colores_de_los_tokens().values())

    @classmethod
    def tearDownClass(cls):
        cls.revista.close()
        cls.guia.close()
        cls.carpeta_temporal.cleanup()

    def _colores_usados(self, documento, desde_la_pagina=1) -> set:
        """(pagina, rgb) de rellenos, trazos y textos del documento."""
        usados = set()
        for numero, pagina in enumerate(documento, start=1):
            if numero < desde_la_pagina:
                continue
            for dibujo in pagina.get_drawings():
                for clave in ("fill", "color"):
                    if dibujo.get(clave) is not None:
                        usados.add((numero, _flotantes_a_rgb(dibujo[clave])))
            for span in _spans_de_texto(pagina):
                usados.add((numero, _entero_a_rgb(span["color"])))
        return usados

    def test_ningun_color_de_la_revista_queda_fuera_de_la_paleta(self):
        fuera = [(numero, rgb) for numero, rgb in self._colores_usados(self.revista, desde_la_pagina=2) if rgb not in self.paleta]
        self.assertEqual(fuera, [], "colores fuera de tokens.json (página, rgb)")

    def test_ningun_color_de_la_guia_de_estilo_queda_fuera_de_la_paleta(self):
        fuera = [(numero, rgb) for numero, rgb in self._colores_usados(self.guia) if rgb not in self.paleta]
        self.assertEqual(fuera, [], "colores fuera de tokens.json (página, rgb)")

    def test_el_contraste_de_cada_texto_con_su_fondo_cumple_wcag(self):
        combinaciones = combinaciones_de_texto_y_fondo(self.revista)
        self.assertGreater(len(combinaciones), 100)
        fallas = []
        for c in combinaciones:
            if c["color_del_fondo"] is None:
                fallas.append(f"p{c['pagina']} '{c['texto']}': sin fondo detrás")
                continue
            minimo = CONTRASTE_MINIMO_TEXTO_GRANDE if c["es_grande"] else CONTRASTE_MINIMO_TEXTO
            razon = contraste_wcag(c["color_del_texto"], c["color_del_fondo"])
            if razon < minimo:
                fallas.append(f"p{c['pagina']} '{c['texto']}' {c['tamano']:.1f}pt: {razon:.2f} < {minimo}")
        self.assertEqual(fallas, [])

    def test_el_contraste_de_la_guia_de_estilo_tambien_cumple(self):
        fallas = []
        for c in combinaciones_de_texto_y_fondo(self.guia):
            if c["color_del_fondo"] is None:
                continue
            minimo = CONTRASTE_MINIMO_TEXTO_GRANDE if c["es_grande"] else CONTRASTE_MINIMO_TEXTO
            if contraste_wcag(c["color_del_texto"], c["color_del_fondo"]) < minimo:
                fallas.append(f"p{c['pagina']} '{c['texto']}'")
        self.assertEqual(fallas, [])


class TestContrasteWcagDeLaMarca(unittest.TestCase):
    """Los cálculos de docs/investigacionGaucho.md (sección de contrastes) se reproducen con esta fórmula."""

    def test_reproduce_los_valores_del_repo(self):
        colores = _colores_de_los_tokens()
        self.assertAlmostEqual(contraste_wcag(colores["gauchoCremaTomy"], colores["gauchoAzulOmnibot"]), 11.4, delta=0.1)
        self.assertAlmostEqual(contraste_wcag(colores["gauchoRojoOjos"], colores["gauchoCremaTomy"]), 2.9, delta=0.1)
        self.assertAlmostEqual(contraste_wcag(colores["gauchoTaller"], colores["gauchoRojoOjos"]), 5.2, delta=0.1)


if __name__ == "__main__":
    unittest.main()
