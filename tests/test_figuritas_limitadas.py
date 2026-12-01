import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

from tools import generarFiguritasLimitadas as limitadas


COLECCION = (
    (1, "slaLive"), (5, "gauchomentaryHito"),
    (6, "elOrigenPeli"), (8, "gauchoAdventuresJuego"), (11, "sanGaucho"),
    (12, "creacionDelGaucho"), (13, "gauchoStudio"), (14, "merchOficial"),
    (15, "pixelArt"), (17, "laChinita"), (18, "wallbit"),
)


class FiguritasLimitadasTest(unittest.TestCase):
    def test_texto_y_nombres_del_brief(self):
        brief = (limitadas.FIGURITAS / "briefColeccionLimitada.md").read_text(encoding="utf-8")
        filas = [linea.split("|")[1:6] for linea in brief.splitlines()
                 if linea.startswith("| ") and linea[2:4].isdigit()]
        self.assertEqual(len(filas), 17)
        for numero, (numero_original, nombre) in enumerate(COLECCION, 1):
            with self.subTest(numero=numero):
                self.assertEqual(limitadas.nombre_archivo(numero), f"figurita{numero:02d}_{nombre}.png")
                if numero_original <= len(filas):
                    self.assertEqual(tuple(celda.strip() for celda in filas[numero_original - 1][1:]),
                                     limitadas.rotulos(numero)[:4])
                self.assertEqual(limitadas.rotulos(numero)[5], f"{numero:02d}/11")

    def test_folio_y_edicion_dibujados(self):
        for numero, (numero_original, _) in enumerate(COLECCION, 1):
            with self.subTest(numero=numero), patch.object(limitadas, "texto") as texto:
                limitadas.componer(numero)
                rotulos_dibujados = [llamada.args[2] for llamada in texto.call_args_list]
                self.assertIn(f"{numero:02d}/11", rotulos_dibujados)
                self.assertEqual("Edición limitada" in rotulos_dibujados, numero_original != 14)
                if numero_original == 14:
                    self.assertIn("Edición especial", rotulos_dibujados)
                    self.assertNotIn("Merch oficial", rotulos_dibujados)

    def test_gaucho_studio_conserva_la_ventana(self):
        diseno = limitadas.COMPOSICIONES[12]
        self.assertEqual(diseno.ventana, (103, 334, 897, 1078))
        self.assertEqual(diseno.tipografia, "georgiab.ttf")

    def test_san_gaucho_usa_la_estampita_nueva_completa(self):
        ruta = limitadas.FIGURITAS / "fuentes" / "san_gaucho_estampita_nueva.png"
        with Image.open(ruta) as fuente:
            self.assertEqual(limitadas.cargar_arte(11).tobytes(), fuente.convert("RGB").tobytes())

    def test_generacion_completa(self):
        with tempfile.TemporaryDirectory() as directorio:
            destino = Path(directorio)
            limitadas.generar(destino)
            archivos = sorted(destino.glob("*.png"))
            self.assertEqual([archivo.name for archivo in archivos],
                             [f"figurita{numero:02d}_{nombre}.png"
                              for numero, (_, nombre) in enumerate(COLECCION, 1)])
            for archivo in archivos:
                with self.subTest(archivo=archivo.name), Image.open(archivo) as imagen:
                    self.assertEqual(imagen.size, (1000, 1400))
                    self.assertEqual(imagen.getpixel((0, 0)), (11, 15, 20))

    def test_wallbit(self):
        self.assertEqual(limitadas.rotulos(11),
                         ("Wallbit", "Delivery de alto voltaje", "24/11/2026",
                          "Hito", "Edición limitada", "11/11", ""))
