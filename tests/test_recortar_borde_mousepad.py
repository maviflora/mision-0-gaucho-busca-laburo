"""Tests de tools/recortarBordeMousepad.py (spec: specs/mousepadGaucho.md)."""
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from tools import recortarBordeMousepad as recorte


class RecortarBordeMousepadTest(unittest.TestCase):
    def test_quita_el_borde_y_deja_proporcion_2_a_1(self):
        with tempfile.TemporaryDirectory() as carpeta:
            origen = Path(carpeta) / "origen.png"
            destino = Path(carpeta) / "destino.png"
            Image.new("RGB", (1774, 887), "red").save(origen)

            recorte.recortar_borde(origen, destino, borde_en_px=14)

            with Image.open(destino) as resultado:
                ancho, alto = resultado.size
            self.assertEqual(ancho, 2 * alto)
            self.assertLessEqual(ancho, 1774 - 2 * 14)

    def test_el_borde_claro_desaparece_de_las_esquinas(self):
        with tempfile.TemporaryDirectory() as carpeta:
            origen = Path(carpeta) / "origen.png"
            destino = Path(carpeta) / "destino.png"
            imagen = Image.new("RGB", (1774, 887), "white")  # borde claro
            imagen.paste(Image.new("RGB", (1774 - 40, 887 - 40), "black"), (20, 20))
            imagen.save(origen)

            recorte.recortar_borde(origen, destino, borde_en_px=24)

            with Image.open(destino) as resultado:
                self.assertEqual(resultado.getpixel((0, 0)), (0, 0, 0))
                self.assertEqual(resultado.getpixel((resultado.width - 1, resultado.height - 1)), (0, 0, 0))


if __name__ == "__main__":
    unittest.main()
