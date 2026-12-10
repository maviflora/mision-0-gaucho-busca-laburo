"""Tests del retoque de textos de la tapa (tools/cambiarTextosDeLaPortada.py). Usa el Python del sistema (cv2 y Pillow).

    python -m unittest tests/test_portada_textos.py
"""
import sys
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
from tools import cambiarTextosDeLaPortada as retoque  # noqa: E402


class TestTextosDeLaPortada(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.original = np.array(Image.open(retoque.RUTA_ORIGINAL).convert("RGB"))
        cls.nueva = np.array(retoque.cambiar_textos())
        cls.a4 = retoque.pasar_a_a4()

    def test_los_textos_nuevos_son_los_pedidos(self):
        self.assertEqual([t.nuevo for t in retoque.TEXTOS], ["DICIEMBRE 2026", "Un Omnibot 5402 desempleado", "Discovery y Cultura"])

    def test_fuera_de_las_zonas_de_texto_no_cambia_ningun_pixel(self):
        fuera = np.ones(self.original.shape[:2], dtype=bool)
        for texto in retoque.TEXTOS:
            x0, y0, x1, y1 = texto.zona
            fuera[y0:y1, x0:x1] = False
        np.testing.assert_array_equal(self.nueva[fuera], self.original[fuera])

    def test_la_version_a4_mide_a4_a_300_dpi(self):
        self.assertEqual(self.a4.size, (2480, 3508))


if __name__ == "__main__":
    unittest.main()
