"""Tests del encastre rústico de la muñeca chica (ver specs/matrioshkaOmnibot.md, "Encastre rústico")."""
import unittest

import numpy as np

from tools import generarMunecaChicaRustica as chica


class EncastreRusticoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.muneca = chica.construir_muneca_chica(paso=0.6)

    def test_el_tamanio_no_cambia(self):
        alto = max(self.muneca.frente.bounds[1][2], self.muneca.espalda.bounds[1][2])
        self.assertAlmostEqual(alto, 77.6, delta=0.6)

    def test_todas_las_piezas_son_hermeticas_y_de_un_solo_cuerpo(self):
        m = self.muneca
        for pieza in [m.frente, m.espalda, *m.brazos, *m.pasadores]:
            self.assertTrue(pieza.is_watertight)
            self.assertEqual(len(pieza.split(only_watertight=False)), 1)

    def test_las_mitades_pegan_en_una_cara_plana(self):
        # Sin lengüeta: ninguna mitad cruza el plano de corte, las dos se imprimen apoyadas en esa cara
        self.assertAlmostEqual(self.muneca.frente.bounds[0][1], 0.0, delta=0.01)
        self.assertAlmostEqual(self.muneca.espalda.bounds[1][1], 0.0, delta=0.01)

    def test_los_pasadores_son_gruesos_y_los_agujeros_apenas_mas_grandes(self):
        self.assertGreaterEqual(chica.PASADOR_LADO_MM, 3.0)
        holgura_por_lado = (chica.AGUJERO_LADO_MM - chica.PASADOR_LADO_MM) / 2
        self.assertTrue(0.1 <= holgura_por_lado <= 0.25)

    def test_cada_pasador_del_cuerpo_tiene_agujero_en_las_dos_mitades(self):
        self.assertEqual(len(self.muneca.centros_de_union), 4)
        for x, y, z in self.muneca.centros_de_union:
            for mitad, lado in ((self.muneca.frente, 1), (self.muneca.espalda, -1)):
                adentro_del_agujero = [x, y + lado * 2.0, z]
                pared_del_agujero = [x + chica.AGUJERO_LADO_MM / 2 + 0.4, y + lado * 2.0, z]
                self.assertFalse(mitad.contains([adentro_del_agujero])[0])
                self.assertTrue(mitad.contains([pared_del_agujero])[0])   # hay material que abraza el pasador

    def test_los_brazos_son_gruesos_y_apoyan_plano(self):
        for brazo in self.muneca.brazos:
            self.assertGreaterEqual(brazo.extents[0], 3.5)
            cara = np.abs(brazo.vertices[:, 0]).min()
            apoyados = brazo.vertices[np.abs(np.abs(brazo.vertices[:, 0]) - cara) < 0.01]
            self.assertGreater(np.ptp(apoyados[:, 2]), 0.8 * brazo.extents[2])   # la cara plana abarca el brazo

    def test_brazo_y_cuerpo_tienen_agujero_en_el_mismo_lugar(self):
        for brazo, (x, y, z) in zip(self.muneca.brazos, self.muneca.centros_de_brazo):
            lado = np.sign(x)
            self.assertFalse(brazo.contains([[x + lado * 1.5, y, z]])[0])
            self.assertFalse(self.muneca.espalda.contains([[x - lado * 1.5, y, z]])[0])
            self.assertTrue(brazo.contains([[x + lado * 1.5, y, z + 2.4]])[0])
            self.assertTrue(self.muneca.espalda.contains([[x - lado * 1.5, y, z + 2.4]])[0])

    def test_el_pendrive_sigue_entrando(self):
        caja = chica.caja_del_pendrive(self.muneca)
        for mitad in (self.muneca.frente, self.muneca.espalda):
            choque = chica.omnibot.interseccion(mitad, caja)
            self.assertLess(0.0 if choque.is_empty else choque.volume, 0.5)


if __name__ == "__main__":
    unittest.main()
