"""Tests del modelo 3D del Omnibot 5402 (ver specs/omnibot5402Stl.md)."""
import tempfile
import unittest
from pathlib import Path

import trimesh

from tools import generarOmnibot5402 as omnibot

PARTES_ESPERADAS = {"base", "torso", "cabeza", "brazoIzquierdo", "brazoDerecho"}


class Omnibot5402Test(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.partes = omnibot.construir_partes()
        cls.completo = omnibot.unir_partes(cls.partes)

    def test_el_modelo_completo_es_hermetico_y_con_volumen(self):
        self.assertTrue(self.completo.is_watertight)
        self.assertGreater(self.completo.volume, 0)

    def test_medidas_reales_del_5402(self):
        ancho, fondo, alto = self.completo.extents
        self.assertTrue(350 <= alto <= 380, f"alto {alto:.0f}")
        self.assertTrue(320 <= ancho <= 345, f"ancho {ancho:.0f}")
        self.assertTrue(300 <= fondo <= 350, f"fondo {fondo:.0f}")
        self.assertAlmostEqual(self.completo.bounds[0][2], 0.0, delta=0.5)   # apoyado en el piso

    def test_es_simetrico_izquierda_derecha(self):
        self.assertAlmostEqual(self.completo.center_mass[0], 0.0, delta=2.0)

    def test_estan_las_cinco_partes_sin_cupula_y_cada_una_es_hermetica(self):
        self.assertEqual(set(self.partes), PARTES_ESPERADAS)
        self.assertNotIn("domo", self.partes)        # el robot va sin la cúpula transparente
        for nombre, malla in self.partes.items():
            with self.subTest(parte=nombre):
                self.assertTrue(malla.is_watertight)
                self.assertGreater(malla.volume, 0)

    def test_los_ojos_miran_al_frente_y_la_cabeza_queda_a_la_vista(self):
        cabeza = self.partes["cabeza"]
        self.assertGreater(cabeza.bounds[1][1], 40)                        # el frente de la cabeza pasa el eje del torso
        self.assertEqual(cabeza.bounds[1][2], self.completo.bounds[1][2])  # la cabeza es lo más alto: nada la tapa
        self.assertEqual(len(omnibot.CENTROS_OJOS), 2)
        for x, y, z in omnibot.CENTROS_OJOS:
            self.assertGreater(y, 0)

    def test_la_cabeza_es_una_cuna_mas_alta_adelante_que_atras(self):
        e = omnibot.ELEVACION
        y_atras, y_frente = omnibot.CABEZA_Y0, omnibot.CABEZA_Y1
        self.assertTrue(self.completo.contains([(20, y_frente - 4, e + omnibot.altura_tope_cabeza(y_frente - 4) - 1)])[0])
        self.assertFalse(self.completo.contains([(20, y_atras + 4, e + omnibot.altura_tope_cabeza(y_frente - 4) - 1)])[0])
        self.assertTrue(self.completo.contains([(20, y_atras + 4, e + omnibot.altura_tope_cabeza(y_atras + 4) - 1)])[0])
        self.assertGreater(omnibot.altura_tope_cabeza(y_frente), omnibot.altura_tope_cabeza(y_atras) + 20)

    def test_visor_con_dos_tubos_de_lente_unidos_por_la_raya_roja(self):
        e = omnibot.ELEVACION
        z = e + 335
        for x, y, _ in omnibot.CENTROS_OJOS:
            self.assertTrue(self.completo.contains([(x, y + 6, z)])[0])                      # el cristal de la lente sobresale
            self.assertTrue(self.completo.contains([(x + 23, y + 1, z)])[0])                 # aro del tubo
        y_visor = omnibot.VISOR_Y1 + 2
        self.assertTrue(self.completo.contains([(0, y_visor, e + 350)])[0])                  # raya roja entre los ojos
        self.assertFalse(self.completo.contains([(9, y_visor, e + 350)])[0])                 # y aire al lado de la raya
        self.assertTrue(self.completo.contains([(0, omnibot.VISOR_Y1 - 1, z)])[0])           # el marco oscuro une los dos ojos

    def test_los_cristales_de_las_lentes_son_lisos_sin_pelotitas(self):
        # Donde antes estaba el brillo (arriba a la izquierda del cristal) no hay material fuera de la lente
        for x, y, z in omnibot.CENTROS_OJOS:
            self.assertFalse(self.completo.contains([(x - 7, y + 8.5, z + 7)])[0])   # CENTROS_OJOS ya está elevado

    def test_botones_redondos_con_anillos_a_los_costados_de_la_cabeza(self):
        e = omnibot.ELEVACION
        y, z = omnibot.BOTON_LATERAL_Y, e + omnibot.BOTON_LATERAL_Z
        for lado in (-1, 1):
            x_cara = lado * (omnibot.CABEZA_SEMIANCHO + 2)
            self.assertTrue(self.completo.contains([(x_cara, y + 15, z)])[0])               # el disco sobresale de la cara
            self.assertFalse(self.completo.contains([(x_cara, y + 12.0, z)])[0])             # ranura circular entre anillos
            self.assertTrue(self.completo.contains([(x_cara, y + 9.5, z)])[0])

    def test_el_tope_de_la_cabeza_tiene_costura_central_y_la_lengueta_trasera(self):
        e = omnibot.ELEVACION
        y = -20.0
        z = e + omnibot.altura_tope_cabeza(y) - 0.7
        self.assertFalse(self.completo.contains([(0, y, z)])[0])                             # costura central
        self.assertTrue(self.completo.contains([(8, y, z)])[0])
        self.assertTrue(self.completo.contains([(0, omnibot.CABEZA_Y0 - 8, e + 308)])[0])    # lengüeta de atrás

    def test_tiene_seis_ruedas_bajo_la_base_y_apoya_en_ellas(self):
        self.assertEqual(len(omnibot.CENTROS_RUEDAS), 6)
        self.assertTrue(all(self.completo.contains([centro])[0] for centro in omnibot.CENTROS_RUEDAS))
        # Entre las ruedas la base queda levantada del piso
        self.assertFalse(self.completo.contains([(0.0, 0.0, 2.0)])[0])

    def test_cordon_de_perlas_en_cada_brazo(self):
        self.assertGreaterEqual(len(omnibot.CENTROS_PERLAS), 24)
        self.assertEqual(sum(1 for x, _, _ in omnibot.CENTROS_PERLAS if x > 0),
                         sum(1 for x, _, _ in omnibot.CENTROS_PERLAS if x < 0))
        self.assertTrue(all(self.completo.contains([centro])[0] for centro in omnibot.CENTROS_PERLAS))

    def test_logo_tomy_se_lee_de_izquierda_a_derecha_visto_de_frente(self):
        # Visto de frente el +x del robot queda a la izquierda de quien mira: la T (primera letra) va en +x
        z = omnibot.ELEVACION + sum(omnibot.LOGO_TOMY_Z) / 2
        y_relieve = omnibot.FRENTE_Y + 2.6                                 # arriba del panel de la casetera
        paso = omnibot.LOGO_TOMY_LETRA_ANCHO + omnibot.LOGO_TOMY_SEPARACION
        x_palo_de_la_t = -(omnibot.LOGO_TOMY_X0 + omnibot.LOGO_TOMY_LETRA_ANCHO / 2)
        x_palo_de_la_y = -(omnibot.LOGO_TOMY_X0 + 3 * paso + omnibot.LOGO_TOMY_LETRA_ANCHO / 2)
        entre_t_y_o = x_palo_de_la_t - paso / 2
        self.assertGreater(x_palo_de_la_t, x_palo_de_la_y)
        self.assertTrue(self.completo.contains([(x_palo_de_la_t, y_relieve, z)])[0])
        self.assertTrue(self.completo.contains([(x_palo_de_la_y, y_relieve, z)])[0])
        # Arriba del todo: la T tiene su barra y la Y está abierta en V (así se distingue una de la otra)
        z_tope = omnibot.ELEVACION + omnibot.LOGO_TOMY_Z[1] - 0.6
        self.assertTrue(self.completo.contains([(x_palo_de_la_t, y_relieve, z_tope)])[0])
        self.assertFalse(self.completo.contains([(x_palo_de_la_y, y_relieve, z_tope)])[0])
        self.assertFalse(self.completo.contains([(entre_t_y_o, y_relieve, z)])[0])

    def test_la_pantalla_lcd_queda_a_la_izquierda_de_los_botones_visto_de_frente(self):
        # En la foto la ventana del LCD está a la izquierda y los botones T1/AL/T2/M a la derecha
        z_lcd = omnibot.ELEVACION + 257
        y = omnibot.FRENTE_Y + 1.0
        x_ventana_lcd, x_botones = 20.0, -48.0                             # +x del robot = izquierda de la foto
        self.assertFalse(self.completo.contains([(x_ventana_lcd, y, z_lcd)])[0])   # ventana hundida: aire
        self.assertTrue(self.completo.contains([(x_botones, y, omnibot.ELEVACION + 261)])[0])

    def test_tapa_trasera_con_ranuras_y_tornillos(self):
        z = omnibot.ELEVACION + 180
        ranura = (omnibot.TAPA_TRASERA_SEMIANCHO, -88.2, z)               # dentro de la ranura vertical
        al_lado = (omnibot.TAPA_TRASERA_SEMIANCHO - 6, -88.2, z)          # material macizo
        self.assertFalse(self.completo.contains([ranura])[0])
        self.assertTrue(self.completo.contains([al_lado])[0])
        self.assertEqual(len(omnibot.CENTROS_TORNILLOS_TRASEROS), 4)

    def test_tiene_detalle_fino(self):
        self.assertGreater(len(self.completo.faces), 40000)   # antes del detalle fino eran ~20 mil

    def test_stl_binario_ida_y_vuelta(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "completo.stl"
            omnibot.guardar_stl(self.completo, ruta)
            leida = trimesh.load(ruta)
        self.assertEqual(len(leida.faces), len(self.completo.faces))


if __name__ == "__main__":
    unittest.main()
