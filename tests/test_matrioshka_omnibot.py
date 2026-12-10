"""Tests de la matrioshka del Omnibot 5402 (ver specs/matrioshkaOmnibot.md)."""
import tempfile
import unittest
from pathlib import Path

import numpy as np
import trimesh

from tools import generarMatrioshkaOmnibot as matrioshka

PASO_DE_PRUEBA = 0.8        # grilla más gruesa que la real (0,5) para que la prueba tarde menos
SEPARACION_AL_ABRIR = 40.0  # cuánto se corre cada mitad al abrir


def _puntos_dentro_de_la_caja(centro, medidas, cantidad_por_eje=5) -> np.ndarray:
    """Grilla regular de puntos que llena una caja (para comprobar que está vacía)."""
    ejes = [np.linspace(c - m / 2, c + m / 2, cantidad_por_eje) for c, m in zip(centro, medidas)]
    return np.array(np.meshgrid(*ejes)).reshape(3, -1).T


def _muestra(vertices: np.ndarray, maximo: int = 4000) -> np.ndarray:
    """Cada tantos vértices, para que `contains` (que lanza rayos) no tarde ni agote la memoria."""
    return vertices[:: max(1, len(vertices) // maximo)]


def _contiene(malla: trimesh.Trimesh, puntos: np.ndarray, lote: int = 200) -> np.ndarray:
    """`contains` por lotes: con mallas de cientos de miles de triángulos, un solo llamado agota la memoria."""
    return np.concatenate([malla.contains(puntos[i:i + lote]) for i in range(0, len(puntos), lote)])


class MatrioshkaOmnibotTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.conjunto = matrioshka.construir_matrioshka(altura_mayor=100.0, cantidad=2, paso=PASO_DE_PRUEBA)
        cls.mayor, cls.menor = cls.conjunto.munecas

    def test_cada_muneca_tiene_dos_mitades_hermeticas(self):
        self.assertEqual(len(self.conjunto.munecas), 2)
        for muneca in self.conjunto.munecas:
            for nombre, mitad in (("frente", muneca.frente), ("espalda", muneca.espalda)):
                with self.subTest(muneca=muneca.indice, mitad=nombre):
                    self.assertTrue(mitad.is_watertight)
                    self.assertGreater(mitad.volume, 0)

    def test_la_mayor_mide_100_mm_y_cada_una_es_mas_chica_que_la_anterior(self):
        self.assertTrue(99.0 <= self.mayor.exterior.extents[2] <= 100.5, self.mayor.exterior.extents[2])
        self.assertLess(self.menor.exterior.extents[2], self.mayor.exterior.extents[2])
        self.assertGreater(self.menor.exterior.extents[2], 70.0)       # no se achica de más

    def test_esta_hueca(self):
        for muneca in self.conjunto.munecas:
            with self.subTest(muneca=muneca.indice):
                self.assertLess(muneca.cascara.volume, 0.5 * muneca.exterior.volume)

    def test_la_muneca_de_adentro_cae_en_el_hueco_de_la_de_afuera(self):
        adentro = self.conjunto.posicion_dentro_de_la_anterior(self.menor.exterior)
        self.assertTrue(_contiene(self.mayor.exterior, _muestra(adentro.vertices, 1500)).all())     # dentro de la silueta de afuera
        self.assertFalse(_contiene(self.mayor.cascara, _muestra(adentro.vertices, 1500)).any())     # y en el aire, no en la pared

    def test_se_abre_sin_que_las_mitades_toquen_la_muneca_de_adentro(self):
        adentro = self.conjunto.posicion_dentro_de_la_anterior(self.menor.exterior)
        frente = self.mayor.frente.copy(); frente.apply_translation((0, SEPARACION_AL_ABRIR, 0))
        espalda = self.mayor.espalda.copy(); espalda.apply_translation((0, -SEPARACION_AL_ABRIR, 0))
        self.assertFalse(frente.contains(_muestra(adentro.vertices)).any())
        self.assertFalse(espalda.contains(_muestra(adentro.vertices)).any())
        self.assertTrue(self.mayor.se_puede_abrir)                                # la barrida en vóxeles también lo dice

    def test_las_mitades_encastran_con_lengueta_y_ranura(self):
        for muneca in self.conjunto.munecas:
            with self.subTest(muneca=muneca.indice):
                # Los vértices pegados al plano de corte se tocan por diseño: se miran solo los que entran en la ranura
                en_la_ranura = lambda v: v[v[:, 1] < muneca.y_corte - 0.05]
                self.assertFalse(muneca.espalda.contains(_muestra(en_la_ranura(muneca.frente.vertices))).any())
                self.assertFalse(muneca.frente.contains(_muestra(en_la_ranura(muneca.espalda.vertices))).any())
                self.assertLess(muneca.frente.bounds[0][1], muneca.y_corte - 0.5)  # la lengüeta cruza el plano de corte

    def test_el_pendrive_entra_en_la_muneca_mas_chica(self):
        centro, medidas = self.conjunto.pendrive.centro, self.conjunto.pendrive.medidas
        self.assertTrue(all(m >= p for m, p in zip(sorted(medidas), sorted(matrioshka.PENDRIVE_MM))))
        puntos = _puntos_dentro_de_la_caja(centro, medidas)
        self.assertTrue(self.menor.exterior.contains(puntos).all())
        self.assertFalse(self.menor.cascara.contains(puntos).any())

    def test_solo_la_exterior_lleva_brazos_y_quedan_pegados_al_cuerpo(self):
        ancho_de_la_base = lambda m: 2 * matrioshka.omnibot.BASE_ANCHO_MEDIO * m.escala
        self.assertLessEqual(self.mayor.exterior.extents[0], ancho_de_la_base(self.mayor) + 0.5)
        self.assertEqual(len(self.mayor.brazos_sueltos), 0)                     # los suyos van pegados
        # La interior es el cuerpo solo: su ancho es el de su base
        torso_sin_brazos = 2 * matrioshka.omnibot.BASE_ANCHO_MEDIO * self.menor.escala
        self.assertAlmostEqual(self.menor.exterior.extents[0], torso_sin_brazos, delta=0.5)

    def test_los_brazos_de_las_interiores_vienen_aparte_y_encastran(self):
        self.assertEqual(len(self.menor.brazos_sueltos), 2)
        for brazo, socket in zip(self.menor.brazos_sueltos, self.menor.agujeros_de_brazo):
            self.assertTrue(brazo.is_watertight)
            self.assertGreater(brazo.volume, 0)
            self.assertTrue(brazo.contains([socket])[0])                         # la espiga del brazo está en ese lugar
            self.assertFalse(self.menor.cascara.contains([socket])[0])           # y el cuerpo tiene el agujero ahí

    def test_conserva_el_detalle_fino(self):
        triangulos = sum(len(m.frente.faces) + len(m.espalda.faces) for m in self.conjunto.munecas)
        self.assertGreater(triangulos, 60000)

    def test_stl_ida_y_vuelta(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "frente.stl"
            matrioshka.omnibot.guardar_stl(self.mayor.frente, ruta)
            leida = trimesh.load(ruta)
        self.assertEqual(len(leida.faces), len(self.mayor.frente.faces))


if __name__ == "__main__":
    unittest.main()
