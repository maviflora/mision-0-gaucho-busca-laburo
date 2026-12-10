"""Muñeca chica de la matrioshka con encastre rústico: pasadores cuadrados gruesos y sueltos.

Ver specs/matrioshkaOmnibot.md. Uso (desde la raíz del repo):  python tools/generarMunecaChicaRustica.py
Reemplaza la lengüeta (0,4 mm) y las espigas (2 mm) que no aguantaron la impresión. Mismo tamaño que antes.
"""
from __future__ import annotations

import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import trimesh

RAIZ = Path(__file__).resolve().parent.parent
if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

from tools import generarMatrioshkaOmnibot as matrioshka  # noqa: E402
from tools import generarOmnibot5402 as omnibot           # noqa: E402

SALIDA = RAIZ / "exports" / "matrioshkaOmnibot_chica"
ALTURA_MM = 77.6                      # la cuarta muñeca del set de 4

# --- Pasadores (mm) ------------------------------------------------------------------------------
PASADOR_LADO_MM = 3.5                 # sección cuadrada: se imprime acostado, sin soportes
PASADOR_APRETADO_MM = 3.65            # repuesto por si los comunes quedan flojos
AGUJERO_LADO_MM = 3.8                 # 0,15 mm de aire por lado
CHAFLAN_MM = 0.4                      # puntas biseladas para que entre sin pelear
LARGO_DE_UNION_MM = 8.0               # pasador entre mitades: 4 mm en cada una
PROFUNDIDAD_DE_UNION_MM = 4.3
LARGO_DE_BRAZO_MM = 6.0               # pasador del brazo: 3 mm en el cuerpo y 3 en el brazo
PROFUNDIDAD_EN_CUERPO_MM = 3.3
PROFUNDIDAD_EN_BRAZO_MM = 3.0

# --- Engrosados que abrazan los pasadores --------------------------------------------------------
TACO_LADO_MM = 6.2
TACO_FONDO_MM = 5.8                   # cuánto avanza el taco desde el corte hacia cada mitad
TACO_SALIENTE_MM = 5.0                # cuánto se mete hacia adentro desde la pared
ALTURAS_DE_UNION_MM = (9.0, 51.0)     # un par en la base y otro arriba del torso

# --- Brazos --------------------------------------------------------------------------------------
BRAZO_FACTOR_ESPESOR = 0.55           # fracción del espesor real que se conserva (antes 0,18: salía finito)
RESPALDO_MM = 2.0                     # placa plana detrás de todo el brazo
BRAZO_Y_DEL_PASADOR_MM = -4.5         # detrás del corte: el brazo cuelga solo de la espalda


@dataclass
class MunecaChica:
    frente: trimesh.Trimesh
    espalda: trimesh.Trimesh
    brazos: list
    pasadores: list                   # 4 de unión + 2 de brazo
    centros_de_union: list            # centro de cada agujero entre mitades, sobre el plano de corte
    centros_de_brazo: list            # centro de cada agujero de brazo, sobre la cara donde apoya
    pendrive: matrioshka.Bolsillo


def caja_del_pendrive(muneca: MunecaChica) -> trimesh.Trimesh:
    return matrioshka._caja_del_pendrive(muneca.pendrive)


def _sin_trocitos_sueltos(mitad: trimesh.Trimesh) -> trimesh.Trimesh:
    """Se queda con la pieza principal: el vaciado deja migas flotando en la cabeza que arruinan la impresión."""
    return max(mitad.split(only_watertight=False), key=lambda parte: parte.volume)


def pasador(lado: float, largo: float) -> trimesh.Trimesh:
    """Pasador cuadrado acostado a lo largo de x, apoyado en z = 0 y con las puntas biseladas."""
    medio, punta = lado / 2, lado / 2 - CHAFLAN_MM
    puntos = [(x, y * m, medio + z * m)
              for x, m in ((-largo / 2, punta), (-largo / 2 + CHAFLAN_MM, medio),
                           (largo / 2 - CHAFLAN_MM, medio), (largo / 2, punta))
              for y in (-1, 1) for z in (-1, 1)]
    return trimesh.convex.convex_hull(np.array(puntos))


