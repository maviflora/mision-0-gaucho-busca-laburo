"""Tests de la fuente armada con la letra de Mavi (Python del sistema: pymupdf, cv2 y fontTools).

    python -m unittest tests/test_fuente_letra_de_mavi.py
"""
import sys
import tempfile
import unittest
from pathlib import Path

from fontTools.ttLib import TTFont

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from tools.fuente import armarFuente  # noqa: E402


class TestLetraDeMavi(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.carpeta = tempfile.TemporaryDirectory()
        cls.fuente = TTFont(armarFuente.armar_fuente(Path(cls.carpeta.name) / "letra.ttf"))
        cls.mapa = cls.fuente.getBestCmap()

    @classmethod
    def tearDownClass(cls):
        cls.fuente.close()
        cls.carpeta.cleanup()

    def glifo(self, caracter):
        return self.fuente["glyf"][self.mapa[ord(caracter)]]

    def test_estan_la_plantilla_los_acentos_y_el_espacio(self):
        for caracter in "".join(armarFuente.PAGINAS) + "ÁÉÍÓÚÜáéíóúü “”‘’–—":
            self.assertIn(ord(caracter), self.mapa, caracter)
        for caracter in "".join(armarFuente.PAGINAS) + "ÁÉÍÓÚÜáéíóúü":
            self.assertGreater(self.glifo(caracter).numberOfContours, 0, caracter)

    def test_las_letras_apoyan_en_el_renglon_y_las_colitas_bajan(self):
        for caracter in "AHnoz1":
            self.assertAlmostEqual(self.glifo(caracter).yMin, 0, delta=40, msg=caracter)
        for caracter in "gpqy":
            self.assertLess(self.glifo(caracter).yMin, -120, caracter)

    def test_proporciones(self):
        self.assertAlmostEqual(self.glifo("H").yMax, armarFuente.ALTO_DE_MAYUSCULA, delta=90)
        self.assertLess(self.glifo("o").yMax, self.glifo("H").yMax)
        self.assertGreater(self.glifo("á").yMax, self.glifo("a").yMax + 80)

    def test_canva_la_acepta_no_variable_e_incrustable(self):
        self.assertNotIn("fvar", self.fuente)
        self.assertEqual(self.fuente["OS/2"].fsType, 0)


if __name__ == "__main__":
    unittest.main()
