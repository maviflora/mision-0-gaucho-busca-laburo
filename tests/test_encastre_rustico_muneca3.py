"""Tests de la muñeca 3 con encastre rústico y de que la 4 entre adentro (spec: matrioshkaOmnibot.md, "Muñeca 3 rústica")."""
import unittest

import numpy as np

from tests.test_encastre_rustico import grosor_de_las_partes_finas
from tools import generarMunecaChicaRustica as chica
from tools import generarMunecaTresRustica as tres

PISO_DEL_HUECO_MM = chica.matrioshka.PARED_MM + 0.15   # donde apoya la 4: el piso sale unas décimas arriba de la pared
AIRE_MINIMO_MM = 0.4


def volumen_que_se_pisa(una, otra) -> float:
    choque = chica.omnibot.interseccion(una, otra)
    return 0.0 if choque.is_empty else abs(choque.volume)


def corrida(malla, x=0.0, y=0.0, z=0.0):
    copia = malla.copy()
    copia.apply_translation((x, y, z))
    return copia


class MunecaTresRusticaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tres = tres.construir_muneca_tres(paso=0.6)
        cuatro = chica.construir_muneca_chica(paso=0.6)
        # La 4 cerrada y sin brazos (los brazos se sacan para guardarla)
        cls.cuatro = chica.omnibot.unir([cuatro.frente, cuatro.espalda])

    def test_mide_lo_mismo_que_la_muneca_3_del_set(self):
        alto = max(self.tres.frente.bounds[1][2], self.tres.espalda.bounds[1][2])
        self.assertAlmostEqual(alto, 100.0, delta=0.6)

    def test_todas_las_piezas_son_hermeticas_y_de_un_solo_cuerpo(self):
        m = self.tres
        for pieza in [m.frente, m.espalda, *m.brazos]:
            self.assertTrue(pieza.is_watertight)
            self.assertEqual(len(pieza.split(only_watertight=False)), 1)

    def test_las_mitades_pegan_en_una_cara_plana(self):
        self.assertAlmostEqual(self.tres.frente.bounds[0][1], 0.0, delta=0.01)
        self.assertAlmostEqual(self.tres.espalda.bounds[1][1], 0.0, delta=0.01)

    def test_cada_pasador_tiene_agujero_en_las_dos_mitades(self):
        self.assertEqual(len(self.tres.centros_de_union), 4)
        for x, y, z in self.tres.centros_de_union:
            for mitad, sentido in ((self.tres.frente, 1), (self.tres.espalda, -1)):
                self.assertFalse(mitad.contains([[x, y + sentido * 2.0, z]])[0])
                arriba = [x, y + sentido * 2.0, z + chica.AGUJERO_LADO_MM / 2 + 0.4]
                self.assertTrue(mitad.contains([arriba])[0])

    def test_hay_material_a_los_dos_lados_del_agujero(self):
        borde = chica.AGUJERO_LADO_MM / 2 + 0.4
        for x, y, z in self.tres.centros_de_union:
            for corrimiento in (-borde, borde):
                self.assertTrue(self.tres.frente.contains([[x + corrimiento, y + 2.0, z]])[0])

    def test_brazo_y_cuerpo_tienen_agujero_en_el_mismo_lugar(self):
        for brazo, (x, y, z) in zip(self.tres.brazos, self.tres.centros_de_brazo):
            lado = 1 if x > 0 else -1
            self.assertFalse(brazo.contains([[x + lado * 1.5, y, z]])[0])
            self.assertFalse(self.tres.espalda.contains([[x - lado * 1.5, y, z]])[0])

    def test_los_brazos_son_gruesos_en_toda_su_superficie(self):
        for brazo in self.tres.brazos:
            self.assertGreaterEqual(brazo.extents[0], 11.5)
            self.assertGreaterEqual(grosor_de_las_partes_finas(brazo), 3.9)

    def test_la_muneca_4_entra_con_aire_alrededor(self):
        apoyada = corrida(self.cuatro, z=PISO_DEL_HUECO_MM)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            movida = corrida(apoyada, x=dx * AIRE_MINIMO_MM, y=dy * AIRE_MINIMO_MM)
            for mitad in (self.tres.frente, self.tres.espalda):
                self.assertLess(volumen_que_se_pisa(mitad, movida), 0.5, f"choca corrida a ({dx}, {dy})")

    def test_se_abre_sin_enganchar_la_muneca_4(self):
        apoyada = corrida(self.cuatro, z=PISO_DEL_HUECO_MM)
        for distancia in range(1, 42, 2):
            self.assertLess(volumen_que_se_pisa(corrida(self.tres.frente, y=distancia), apoyada), 0.5)
            self.assertLess(volumen_que_se_pisa(corrida(self.tres.espalda, y=-distancia), apoyada), 0.5)


if __name__ == "__main__":
    unittest.main()