def _brazo_grueso(brazo_real: trimesh.Trimesh, escala: float, x_apoyo: float) -> trimesh.Trimesh:
    """Brazo escalado, más grueso y con toda la espalda plana en |x| = x_apoyo (esa cara va contra la cama)."""
    lado = 1.0 if brazo_real.bounds[1][0] > 0 else -1.0
    vertices = brazo_real.vertices.copy()
    radio = omnibot.TORSO_RADIO
    adelante = vertices[:, 1] > matrioshka.BRAZO_Y_PIVOTE
    vertices[adelante, 1] = (matrioshka.BRAZO_Y_PIVOTE
                             + (vertices[adelante, 1] - matrioshka.BRAZO_Y_PIVOTE) * matrioshka.BRAZO_FACTOR_Y)
    afuera = lado * vertices[:, 0] > radio
    vertices[afuera, 0] = lado * (radio + (lado * vertices[afuera, 0] - radio) * BRAZO_FACTOR_ESPESOR)
    brazo = trimesh.Trimesh(vertices * escala, brazo_real.faces.copy(), process=False)
    brazo.apply_translation((0, 0, -omnibot.ELEVACION * escala))

    # Respaldo: la silueta del brazo vista de costado, extruida desde la cara de apoyo
    origen, normal = np.array([0.0, 0.0, 0.0]), np.array([1.0, 0.0, 0.0])
    silueta = trimesh.path.polygons.projected(brazo, normal=normal, origin=origen)
    a_3d = np.linalg.inv(trimesh.geometry.plane_transform(origen, normal))
    respaldos = []
    for poligono in getattr(silueta, "geoms", [silueta]):
        placa = trimesh.creation.extrude_polygon(poligono, RESPALDO_MM)
        placa.apply_transform(a_3d)
        placa.apply_translation((lado * x_apoyo - placa.bounds[0 if lado > 0 else 1][0], 0, 0))
        respaldos.append(placa)
    semiespacio = omnibot.caja(*sorted((lado * x_apoyo, lado * 200.0)), -200, 200, -10, 300)
    unido = omnibot.unir([omnibot.interseccion(brazo, semiespacio), *respaldos])
    return max(unido.split(only_watertight=False), key=lambda parte: parte.volume)


def _x_de_la_pared_interior(cascara: trimesh.Trimesh, z: float, lado: float) -> float:
    """|x| de la cara de adentro de la pared, a la altura z, mirando desde el eje hacia el costado."""
    toques, _, _ = cascara.ray.intersects_location([[0.0, 0.0, z]], [[lado, 0.0, 0.0]])
    return float(np.abs(toques[:, 0]).min())


def _agujero(centro, largo_x: float = 0.0, largo_y: float = 0.0) -> trimesh.Trimesh:
    """Hueco de sección AGUJERO_LADO_MM, a lo largo de x o de y, centrado en `centro` (mide el doble del largo dado)."""
    x, y, z = centro
    medio = AGUJERO_LADO_MM / 2
    mx, my = (largo_x, medio) if largo_x else (medio, largo_y)
    return omnibot.caja(x - mx, x + mx, y - my, y + my, z - medio, z + medio)


def construir_muneca_chica(paso: float = 0.4) -> MunecaChica:
    completo_real, cuerpo_real, _ = matrioshka.construir_modelo_compacto()
    escala = ALTURA_MM / completo_real.extents[2]
    cuerpo = matrioshka.escalar(cuerpo_real, escala)

    # 1. Vaciado, igual que en el set: pared constante
    grilla = matrioshka.Grilla.alrededor_de(cuerpo, paso)
    profundidad = matrioshka.profundidad_bajo_la_superficie(grilla.voxelizar(cuerpo), paso)
    hueco = matrioshka.mascara_del_hueco(profundidad)
    cascara = omnibot.restar(cuerpo, matrioshka.malla_del_hueco(profundidad, hueco, grilla))
    pendrive = matrioshka.buscar_bolsillo_del_pendrive(hueco, grilla)

    # 2. Tacos para los pasadores de unión (recortados con la silueta: nunca asoman por fuera)
    tacos, agujeros, centros_de_union = [], [], []
    medio = TACO_LADO_MM / 2
    for z in ALTURAS_DE_UNION_MM:
        for lado in (-1.0, 1.0):
            pared = _x_de_la_pared_interior(cascara, z, lado)
            bloque = omnibot.caja(*sorted((lado * (pared - TACO_SALIENTE_MM), lado * (pared + 3.0))),
                                  -TACO_FONDO_MM, TACO_FONDO_MM, z - medio, z + medio)
            tacos.append(omnibot.interseccion(bloque, cuerpo))
            centro = (lado * (pared - TACO_SALIENTE_MM / 2), 0.0, z)
            centros_de_union.append(centro)
            agujeros.append(_agujero(centro, largo_y=PROFUNDIDAD_DE_UNION_MM))

    # 3. Asiento plano para cada brazo, con su agujero (solo en la espalda)
    x_apoyo = omnibot.TORSO_RADIO * escala
    z_brazo = ((omnibot.PLACA_Z0 + omnibot.PLACA_Z1) / 2 - omnibot.ELEVACION) * escala
    y_brazo = BRAZO_Y_DEL_PASADOR_MM
    brazos, centros_de_brazo = [], []
    for brazo_real in brazos_reales_sin_comprimir():
        lado = 1.0 if brazo_real.bounds[1][0] > 0 else -1.0
        pared = _x_de_la_pared_interior(cascara, z_brazo, lado)
        tacos.append(omnibot.caja(*sorted((lado * (pared - 2.8), lado * x_apoyo)),
                                  y_brazo - 3.3, y_brazo + 3.3, z_brazo - 3.5, z_brazo + 3.5))
        centro = (lado * x_apoyo, y_brazo, z_brazo)
        centros_de_brazo.append(centro)
        agujeros.append(_agujero(centro, largo_x=PROFUNDIDAD_EN_CUERPO_MM))
        brazo = _brazo_grueso(brazo_real, escala, x_apoyo)
        brazos.append(omnibot.restar(brazo, _agujero(centro, largo_x=PROFUNDIDAD_EN_BRAZO_MM)))

    # 4. Corte plano frente / espalda
    cascara = omnibot.restar(omnibot.unir([cascara, *tacos]), *agujeros)
    frente = _sin_trocitos_sueltos(omnibot.interseccion(cascara, omnibot.caja(-500, 500, 0, 500, -1, 500)))
    espalda = _sin_trocitos_sueltos(omnibot.interseccion(cascara, omnibot.caja(-500, 500, -500, 0, -1, 500)))
    pasadores = ([pasador(PASADOR_LADO_MM, LARGO_DE_UNION_MM) for _ in range(4)]
                 + [pasador(PASADOR_LADO_MM, LARGO_DE_BRAZO_MM) for _ in range(2)])
    return MunecaChica(frente, espalda, brazos, pasadores, centros_de_union, centros_de_brazo, pendrive)


