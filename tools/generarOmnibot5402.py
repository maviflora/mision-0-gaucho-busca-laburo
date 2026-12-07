"""Modelo 3D del Tomy Omnibot 5402 "pelado" (sin poncho, sombrero ni cúpula), a tamaño real, en STL.

Se arma con sólidos simples (cajas, cilindros, esferas, cascos convexos) unidos con booleanas
(trimesh + manifold3d), tomando las medidas de las fotos de docs/referencias3d/omnibot5402/.
Ver specs/omnibot5402Stl.md.

Uso:  python tools/generarOmnibot5402.py

Convenciones (milímetros): z hacia arriba, el frente del robot mira hacia +y, x a lo ancho,
origen en el eje del torso sobre el piso. Cada parte se arma "sin elevar" (con la base apoyada en
z=0) y al final todo se sube ELEVACION mm para que las ruedas toquen el piso.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
import trimesh
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
REFERENCIAS = RAIZ / "docs" / "referencias3d" / "omnibot5402"
SALIDA = RAIZ / "exports" / "omnibot5402"

SECCIONES = 72                              # lados de los cilindros (cuanto más, más redondo)
ELEVACION = 12.0                            # lo que sobresalen las ruedas por debajo de la base

# ---- Medidas sacadas de las fotos (mm) ----
BASE_ALTO_ZOCALO = 27.0                     # zócalo blanco
BASE_ALTO_FRANJA = 48.0                     # hasta acá llega la franja negra
BASE_ALTO_TOTAL = 79.0                      # cubierta en pendiente hasta el pie del torso
BASE_ANCHO_MEDIO = 138.0                    # semiancho de la franja negra
BASE_Y_ATRAS, BASE_Y_ADELANTE = -149.0, 157.0

RUEDA_RADIO, RUEDA_ANCHO = 15.0, 24.0
RUEDA_X = 118.0                             # centro de cada rueda, a cada lado
RUEDAS_Y = (-96.0, -10.0, 85.0)             # tres por lado: atrás, medio y adelante
# Centros en coordenadas finales (ya elevadas)
CENTROS_RUEDAS = [(lado * RUEDA_X, y, RUEDA_RADIO) for lado in (-1, 1) for y in RUEDAS_Y]

TORSO_RADIO = 100.0                         # cilindro trasero
TORSO_Z0, TORSO_Z1 = BASE_ALTO_TOTAL - 4.0, 283.0
FRENTE_SEMIANCHO = 79.0                     # bloque frontal con los paneles
FRENTE_Y = 120.0
COLLAR_RADIO, COLLAR_Z0, COLLAR_Z1 = 104.0, 281.0, 297.0

# Cabeza: bloque en cuña (más alto adelante que atrás) con el visor de los ojos al frente, medida sobre
# las fotos laterales y de frente, y sobre la vista desde arriba de la impresión de Mavi
CABEZA_Y0, CABEZA_Y1 = -66.0, 44.0          # de atrás a adelante del bloque
CABEZA_SEMIANCHO = 56.0
CABEZA_Z0 = 299.0                           # apoya sobre el asiento del collar
CABEZA_TOPE_ATRAS_Z, CABEZA_TOPE_FRENTE_Z = 334.0, 361.0
VISOR_Y0, VISOR_Y1 = 20.0, 48.0             # marco claro del visor, que sobresale del bloque
VISOR_SEMIANCHO = 60.0
OJO_RADIO = 20.0                            # cristal de cada lente
OJO_Y, OJO_Z = 52.0, 335.0
OJO_X = 35.0
_OJOS_SIN_ELEVAR = [(-OJO_X, OJO_Y, OJO_Z), (OJO_X, OJO_Y, OJO_Z)]
BOTON_LATERAL_Y, BOTON_LATERAL_Z = -28.0, 318.0     # botón redondo con anillos en cada costado
BOTON_LATERAL_RADIO = 17.0
CENTROS_OJOS = [(x, y, z + ELEVACION) for x, y, z in _OJOS_SIN_ELEVAR]

PLACA_X0, PLACA_X1 = 111.0, 144.0           # espesor de la placa del brazo, medido desde el eje
PLACA_Z0, PLACA_Z1 = 116.0, 288.0
PLACA_ANCHO_Y = 80.0
MANO_X0, MANO_X1 = 115.0, 163.0
MANO_Y0, MANO_Y1 = 59.0, 194.0
MANO_Z0, MANO_Z1 = 114.0, 192.0

# Cordón de perlitas que baja del hombro a la mano (coordenadas finales)
PERLA_RADIO = 2.6
PERLA_X, PERLA_Y = 112.0, 41.0
PERLAS_Z = np.arange(272.0, 191.0, -5.5)
CENTROS_PERLAS = [(lado * PERLA_X, PERLA_Y, float(z) + ELEVACION) for lado in (-1, 1) for z in PERLAS_Z]

# Logo TOMY en relieve debajo de la casetera
LOGO_TOMY_Z = (148.0, 156.0)
LOGO_TOMY_LETRA_ANCHO = 6.6
LOGO_TOMY_SEPARACION = 2.2
LOGO_TOMY_X0 = -(4 * LOGO_TOMY_LETRA_ANCHO + 3 * LOGO_TOMY_SEPARACION) / 2
LOGO_TOMY_TRAZO = 1.6

# Tapa trasera con ranuras y cuatro tornillos
TAPA_TRASERA_SEMIANCHO = 46.0
TAPA_TRASERA_Z = (110.0, 250.0)
CENTROS_TORNILLOS_TRASEROS = [(x, -93.0, z) for x in (-40.0, 40.0) for z in (120.0, 240.0)]


# --------------------------------------------------------------------------------------------
# Primitivas
# --------------------------------------------------------------------------------------------
def caja(x0, x1, y0, y1, z0, z1) -> trimesh.Trimesh:
    """Caja entre dos esquinas."""
    malla = trimesh.creation.box(extents=(x1 - x0, y1 - y0, z1 - z0))
    malla.apply_translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    return malla


def caja_redondeada(x0, x1, y0, y1, z0, z1, radio: float) -> trimesh.Trimesh:
    """Caja con todas las aristas redondeadas: casco convexo de 8 esferas en las esquinas."""
    bola = trimesh.creation.icosphere(subdivisions=2, radius=radio)
    puntos = []
    for x in (x0 + radio, x1 - radio):
        for y in (y0 + radio, y1 - radio):
            for z in (z0 + radio, z1 - radio):
                puntos.append(bola.vertices + (x, y, z))
    return trimesh.PointCloud(np.vstack(puntos)).convex_hull


def cilindro(centro, radio: float, largo: float, eje: str = "z") -> trimesh.Trimesh:
    """Cilindro centrado en `centro`, con su eje a lo largo de x, y o z."""
    malla = trimesh.creation.cylinder(radius=radio, height=largo, sections=SECCIONES)
    if eje == "x":
        malla.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, (0, 1, 0)))
    elif eje == "y":
        malla.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, (1, 0, 0)))
    malla.apply_translation(centro)
    return malla


def esfera(centro, radio: float, subdivisiones: int = 2) -> trimesh.Trimesh:
    malla = trimesh.creation.icosphere(subdivisions=subdivisiones, radius=radio)
    malla.apply_translation(centro)
    return malla


def elipsoide(radios, centro) -> trimesh.Trimesh:
    malla = trimesh.creation.icosphere(subdivisions=5, radius=1.0)
    malla.apply_scale(radios)
    malla.apply_translation(centro)
    return malla


def capsula_plana(x0, x1, y_centro, z0, z1, ancho_y: float) -> trimesh.Trimesh:
    """Placa tipo píldora vertical (cápsula chata) entre x0 y x1: casco de dos cilindros con eje en x."""
    radio = ancho_y / 2
    return trimesh.PointCloud(np.vstack([
        cilindro(((x0 + x1) / 2, y_centro, z0 + radio), radio, x1 - x0, "x").vertices,
        cilindro(((x0 + x1) / 2, y_centro, z1 - radio), radio, x1 - x0, "x").vertices])).convex_hull


def barra_xz(x0, z0, x1, z1, trazo: float, y0: float, y1: float) -> trimesh.Trimesh:
    """Barra de sección `trazo` que va del punto (x0,z0) al (x1,z1) con profundidad y0..y1 (para las letras)."""
    largo = float(np.hypot(x1 - x0, z1 - z0)) + trazo * 0.5
    barra = trimesh.creation.box(extents=(largo, y1 - y0, trazo))
    angulo = np.arctan2(z1 - z0, x1 - x0)
    barra.apply_transform(trimesh.transformations.rotation_matrix(-angulo, (0, 1, 0)))
    barra.apply_translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    return barra


def unir(mallas: list[trimesh.Trimesh]) -> trimesh.Trimesh:
    return trimesh.boolean.union(mallas, engine="manifold")


def restar(base: trimesh.Trimesh, *quitar: trimesh.Trimesh) -> trimesh.Trimesh:
    return trimesh.boolean.difference([base, *quitar], engine="manifold")


def interseccion(*mallas: trimesh.Trimesh) -> trimesh.Trimesh:
    return trimesh.boolean.intersection(list(mallas), engine="manifold")


def ranura_perimetral(x0, x1, y, z0, z1, profundidad: float = 1.5, ancho: float = 1.2) -> trimesh.Trimesh:
    """Ranura que le da la vuelta a una pieza prismática en el plano y (marca de las costillas)."""
    exterior = caja(x0 - 1, x1 + 1, y, y + ancho, z0 - 1, z1 + 1)
    interior = caja(x0 + profundidad, x1 - profundidad, y - 1, y + ancho + 1, z0 + profundidad, z1 - profundidad)
    return restar(exterior, interior)


def reflejar_x(mallas: list[trimesh.Trimesh]) -> list[trimesh.Trimesh]:
    """Refleja piezas respecto del plano x=0.

    Las medidas del frente se tomaron sobre las fotos, donde la derecha de la foto es +x. Pero el eje x del
    modelo tiene su +x a la izquierda de quien mira al robot de frente, así que los detalles asimétricos
    (pantalla, botones, letras) se reflejan para que se vean igual que en las fotos.
    """
    reflejadas = []
    for malla in mallas:
        copia = malla.copy()
        copia.apply_transform(np.diag([-1.0, 1.0, 1.0, 1.0]))
        if copia.volume < 0:
            copia.invert()                                   # el reflejo da vuelta las caras: se vuelven a orientar hacia afuera
        reflejadas.append(copia)
    return reflejadas


def altura_tope_cabeza(y: float) -> float:
    """Altura del tope inclinado de la cabeza a la profundidad y (sube hacia el frente; el visor queda a la altura del frente)."""
    fraccion = np.clip((y - CABEZA_Y0) / (CABEZA_Y1 - CABEZA_Y0), 0.0, 1.0)
    return float(CABEZA_TOPE_ATRAS_Z + fraccion * (CABEZA_TOPE_FRENTE_Z - CABEZA_TOPE_ATRAS_Z))


def ranura_en_tope(x0, x1, y0, y1, profundidad: float) -> trimesh.Trimesh:
    """Ranura que sigue la inclinación del tope de la cabeza (para costuras y juntas de paneles)."""
    puntos = []
    for x in (x0, x1):
        for y in (y0, y1):
            puntos += [(x, y, altura_tope_cabeza(y) - profundidad), (x, y, altura_tope_cabeza(y) + 3.0)]
    return trimesh.PointCloud(np.array(puntos)).convex_hull


def espejar_x(lado: int, a: float, b: float) -> list[float]:
    """Límites (a, b) medidos desde el eje, llevados al lado izquierdo (-1) o derecho (+1), ordenados."""
    return sorted((lado * a, lado * b))


# --------------------------------------------------------------------------------------------
# Partes
# --------------------------------------------------------------------------------------------
def construir_base() -> trimesh.Trimesh:
    """Zócalo blanco, franja negra, cubierta en pendiente y las seis ruedas con su tapa de eje."""
    zocalo = caja_redondeada(-BASE_ANCHO_MEDIO + 6, BASE_ANCHO_MEDIO - 6, BASE_Y_ATRAS + 8, BASE_Y_ADELANTE - 8,
                             0, BASE_ALTO_ZOCALO + 2, 6)
    franja = caja_redondeada(-BASE_ANCHO_MEDIO, BASE_ANCHO_MEDIO, BASE_Y_ATRAS, BASE_Y_ADELANTE,
                             BASE_ALTO_ZOCALO, BASE_ALTO_FRANJA, 6)
    # La cubierta es un tronco: sale de la franja y se angosta hasta el pie del torso
    abajo = caja(-BASE_ANCHO_MEDIO + 4, BASE_ANCHO_MEDIO - 4, BASE_Y_ATRAS + 4, BASE_Y_ADELANTE - 4,
                 BASE_ALTO_FRANJA - 1, BASE_ALTO_FRANJA)
    arriba = caja(-124, 124, -125, 140, BASE_ALTO_TOTAL - 1, BASE_ALTO_TOTAL)
    cubierta = trimesh.PointCloud(np.vstack([abajo.vertices, arriba.vertices])).convex_hull
    ruedas = []
    for lado in (-1, 1):
        for y in RUEDAS_Y:
            z_centro = RUEDA_RADIO - ELEVACION
            ruedas.append(cilindro((lado * RUEDA_X, y, z_centro), RUEDA_RADIO, RUEDA_ANCHO, "x"))
            ruedas.append(cilindro((lado * (RUEDA_X + RUEDA_ANCHO / 2), y, z_centro), 6.0, 3.0, "x"))   # tapa del eje
    return unir([zocalo, franja, cubierta, *ruedas])


def _logo_tomy(y: float) -> list[trimesh.Trimesh]:
    """Letras T-O-M-Y en relieve armadas con barras, sobre el panel de la casetera."""
    z0, z1 = LOGO_TOMY_Z
    alto, ancho, trazo = z1 - z0, LOGO_TOMY_LETRA_ANCHO, LOGO_TOMY_TRAZO
    ya, yb = y + 1.2, y + 3.2
    paso = ancho + LOGO_TOMY_SEPARACION
    x_t, x_o, x_m, x_y = (LOGO_TOMY_X0 + k * paso for k in range(4))
    barra = lambda xa, za, xb, zb: barra_xz(xa, za, xb, zb, trazo, ya, yb)
    letras = [barra(x_t, z1 - trazo / 2, x_t + ancho, z1 - trazo / 2),                 # T
              barra(x_t + ancho / 2, z0, x_t + ancho / 2, z1),
              barra(x_o, z0 + trazo / 2, x_o + ancho, z0 + trazo / 2),                 # O: un marco
              barra(x_o, z1 - trazo / 2, x_o + ancho, z1 - trazo / 2),
              barra(x_o + trazo / 2, z0, x_o + trazo / 2, z1),
              barra(x_o + ancho - trazo / 2, z0, x_o + ancho - trazo / 2, z1),
              barra(x_m + trazo / 2, z0, x_m + trazo / 2, z1),                         # M: dos palos y una V
              barra(x_m + ancho - trazo / 2, z0, x_m + ancho - trazo / 2, z1),
              barra(x_m + trazo / 2, z1, x_m + ancho / 2, z0 + alto * 0.35),
              barra(x_m + ancho - trazo / 2, z1, x_m + ancho / 2, z0 + alto * 0.35),
              barra(x_y + trazo / 2, z1, x_y + ancho / 2, z0 + alto * 0.45),           # Y
              barra(x_y + ancho - trazo / 2, z1, x_y + ancho / 2, z0 + alto * 0.45),
              barra(x_y + ancho / 2, z0, x_y + ancho / 2, z0 + alto * 0.5)]
    return letras


def _panel_de_programacion(y: float) -> tuple[list, list]:
    """Reloj/programador: marco, ventana LCD, rótulos, botones T1 AL T2 M SET, interruptor, botones y perilla."""
    relieves, huecos = [], []
    relieves.append(caja_redondeada(-54, 62, y - 1, y + 1.2, 217, 278, 1.0))             # marco del panel
    huecos.append(caja(-48, 22, y + 0.2, y + 3, 245, 269))                              # ventana del LCD
    relieves.append(caja(-46, -4, y, y + 2.0, 271.2, 273.4))                            # rótulo "COMPUTER PROGRAMMING"
    relieves.append(caja(-46, 12, y, y + 2.0, 238.8, 240.6))                            # rótulo T1,T2-TIME AL-ALARM
    for fila_z in (258, 249):                                                           # T1 AL / T2 M
        for x0 in (31, 44):
            relieves.append(caja_redondeada(x0, x0 + 10, y, y + 3.4, fila_z, fila_z + 7, 0.8))
    relieves.append(caja_redondeada(34, 52, y, y + 3.4, 240, 246, 0.8))                 # botón SET
    relieves.append(cilindro((51, y + 1.5, 271), 3.6, 3.0, "y"))                        # dial TC
    # Fila de abajo: interruptor ON/OFF con su corredera, tres botones de programa, perilla de volumen
    huecos.append(caja(-51, -28, y + 0.4, y + 3, 220, 236))
    relieves.append(caja_redondeada(-44, -37, y, y + 4.2, 223, 233, 0.8))
    for numero in range(3):
        x0 = -8 + numero * 12.3
        relieves.append(caja_redondeada(x0, x0 + 10, y, y + 3.4, 220, 231, 0.8))
    relieves.append(cilindro((41, y + 0.8, 226), 10, 2.0, "y"))                         # base de la perilla
    relieves.append(cilindro((41, y + 2.5, 226), 7.5, 5.0, "y"))                        # perilla
    huecos.append(caja(40.3, 41.7, y + 4.0, y + 6, 226, 233))                           # raya indicadora
    # Tiras de agarre a los dos costados del panel, con sus ranuras
    for lado in (-1, 1):
        x0, x1 = (-77, -56) if lado < 0 else (64, 80)
        relieves.append(caja_redondeada(x0, x1, y - 1, y + 1.6, 197, 270, 1.0))
        for z in (205, 209.5, 214, 218.5):
            huecos.append(caja(x0 + 3, x1 - 3, y + 0.6, y + 2, z, z + 1.4))
        huecos.append(caja(x0 + 4, x1 - 4, y + 0.6, y + 2, 252, 262))                    # ventanita arriba
    return relieves, huecos


def _casetera(y: float) -> tuple[list, list]:
    """Casetera: panel oscuro, ranura de la tapa con su botón, jack de micrófono, seis teclas y su fila de bloques."""
    relieves, huecos = [], []
    relieves.append(caja_redondeada(-71, 73, y - 1, y + 2, 143, 201, 1.0))
    huecos.append(caja(-53, 20, y + 1.0, y + 3, 203, 211))                              # ranura de la tapa
    relieves.append(caja(36, 47, y, y + 3.0, 202, 213))                                 # botón naranja de la tapa
    relieves.append(cilindro((-60, y + 1.5, 192), 5.0, 3.0, "y"))                       # jack de micrófono
    huecos.append(cilindro((-60, y + 3.5, 192), 2.8, 3.0, "y"))
    for numero in range(6):
        x0 = -54 + numero * 19.5
        relieves.append(caja_redondeada(x0, x0 + 17, y, y + 4.5, 178, 196, 0.8))        # tecla
        relieves.append(caja(x0, x0 + 17, y, y + 3.4, 162, 174))                        # bloque oscuro de abajo
        huecos.append(caja(x0 + 4, x0 + 13, y + 3.8, y + 5, 183, 184.4))                # símbolo grabado
    relieves.append(caja(-36, -17, y, y + 3.8, 160, 177))                               # botón naranja de grabar
    relieves += _logo_tomy(y)
    return relieves, huecos


def _laterales_y_parlante(y: float) -> tuple[list, list]:
    """Rejilla del parlante en el frente y paneles/ventilas en los costados del bloque frontal."""
    huecos = []
    for z in np.arange(BASE_ALTO_TOTAL + 5, 140, 5.0):                                  # parlante
        huecos.append(caja(-FRENTE_SEMIANCHO + 4, FRENTE_SEMIANCHO - 4, y - 1.8, y + 1, z, z + 2.4))
    for lado in (-1, 1):
        x_cara = lado * FRENTE_SEMIANCHO
        x0, x1 = sorted((x_cara - lado * 1.4, x_cara + lado * 2))
        for y0 in (62, 80, 98):                                                         # ventanitas de los costados
            for z0 in (222, 242):
                huecos.append(caja(x0, x1, y0, y0 + 15, z0, z0 + 16))
        for z in range(105, 136, 5):                                                    # ventilas
            huecos.append(caja(x0, x1, 68, 112, z, z + 2))
    return [], huecos


def _espalda() -> tuple[list, list]:
    """Tapa trasera: ranuras verticales y horizontales, cuatro tornillos, medallón y dos juntas alrededor."""
    relieves, huecos = [], []
    z0, z1 = TAPA_TRASERA_Z
    ancho = TAPA_TRASERA_SEMIANCHO
    for lado in (-1, 1):
        huecos.append(caja(lado * ancho - 0.6, lado * ancho + 0.6, -102, -87.5, z0, z1))
    anillo = restar(cilindro((0, 0, 0), 102, 1.2), cilindro((0, 0, 0), 98.8, 3))         # ranura circular de 1,2 mm
    for z in (z0, z1):                                                                  # tramos horizontales de la tapa
        huecos.append(interseccion(anillo.copy().apply_translation((0, 0, z)),
                                   caja(-ancho - 0.6, ancho + 0.6, -110, 0, z - 2, z + 2)))
    for z in (95, 262):                                                                 # juntas que rodean la espalda
        huecos.append(interseccion(anillo.copy().apply_translation((0, 0, z)),
                                   caja(-120, 120, -120, 0, z - 2, z + 2)))
    for x, y, z in CENTROS_TORNILLOS_TRASEROS:
        relieves.append(cilindro((x, y, z), 2.6, 4.6, "y"))
        huecos.append(caja(x - 1.4, x + 1.4, y - 3, y - 1.6, z - 0.4, z + 0.4))        # ranura del tornillo
    relieves.append(cilindro((0, -99.5, 180), 14.0, 5.0, "y"))                          # medallón
    relieves.append(cilindro((0, -102.0, 180), 9.0, 2.0, "y"))
    return relieves, huecos


def construir_torso() -> trimesh.Trimesh:
    """Cuerpo: cilindro atrás, bloque frontal con paneles, collar rayado, y todos los relieves."""
    cuerpo = unir([cilindro((0, 0, (TORSO_Z0 + TORSO_Z1) / 2), TORSO_RADIO, TORSO_Z1 - TORSO_Z0),
                   caja(-FRENTE_SEMIANCHO, FRENTE_SEMIANCHO, 0, FRENTE_Y, TORSO_Z0, TORSO_Z1),
                   cilindro((0, 0, (COLLAR_Z0 + COLLAR_Z1) / 2), COLLAR_RADIO, COLLAR_Z1 - COLLAR_Z0)])
    relieves, huecos = [], []
    for armado, asimetrico in ((_panel_de_programacion, True), (_casetera, True), (_laterales_y_parlante, False)):
        r, h = armado(FRENTE_Y)
        if asimetrico:
            r, h = reflejar_x(r), reflejar_x(h)
        relieves += r
        huecos += h
    r, h = _espalda()
    relieves += r
    huecos += h
    # Collar: dos anillos (negro y rojo en el original) con una ranura en el medio, y el asiento de la cabeza
    relieves += [cilindro((0, 0, 285.5), COLLAR_RADIO + 1.0, 3.0), cilindro((0, 0, 290.5), COLLAR_RADIO + 1.0, 3.0),
                 cilindro((0, 0, COLLAR_Z1 + 1.5), 100.0, 3.0), cilindro((0, 0, COLLAR_Z1 + 4.0), 62.0, 2.5)]
    for radio in (76.0, 88.0):                                                   # anillos concéntricos del asiento
        relieves.append(restar(cilindro((0, 0, COLLAR_Z1 + 3.4), radio + 0.8, 1.4), cilindro((0, 0, COLLAR_Z1 + 3.4), radio - 0.8, 4.0)))
    return restar(unir([cuerpo, *relieves]), *huecos)


def construir_cabeza() -> trimesh.Trimesh:
    """Cabeza a la vista (sin cúpula), tomada de las fotos: cuña con tope inclinado y costuras, lengüeta trasera,
    botones redondos con anillos a los costados y, al frente, el visor con dos tubos de lente unidos por la raya roja."""
    y0, y1, ancho = CABEZA_Y0, CABEZA_Y1, CABEZA_SEMIANCHO
    # Cuña: caja con el tope inclinado, más alta adelante
    puntos = [(x, y, z) for x in (-ancho, ancho)
              for y, z in ((y0, CABEZA_Z0), (y1, CABEZA_Z0), (y1, CABEZA_TOPE_FRENTE_Z), (y0, CABEZA_TOPE_ATRAS_Z))]
    cuna = trimesh.PointCloud(np.array(puntos)).convex_hull
    lengueta = caja_redondeada(-14, 14, y0 - 16, y0 + 4, CABEZA_Z0, 317, 2.0)
    # Botón redondo de cada costado: disco que sobresale 3 mm
    botones = [cilindro((lado * (ancho + 1.0), BOTON_LATERAL_Y, BOTON_LATERAL_Z), BOTON_LATERAL_RADIO, 4.0, "x")
               for lado in (-1, 1)]
    # Visor: marco claro, placa oscura que une los dos ojos (estadio), tubos de lente con aro, cristal y raya roja
    visor = caja_redondeada(-VISOR_SEMIANCHO, VISOR_SEMIANCHO, VISOR_Y0, VISOR_Y1, CABEZA_Z0 + 1, CABEZA_TOPE_FRENTE_Z, 4.0)
    placa = trimesh.PointCloud(np.vstack([cilindro((lado * OJO_X, 45.0, OJO_Z), 25.5, 9.0, "y").vertices
                                          for lado in (-1, 1)])).convex_hull
    mallas = [cuna, lengueta, visor, placa, caja(-1.5, 1.5, 44, 58, 312, 358), *botones]
    for x, y, z in _OJOS_SIN_ELEVAR:
        mallas.append(restar(cilindro((x, 53.5, z), 25.5, 7.0, "y"), cilindro((x, 53.5, z), 20.5, 9.0, "y")))   # tubo de la lente
        mallas.append(elipsoide((OJO_RADIO, 7.0, OJO_RADIO), (x, y, z)))                                         # cristal convexo
    cabeza = unir(mallas)
    # Costuras del tope (una central y tres transversales) y anillos grabados en los botones
    ranuras = [ranura_en_tope(-0.8, 0.8, y0 + 6, y1 - 6, 1.5)]
    ranuras += [ranura_en_tope(-ancho - 1, ancho + 1, y, y + 1.4, 1.2) for y in (-40.0, -12.0, 12.0)]
    for lado in (-1, 1):
        for radio in (12.0, 7.0):
            anillo = restar(cilindro((lado * (ancho + 2.5), BOTON_LATERAL_Y, BOTON_LATERAL_Z), radio + 0.6, 3.0, "x"),
                            cilindro((lado * (ancho + 2.5), BOTON_LATERAL_Y, BOTON_LATERAL_Z), radio - 0.6, 5.0, "x"))
            ranuras.append(anillo)
    return restar(cabeza, *ranuras)


def banda_diagonal(x_cara: float, lado: int) -> trimesh.Trimesh:
    """Banda oscura en diagonal de la placa del brazo (se recorta después con la píldora)."""
    banda = trimesh.creation.box(extents=(4.0, 120.0, 17.0))
    banda.apply_transform(trimesh.transformations.rotation_matrix(np.radians(-38), (1, 0, 0)))
    banda.apply_translation((x_cara - lado * 0.8, 0, 218))
    return banda


def construir_brazo(lado: int) -> trimesh.Trimesh:
    """Brazo: articulación, placa en píldora con relieves, codo con costillas, mano con hueco y cordón de perlitas."""
    x = lambda a, b: espejar_x(lado, a, b)
    cara_afuera = lado * PLACA_X1
    articulacion = unir([cilindro((lado * 105, 0, 232), 16, 28, "x"),
                         cilindro((lado * 100, 0, 232), 19, 5, "x"), cilindro((lado * 112, 0, 232), 19, 5, "x")])
    # Placa: píldora con la cara exterior hundida (queda el borde) y la banda diagonal en relieve
    placa = capsula_plana(*x(PLACA_X0, PLACA_X1), 0.0, PLACA_Z0, PLACA_Z1, PLACA_ANCHO_Y)
    hundimiento = capsula_plana(*sorted((cara_afuera - lado * 1.6, cara_afuera + lado * 1)), 0.0,
                                PLACA_Z0 + 8, PLACA_Z1 - 8, PLACA_ANCHO_Y - 16)
    recorte = capsula_plana(*sorted((cara_afuera - lado * 2.4, cara_afuera + lado * 0.8)), 0.0,
                            PLACA_Z0 + 7, PLACA_Z1 - 7, PLACA_ANCHO_Y - 14)
    placa = unir([restar(placa, hundimiento), interseccion(banda_diagonal(cara_afuera, lado), recorte)])
    # Codo con costillas y mano con surcos, hueco circular, centro elevado y cuatro tornillos
    codo = restar(caja(*x(PLACA_X0, PLACA_X1), 36, 62, MANO_Z0 + 6, MANO_Z1 - 4),
                  *[ranura_perimetral(*x(PLACA_X0, PLACA_X1), y, MANO_Z0 + 6, MANO_Z1 - 4, 1.2, 1.0) for y in (42, 47, 52, 57)])
    y_hueco, z_hueco = (MANO_Y0 + MANO_Y1) / 2 + 12, (MANO_Z0 + MANO_Z1) / 2
    surcos = [ranura_perimetral(*x(MANO_X0, MANO_X1), y, MANO_Z0, MANO_Z1, 1.6, 1.2) for y in (64, 69, 74, 79)]
    tornillos = [cilindro((lado * (MANO_X1 - 0.5), y_hueco + dy, z_hueco + dz), 2.0, 3.0, "x")
                 for dy in (-31, 31) for dz in (-31, 31)]
    hueco = cilindro((lado * (MANO_X1 - 3), y_hueco, z_hueco), 26, 7, "x")
    mano = restar(caja_redondeada(*x(MANO_X0, MANO_X1), MANO_Y0, MANO_Y1, MANO_Z0, MANO_Z1, 7), hueco, *surcos, *tornillos)
    mano = unir([mano, cilindro((lado * (MANO_X1 - 5), y_hueco, z_hueco), 13, 6, "x")])
    perlas = [esfera((lado * PERLA_X, PERLA_Y, float(z)), PERLA_RADIO) for z in PERLAS_Z]
    return unir([articulacion, placa, codo, mano, *perlas])


# --------------------------------------------------------------------------------------------
# Armado y salida
# --------------------------------------------------------------------------------------------
def construir_partes() -> dict[str, trimesh.Trimesh]:
    """Todas las partes del robot por separado, ya en su posición final (subidas ELEVACION mm)."""
    partes = {"base": construir_base(), "torso": construir_torso(), "cabeza": construir_cabeza(),
              "brazoIzquierdo": construir_brazo(-1), "brazoDerecho": construir_brazo(1)}
    for malla in partes.values():
        malla.apply_translation((0, 0, ELEVACION))
    return partes


def unir_partes(partes: dict[str, trimesh.Trimesh]) -> trimesh.Trimesh:
    """Todo el robot en un solo sólido."""
    return unir(list(partes.values()))


def guardar_stl(malla: trimesh.Trimesh, ruta: Path) -> None:
    malla.export(str(ruta), file_type="stl")


# --------------------------------------------------------------------------------------------
# Vistas previas (rasterizador propio con z-buffer; no hace falta OpenGL)
# --------------------------------------------------------------------------------------------
COLORES = {"base": (222, 216, 200), "torso": (226, 221, 205), "cabeza": (232, 228, 216),
           "brazoIzquierdo": (226, 221, 205), "brazoDerecho": (226, 221, 205)}
NEGRO, ROJO, NARANJA, VIOLETA = (30, 30, 32), (170, 40, 35), (225, 110, 40), (110, 50, 150)


def _color_por_triangulo(nombre: str, malla: trimesh.Trimesh) -> np.ndarray:
    """Color base de la parte con ojos violetas, manos y franjas negras y detalles naranjas, como en las fotos."""
    centros = malla.triangles_center - np.array([0, 0, ELEVACION])      # volver al sistema sin elevar
    colores = np.tile(np.array(COLORES[nombre], float), (len(centros), 1))
    if nombre == "cabeza":
        en_visor = (centros[:, 1] > 44) & (np.abs(centros[:, 2] - OJO_Z) < 27) & (np.abs(centros[:, 0]) < 62)
        colores[en_visor] = NEGRO                                           # placa y tubos oscuros
        for x, _, z in _OJOS_SIN_ELEVAR:
            cerca = np.hypot(centros[:, 0] - x, centros[:, 2] - z) < OJO_RADIO - 0.5
            colores[cerca & (centros[:, 1] > OJO_Y)] = VIOLETA              # cristal de la lente
        colores[(np.abs(centros[:, 0]) < 2) & (centros[:, 1] > 44) & (centros[:, 2] > 311)] = ROJO
    if nombre.startswith("brazo"):
        colores[(centros[:, 1] > MANO_Y0) & (np.abs(centros[:, 0]) > MANO_X0 - 1) & (centros[:, 2] < MANO_Z1 + 1)] = NEGRO
        en_banda = np.abs(centros[:, 2] - 218 + centros[:, 1] * np.tan(np.radians(38))) < 9
        colores[en_banda & (np.abs(centros[:, 0]) > PLACA_X1 - 3) & (np.abs(centros[:, 1]) < 40) & (centros[:, 2] > 180)] = NEGRO
    if nombre == "base":
        colores[(centros[:, 2] > BASE_ALTO_ZOCALO) & (centros[:, 2] < BASE_ALTO_FRANJA - 1)] = NEGRO
        colores[centros[:, 2] < 0] = NEGRO                                  # ruedas
    if nombre == "torso":
        frente = centros[:, 1] > FRENTE_Y - 0.5
        colores[frente & (centros[:, 2] > 143) & (centros[:, 2] < 201) & (np.abs(centros[:, 0]) < 72)] = NEGRO   # casetera
        colores[frente & (centros[:, 2] > 245) & (centros[:, 2] < 269) & (centros[:, 0] > -22) & (centros[:, 0] < 48)] = (150, 175, 150)  # LCD
        colores[frente & (centros[:, 2] > 160) & (centros[:, 2] < 177) & (centros[:, 0] > 17) & (centros[:, 0] < 36)] = NARANJA
        radio_xy = np.hypot(centros[:, 0], centros[:, 1])
        colores[(centros[:, 2] > 284) & (centros[:, 2] < 287.5) & (radio_xy > COLLAR_RADIO)] = NEGRO
        colores[(centros[:, 2] > 289) & (centros[:, 2] < 292.5) & (radio_xy > COLLAR_RADIO)] = ROJO
    return colores


def renderizar(partes: dict[str, trimesh.Trimesh], guino_grados: float, cabeceo_grados: float = 8,
               alto_px: int = 900) -> Image.Image:
    """Imagen ortogonal del robot girado `guino_grados` alrededor de z (0 = de frente)."""
    guino, cabeceo = np.radians(guino_grados), np.radians(cabeceo_grados)
    giro = np.array([[np.cos(guino), -np.sin(guino), 0], [np.sin(guino), np.cos(guino), 0], [0, 0, 1]])
    inclinacion = np.array([[1, 0, 0], [0, np.cos(cabeceo), -np.sin(cabeceo)], [0, np.sin(cabeceo), np.cos(cabeceo)]])
    rotar = lambda puntos: puntos @ giro.T @ inclinacion.T
    luz = np.array([-0.35, 0.55, 0.75]); luz /= np.linalg.norm(luz)    # desde arriba, un poco a la izquierda, hacia la cámara
    escala = alto_px / 400.0
    ancho_px = int(alto_px * 1.0)
    color = np.full((alto_px, ancho_px, 3), 255, np.uint8)
    profundidad = np.full((alto_px, ancho_px), np.inf)

    def dibujar(nombre, malla):
        vertices = rotar(malla.vertices)
        colores = _color_por_triangulo(nombre, malla)
        normales = rotar(malla.face_normals)
        sombra = 0.45 + 0.65 * np.clip(normales @ luz, 0, 1)
        # Pantalla: la cámara está en +y mirando al frente del robot, así que su +x queda a la izquierda
        pantalla = np.stack([ancho_px / 2 - vertices[:, 0] * escala, alto_px - 12 - vertices[:, 2] * escala,
                             -vertices[:, 1]], axis=1)
        for cara, (a, b, c) in enumerate(malla.faces):
            if normales[cara, 1] < -0.0:                       # mira para atrás: no se ve
                continue
            p = pantalla[[a, b, c]]
            x0, x1 = int(max(p[:, 0].min(), 0)), int(min(p[:, 0].max() + 1, ancho_px - 1))
            y0, y1 = int(max(p[:, 1].min(), 0)), int(min(p[:, 1].max() + 1, alto_px - 1))
            if x1 < x0 or y1 < y0:
                continue
            xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
            if abs(d) < 1e-9:
                continue
            w0 = ((p[1, 1] - p[2, 1]) * (xs - p[2, 0]) + (p[2, 0] - p[1, 0]) * (ys - p[2, 1])) / d
            w1 = ((p[2, 1] - p[0, 1]) * (xs - p[2, 0]) + (p[0, 0] - p[2, 0]) * (ys - p[2, 1])) / d
            w2 = 1 - w0 - w1
            dentro = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
            if not dentro.any():
                continue
            z = w0 * p[0, 2] + w1 * p[1, 2] + w2 * p[2, 2]
            sub = profundidad[y0:y1 + 1, x0:x1 + 1]
            gana = dentro & (z < sub)
            sub[gana] = z[gana]
            color[y0:y1 + 1, x0:x1 + 1][gana] = np.clip(colores[cara] * sombra[cara], 0, 255).astype(np.uint8)

    for nombre, malla in partes.items():
        dibujar(nombre, malla)
    return Image.fromarray(color)


def comparar_con_fotos(partes: dict[str, trimesh.Trimesh], ruta: Path) -> None:
    """Pone cada vista del modelo al lado de la foto real correspondiente."""
    pares = [(0, "frente.jpg", "frente"), (90, "lateralDerecho.jpg", "lateral derecho"), (180, "atras.jpg", "atrás")]
    filas = []
    for guino, foto, titulo in pares:
        modelo = renderizar(partes, guino, cabeceo_grados=0 if guino else 4, alto_px=560)
        real = Image.open(REFERENCIAS / foto).convert("RGB")
        real = real.resize((int(real.width * 560 / real.height), 560))
        fila = Image.new("RGB", (modelo.width + real.width + 10, 580), "white")
        fila.paste(modelo, (0, 20)); fila.paste(real, (modelo.width + 10, 20))
        ImageDraw.Draw(fila).text((6, 3), f"modelo - {titulo}  |  foto real", fill=(0, 0, 0))
        filas.append(fila)
    hoja = Image.new("RGB", (max(f.width for f in filas), sum(f.height for f in filas)), "white")
    y = 0
    for fila in filas:
        hoja.paste(fila, (0, y)); y += fila.height
    hoja.save(ruta)


def exportar() -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)
    partes = construir_partes()
    completo = unir_partes(partes)
    guardar_stl(completo, SALIDA / "omnibot5402_completo.stl")
    for nombre, malla in partes.items():
        guardar_stl(malla, SALIDA / f"omnibot5402_{nombre}.stl")
    renderizar(partes, 30, 14, 1000).save(SALIDA / "vista3cuartos.png")
    comparar_con_fotos(partes, SALIDA / "vistaComparada.png")
    ancho, fondo, alto = completo.extents
    print(f"completo: {ancho:.0f} ancho x {fondo:.0f} fondo x {alto:.0f} alto mm, "
          f"{len(completo.faces)} triángulos, hermético={completo.is_watertight}, volumen={completo.volume / 1000:.0f} cm3")
    print("escrito en", SALIDA)


if __name__ == "__main__":
    exportar()
