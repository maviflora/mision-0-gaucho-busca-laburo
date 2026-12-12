"""Tests de la muñeca 2 con encastre rústico y de que la 3 entre adentro (spec: matrioshkaOmnibot.md, "Muñeca 2 rústica")."""
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from tests.test_encastre_rustico import grosor_de_las_partes_finas
from tests.test_encastre_rustico_muneca3 import AIRE_MINIMO_MM, PISO_DEL_HUECO_MM, corrida, volumen_que_se_pisa
from tools import generarMunecaChicaRustica as chica
from tools import generarMunecaDosRustica as dos
from tools import generarMunecaTresRustica as tres


class MunecaDosRusticaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dos = dos.construir_muneca_dos(paso=0.6)
        interior = tres.construir_muneca_tres(paso=0.6)
        # La 3 cerrada y sin brazos (los brazos se sacan para guardarla)
        cls.tres = chica.omnibot.unir([interior.frente, interior.espalda])

    def test_mide_lo_mismo_que_la_muneca_2_del_set(self):
        alto = max(self.dos.frente.bounds[1][2], self.dos.espalda.bounds[1][2])
        self.assertAlmostEqual(alto, 125.0, delta=0.6)

    def test_todas_las_piezas_son_hermeticas_y_de_un_solo_cuerpo(self):
        m = self.dos
        for pieza in [m.frente, m.espalda, *m.brazos, *m.pasadores]:
            self.assertTrue(pieza.is_watertight)
            self.assertEqual(len(pieza.split(only_watertight=False)), 1)

    def test_las_mitades_pegan_en_una_cara_plana(self):
        self.assertAlmostEqual(self.dos.frente.bounds[0][1], 0.0, delta=0.01)
        self.assertAlmostEqual(self.dos.espalda.bounds[1][1], 0.0, delta=0.01)

    def test_cada_pasador_tiene_agujero_en_las_dos_mitades(self):
        self.assertEqual(len(self.dos.centros_de_union), 4)
        for x, y, z in self.dos.centros_de_union:
            for mitad, sentido in ((self.dos.frente, 1), (self.dos.espalda, -1)):
                self.assertFalse(mitad.contains([[x, y + sentido * 2.0, z]])[0])
                arriba = [x, y + sentido * 2.0, z + chica.AGUJERO_LADO_MM / 2 + 0.4]
                self.assertTrue(mitad.contains([arriba])[0])

    def test_hay_material_a_los_dos_lados_del_agujero(self):
        borde = chica.AGUJERO_LADO_MM / 2 + 0.4
        for x, y, z in self.dos.centros_de_union:
            for corrimiento in (-borde, borde):
                self.assertTrue(self.dos.frente.contains([[x + corrimiento, y + 2.0, z]])[0])

    def test_brazo_y_cuerpo_tienen_agujero_en_el_mismo_lugar(self):
        for brazo, (x, y, z) in zip(self.dos.brazos, self.dos.centros_de_brazo):
            lado = 1 if x > 0 else -1
            self.assertFalse(brazo.contains([[x + lado * 1.5, y, z]])[0])
            self.assertFalse(self.dos.espalda.contains([[x - lado * 1.5, y, z]])[0])

    def test_los_brazos_son_gruesos_en_toda_su_superficie(self):
        for brazo in self.dos.brazos:
            self.assertGreaterEqual(grosor_de_las_partes_finas(brazo), 3.9)

    def test_la_muneca_3_entra_con_aire_alrededor(self):
        apoyada = corrida(self.tres, z=PISO_DEL_HUECO_MM)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            movida = corrida(apoyada, x=dx * AIRE_MINIMO_MM, y=dy * AIRE_MINIMO_MM)
            for mitad in (self.dos.frente, self.dos.espalda):
                self.assertLess(volumen_que_se_pisa(mitad, movida), 0.5, f"choca corrida a ({dx}, {dy})")

    def test_se_abre_sin_enganchar_la_muneca_3(self):
        apoyada = corrida(self.tres, z=PISO_DEL_HUECO_MM)
        for distancia in range(1, 54, 2):   # hasta pasar toda la profundidad de la 3
            self.assertLess(volumen_que_se_pisa(corrida(self.dos.frente, y=distancia), apoyada), 0.5)
            self.assertLess(volumen_que_se_pisa(corrida(self.dos.espalda, y=-distancia), apoyada), 0.5)

    def test_la_vista_muestra_la_muneca_entera(self):
        with tempfile.TemporaryDirectory() as carpeta:
            dos.guardar_vista(self.dos, Path(carpeta))
            with Image.open(Path(carpeta) / "vista.png") as vista:
                # Primera fila debajo de los títulos y última fila: blancas si nada quedó cortado
                for fila in (20, vista.height - 1):
                    franja = vista.crop((0, fila, vista.width, fila + 1))
                    self.assertEqual(franja.getextrema(), ((255, 255),) * 3)


class OjosDeLaMunecaDosTest(unittest.TestCase):
    """Con el paso de la impresión (0,4) el vaciado dejaba cada lente como un casquete suelto y se tiraba."""

    @classmethod
    def setUpClass(cls):
        cls.dos = dos.construir_muneca_dos(paso=0.4)
        completo, _, _ = chica.matrioshka.construir_modelo_compacto()
        cls.escala = dos.MEDIDAS.altura_mm / completo.extents[2]

    def test_los_ojos_son_cupulas_cerradas_y_no_agujeros(self):
        omnibot = chica.omnibot
        for lado in (-1.0, 1.0):
            x = lado * omnibot.OJO_X * self.escala
            y_del_ojo, z = omnibot.OJO_Y * self.escala, omnibot.OJO_Z * self.escala
            adelante_del_visor = [x, y_del_ojo + 1.5, z]   # dentro del cristal, por delante de la placa
            self.assertTrue(self.dos.frente.contains([adelante_del_visor])[0], f"agujero en el ojo de x={x:.1f}")
            toques, _, _ = self.dos.frente.ray.intersects_location([[x, 300.0, z]], [[0, -1.0, 0]])
            self.assertGreater(len(toques), 0)
            self.assertGreater(toques[:, 1].max(), y_del_ojo + 1.5)


if __name__ == "__main__":
    unittest.main()