def brazos_reales_sin_comprimir() -> list[trimesh.Trimesh]:
    """Los brazos del Omnibot a escala real, sin aplastar (acá se engrosan de otra manera)."""
    partes = omnibot.construir_partes()
    return [partes["brazoIzquierdo"], partes["brazoDerecho"]]


def _tira_de_pasadores(lado: float) -> trimesh.Trimesh:
    """Todos los pasadores (más 2 de repuesto) separados sobre la cama, listos para imprimir juntos."""
    largos = [LARGO_DE_UNION_MM] * 5 + [LARGO_DE_BRAZO_MM] * 3
    piezas = []
    for i, largo in enumerate(largos):
        pieza = pasador(lado, largo)
        pieza.apply_translation((0, i * (lado + 3.0), 0))
        piezas.append(pieza)
    return trimesh.util.concatenate(piezas)


def _prueba_de_encastre() -> trimesh.Trimesh:
    """Taquito con un agujero igual a los de la muñeca, para probar el ajuste gastando casi nada."""
    bloque = omnibot.caja(-4, 4, -4, 4, 0, 5)
    medio = AGUJERO_LADO_MM / 2
    return omnibot.restar(bloque, omnibot.caja(-medio, medio, -medio, medio, 0.8, 6))


def exportar(carpeta: Path = SALIDA, paso: float = 0.4) -> None:
    carpeta.mkdir(parents=True, exist_ok=True)
    muneca = construir_muneca_chica(paso)
    piezas = {"muneca_frente": muneca.frente, "muneca_espalda": muneca.espalda,
              "brazo1": muneca.brazos[0], "brazo2": muneca.brazos[1],
              "pasadores": _tira_de_pasadores(PASADOR_LADO_MM),
              "pasadores_apretados": _tira_de_pasadores(PASADOR_APRETADO_MM),
              "prueba_de_encastre": _prueba_de_encastre()}
    for nombre, malla in piezas.items():
        omnibot.guardar_stl(malla, carpeta / f"{nombre}.stl")
    colores = matrioshka.COLOR_CASCARA, matrioshka.COLOR_INTERIOR
    abiertas = [matrioshka._vista({"a": (muneca.espalda, colores[0])}, 20, 20, 520),
                matrioshka._vista({"a": (muneca.frente, colores[0])}, 180, 14, 520),
                matrioshka._vista({"a": (muneca.espalda, colores[0]), "b": (muneca.frente, colores[0]),
                                   "c": (muneca.brazos[0], colores[1]), "d": (muneca.brazos[1], colores[1])}, 35, 14, 520)]
    matrioshka._unir_imagenes(abiertas, ["espalda abierta", "frente abierto", "armada"]).save(carpeta / "vista.png")
    print("escrito en", carpeta)


if __name__ == "__main__":
    exportar()
