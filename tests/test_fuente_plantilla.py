"""Tests de la plantilla para dibujar la letra de Mavi (ver specs/fuenteDeLetraPropia.md).

    .venv-revista\\Scripts\\python -m unittest tests/test_fuente_plantilla.py
"""
import sys
import tempfile
import unittest
from pathlib import Path

import pymupdf

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from tools.fuente import armarPlantillaDeLetra as plantilla  # noqa: E402


class TestPlantillaDeLetra(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.carpeta = tempfile.TemporaryDirectory()
        cls.documento = pymupdf.open(plantilla.armar_plantilla(Path(cls.carpeta.name) / "plantilla.pdf"))

    @classmethod
    def tearDownClass(cls):
        cls.documento.close()
        cls.carpeta.cleanup()

    def test_estan_todos_los_caracteres_sin_repetir(self):
        caracteres = "".join(plantilla.PAGINAS)
        self.assertEqual(len(caracteres), len(set(caracteres)))
        for caracter in "AZÑazñ09.,:;¿?¡!-()\"'$%&@…´¨":
            self.assertIn(caracter, caracteres)

    def test_son_tres_hojas_a4_con_cuatro_marcas_de_esquina(self):
        self.assertEqual(len(self.documento), 3)
        for pagina in self.documento:
            self.assertEqual((round(pagina.rect.width), round(pagina.rect.height)), (595, 842))
            marcas = [d for d in pagina.get_drawings()
                      if d["fill"] == (0.0, 0.0, 0.0) and round(d["rect"].width) == plantilla.LADO_DE_MARCA]
            self.assertEqual(len(marcas), 4)

    def test_las_casillas_entran_en_la_hoja(self):
        for caracteres in plantilla.PAGINAS:
            self.assertLessEqual(len(caracteres), plantilla.COLUMNAS * plantilla.FILAS)


if __name__ == "__main__":
    unittest.main()
