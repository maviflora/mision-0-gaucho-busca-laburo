"""Matrioshka del Omnibot 5402: muñecas huecas que se abren en dos mitades (frente / espalda) y se anidan.

Ver specs/matrioshkaOmnibot.md. Uso (desde la raíz del repo):  python tools/generarMatrioshkaOmnibot.py
Necesita trimesh, manifold3d, numpy, scipy, scikit-image, shapely y mapbox-earcut.

Convenciones (las mismas que tools/generarOmnibot5402.py): z arriba, frente del robot hacia +y, unidades en mm.
Cada muñeca se construye con el piso en z = 0 y el eje del torso en x = y = 0.
"""
from __future__ import annotations

import sys
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import trimesh
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import measure

RAIZ = Path(__file__).resolve().parent.parent
if str(RAIZ) not in sys.path:               # permite correrlo como script y también importarlo desde los tests
    sys.path.insert(0, str(RAIZ))

from tools import generarOmnibot5402 as omnibot  # noqa: E402

SALIDA = RAIZ / "exports" / "matrioshkaOmnibot"

# --- Medidas de impresión (mm) -----------------------------------------------------------------
PARED_MM = 1.6                      # espesor de la cáscara (4 perímetros de 0,4)
HOLGURA_MM = 0.6                    # aire entre una muñeca y el hueco de la de afuera
PENDRIVE_MM = (60.0, 15.0, 10.0)    # largo, ancho, grueso
HOLGURA_PENDRIVE_MM = 0.3           # aire por lado alrededor del pendrive
LENGUETA_ALTO_MM = 1.2              # cuánto entra la lengüeta en la ranura
LENGUETA_ANCHO_MM = 0.4
RANURA_ANCHO_MM = 0.7               # la ranura es más ancha que la lengüeta para que encastre sin forzar
CORTES_A_PROBAR_MM = sorted(np.arange(-8.0, 8.1, 1.0), key=abs)   # planos de corte candidatos, del centro hacia afuera
FACTOR_MINIMO, FACTOR_MAXIMO = 0.5, 0.98                         # rango donde se busca el factor de anidado

# --- Brazos pegaditos: quedan como relieve sobre el cuerpo (ver "Cómo se resuelve" del spec) -------
BRAZO_X_PIVOTE = 100.0              # a partir de este |x| (el radio del torso) el brazo se aplasta hacia el cuerpo
BRAZO_FACTOR_X = 0.18               # el espesor del brazo que sobresale se reduce a esta fracción
BRAZO_Y_PIVOTE = 50.0               # a partir de esta y (donde empieza el codo) el brazo se acorta hacia adelante
BRAZO_FACTOR_Y = 0.45
MANO_X_APOYO = 77.0                 # la mano se apoya contra la cara lateral del bloque frontal (|x| = 79)
CODO_Y_INICIO, CODO_Y_FIN = 46.0, 54.0   # tramo donde el brazo pasa de la placa (|x| = 100) a la mano apoyada en el bloque


def comprimir_brazo(brazo: trimesh.Trimesh) -> trimesh.Trimesh:
    """Pega el brazo al cuerpo moviendo los vértices con una deformación continua (la malla sigue cerrada)."""
    vertices = brazo.vertices.copy()
    adelante = vertices[:, 1] > BRAZO_Y_PIVOTE
    vertices[adelante, 1] = BRAZO_Y_PIVOTE + (vertices[adelante, 1] - BRAZO_Y_PIVOTE) * BRAZO_FACTOR_Y
    fraccion_de_codo = np.clip((vertices[:, 1] - CODO_Y_INICIO) / (CODO_Y_FIN - CODO_Y_INICIO), 0.0, 1.0)
    pivote = BRAZO_X_PIVOTE + (MANO_X_APOYO - BRAZO_X_PIVOTE) * fraccion_de_codo
    afuera = np.abs(vertices[:, 0]) > BRAZO_X_PIVOTE
    vertices[afuera, 0] = np.sign(vertices[afuera, 0]) * (
        pivote[afuera] + (np.abs(vertices[afuera, 0]) - BRAZO_X_PIVOTE) * BRAZO_FACTOR_X)
    return trimesh.Trimesh(vertices, brazo.faces.copy(), process=False)


def _sin_ruedas_y_en_el_piso(malla: trimesh.Trimesh) -> trimesh.Trimesh:
    """Corta lo que sobresale bajo la base (las ruedas) para que la muñeca apoye plana, y la baja al piso."""
    recorte = omnibot.caja(-500, 500, -500, 500, omnibot.ELEVACION, 1000)
    plano = omnibot.interseccion(malla, recorte)
    plano.apply_translation((0, 0, -omnibot.ELEVACION))
    return plano


def construir_modelo_compacto() -> tuple[trimesh.Trimesh, trimesh.Trimesh, list[trimesh.Trimesh]]:
    """(completo, cuerpo, brazos) del Omnibot compacto a escala real. El cuerpo es base + torso + cabeza, sin brazos."""
    partes = omnibot.construir_partes()
    brazos = [comprimir_brazo(partes[nombre]) for nombre in ("brazoIzquierdo", "brazoDerecho")]
    cuerpo = omnibot.unir([partes[nombre] for nombre in ("base", "torso", "cabeza")])
    completo = omnibot.unir([cuerpo, *brazos])
    brazos_en_el_piso = [_sin_ruedas_y_en_el_piso(brazo) for brazo in brazos]
    return _sin_ruedas_y_en_el_piso(completo), _sin_ruedas_y_en_el_piso(cuerpo), brazos_en_el_piso


def escalar(malla: trimesh.Trimesh, factor: float) -> trimesh.Trimesh:
    copia = malla.copy()
    copia.apply_scale(factor)
    return copia


# =============================================================================================
# Grilla de vóxeles: sirve para vaciar, buscar el tamaño de la muñeca de adentro y revisar que se abre
# =============================================================================================
@dataclass
class Grilla:
    origen: np.ndarray      # centro del vóxel (0, 0, 0), en mm
    forma: tuple
    paso: float

    @staticmethod
    def alrededor_de(malla: trimesh.Trimesh, paso: float, margen: float = 3.0) -> "Grilla":
        origen = malla.bounds[0] - margen
        forma = tuple(int(n) + 1 for n in np.ceil((malla.extents + 2 * margen) / paso))
        return Grilla(origen, forma, paso)

    def voxelizar(self, malla: trimesh.Trimesh) -> np.ndarray:
        """Máscara booleana de lo que ocupa la malla (macizo), re-muestreada sobre esta grilla."""
        voxeles = trimesh.voxel.creation.voxelize(malla, self.paso).fill()
        desfase = (self.origen - voxeles.translation) / self.paso
        remuestreo = ndimage.affine_transform(voxeles.matrix.astype(np.float32), np.eye(3), offset=desfase,
                                              output_shape=self.forma, order=1, mode="constant", cval=0.0)
        return remuestreo > 0.5

    def indice_de_y(self, y_mm: float) -> int:
        return int(round((y_mm - self.origen[1]) / self.paso))


def profundidad_bajo_la_superficie(ocupado: np.ndarray, paso: float) -> np.ndarray:
    """Distancia (mm) de cada vóxel ocupado a la superficie; negativa (-medio vóxel) afuera."""
    return ndimage.distance_transform_edt(ocupado) * paso - 0.5 * paso


def mascara_del_hueco(profundidad: np.ndarray) -> np.ndarray:
    """Vóxeles a más de PARED_MM de la superficie, quedándose con el hueco principal (sin bolsillos cerrados)."""
    candidatos = profundidad >= PARED_MM
    etiquetas, cantidad = ndimage.label(candidatos)
    if cantidad == 0:
        raise RuntimeError("La muñeca es demasiado chica para tener hueco con esta pared")
    tamanios = ndimage.sum(candidatos, etiquetas, range(1, cantidad + 1))
    return etiquetas == (1 + int(np.argmax(tamanios)))


def malla_del_hueco(profundidad: np.ndarray, hueco: np.ndarray, grilla: Grilla) -> trimesh.Trimesh:
    """Superficie suave del hueco (marching cubes sobre la distancia a la pared)."""
    campo = np.pad(np.where(hueco, profundidad, 0.0), 1, constant_values=0.0)
    vertices, caras, _, _ = measure.marching_cubes(campo, level=PARED_MM, spacing=(grilla.paso,) * 3)
    malla = trimesh.Trimesh(vertices + grilla.origen - grilla.paso, caras)
    if malla.volume < 0:
        malla.invert()
    return malla


# --- Anidado ---------------------------------------------------------------------------------
def apoyo_de_la_muneca_de_adentro(paso: float) -> float:
    """Altura a la que apoya la muñeca de adentro sobre el piso del hueco."""
    return PARED_MM + HOLGURA_MM + paso


def _achicada_y_apoyada(figura: np.ndarray, grilla: Grilla, factor: float) -> np.ndarray:
    """La figura `figura` achicada `factor` respecto del eje del robot y apoyada en el piso del hueco."""
    apoyo = np.array([0.0, 0.0, apoyo_de_la_muneca_de_adentro(grilla.paso)])
    desfase = (grilla.origen - apoyo) / (factor * grilla.paso) - grilla.origen / grilla.paso
    achicada = ndimage.affine_transform(figura.astype(np.float32), np.eye(3) / factor, offset=desfase,
                                        output_shape=figura.shape, order=0, mode="constant", cval=0.0)
    return achicada > 0.5


def _hay_choque_al_abrir(solido: np.ndarray, interior: np.ndarray, indice_corte: int) -> bool:
    """Cada mitad se saca recta en y: choca si entre el plano de corte y un vóxel del interior hay pared (un socavón)."""
    adelante = np.maximum.accumulate(solido[:, indice_corte:, :], axis=1)
    if (interior[:, indice_corte:, :] & adelante).any():
        return True
    atras = np.maximum.accumulate(solido[:, :indice_corte, :][:, ::-1, :], axis=1)
    return bool((interior[:, :indice_corte, :][:, ::-1, :] & atras).any())


def probar_factor(factor: float, cuerpo: np.ndarray, solido_exterior: np.ndarray, hueco: np.ndarray, grilla: Grilla):
    """(entra, y_corte): ¿la figura achicada `factor` cabe con holgura en el hueco, y hay un plano por el que se abre?"""
    interior = _achicada_y_apoyada(cuerpo, grilla, factor)       # la de adentro no lleva brazos
    distancia = ndimage.distance_transform_edt(~interior) * grilla.paso - 0.5 * grilla.paso
    margen = HOLGURA_MM + 0.5 * grilla.paso                    # se descuenta lo que se pierde al pasar a vóxeles
    if ((distancia < margen) & ~hueco).any():
        return False, None
    solido = solido_exterior & ~hueco
    interior_con_margen = ndimage.binary_dilation(interior)
    for y_corte in CORTES_A_PROBAR_MM:
        if not _hay_choque_al_abrir(solido, interior_con_margen, grilla.indice_de_y(y_corte)):
            return True, float(y_corte)
    return False, None


def buscar_factor_de_anidado(cuerpo: np.ndarray, solido_exterior: np.ndarray, hueco: np.ndarray, grilla: Grilla) -> tuple[float, float]:
    """Mayor factor (bisección) con el que la muñeca de adentro entra y se puede abrir; devuelve (factor, y_corte)."""
    entra, y_corte = probar_factor(FACTOR_MINIMO, cuerpo, solido_exterior, hueco, grilla)
    if not entra:
        raise RuntimeError("Ni la muñeca más chica del rango entra en el hueco: hay que comprimir más los brazos")
    mejor_factor, mejor_corte = FACTOR_MINIMO, y_corte
    bajo, alto = FACTOR_MINIMO, FACTOR_MAXIMO
    for _ in range(9):
        medio = (bajo + alto) / 2
        entra, y_corte = probar_factor(medio, cuerpo, solido_exterior, hueco, grilla)
        if entra:
            bajo, mejor_factor, mejor_corte = medio, medio, y_corte
        else:
            alto = medio
    return mejor_factor, mejor_corte


# --- Pendrive --------------------------------------------------------------------------------
@dataclass
class Bolsillo:
    centro: np.ndarray
    medidas: tuple          # lo que ocupa el pendrive con su holgura, ya orientado: (x, y, z)


def buscar_bolsillo_del_pendrive(hueco: np.ndarray, grilla: Grilla) -> Bolsillo:
    """Lugar más bajo del hueco donde entra el pendrive (probando acostado, de canto y parado)."""
    largo, ancho, grueso = (m + 2 * HOLGURA_PENDRIVE_MM for m in PENDRIVE_MM)
    orientaciones = [(largo, ancho, grueso), (ancho, largo, grueso), (largo, grueso, ancho),
                     (grueso, largo, ancho), (ancho, grueso, largo), (grueso, ancho, largo)]
    for medidas in orientaciones:
        entra = hueco.astype(np.uint8)
        for eje, medida in enumerate(medidas):
            entra = ndimage.minimum_filter1d(entra, size=int(np.ceil(medida / grilla.paso)) + 1, axis=eje)
        posiciones = np.argwhere(entra > 0)
        if len(posiciones):
            centros = grilla.origen + posiciones * grilla.paso
            orden = np.lexsort((np.abs(centros[:, 0]), np.abs(centros[:, 1]), centros[:, 2]))   # el más bajo, luego el más centrado
            return Bolsillo(centros[orden[0]], tuple(float(m) for m in medidas))
    raise RuntimeError("El pendrive no entra en la muñeca más chica: hay que agrandar el set")


# =============================================================================================
# Corte frente / espalda con lengüeta y ranura
# =============================================================================================
def _anillo_de_la_pared(cascara: trimesh.Trimesh, y_corte: float, achique_exterior: float, achique_interior: float,
                        z0: float, z1: float) -> trimesh.Trimesh:
    """Anillo que sigue la pared en el plano de corte, extruido entre z0 y z1 medidos desde el plano (hacia atrás < 0)."""
    origen, normal = np.array([0.0, y_corte, 0.0]), np.array([0.0, 1.0, 0.0])
    a_plano = trimesh.geometry.plane_transform(origen, normal)
    seccion = cascara.section(plane_origin=origen, plane_normal=normal)
    plano, a_3d = seccion.to_planar(to_2D=a_plano)
    piezas = []
    for poligono in plano.polygons_full:
        anillo = poligono.buffer(-achique_exterior).difference(poligono.buffer(-achique_interior))
        for parte in (getattr(anillo, "geoms", [anillo])):
            if not parte.is_empty and parte.area > 1e-6:
                pieza = trimesh.creation.extrude_polygon(parte, z1 - z0)
                pieza.apply_translation((0, 0, z0))
                pieza.apply_transform(a_3d)
                piezas.append(pieza)
    return omnibot.unir(piezas)


def partir_en_mitades(cascara: trimesh.Trimesh, y_corte: float) -> tuple[trimesh.Trimesh, trimesh.Trimesh]:
    """(frente, espalda): la de adelante lleva la lengüeta y la de atrás la ranura donde encastra."""
    adelante = omnibot.interseccion(cascara, omnibot.caja(-500, 500, y_corte, 500, -1, 500))
    atras = omnibot.interseccion(cascara, omnibot.caja(-500, 500, -500, y_corte, -1, 500))
    margen_de_pared = (PARED_MM - LENGUETA_ANCHO_MM) / 2             # la lengüeta queda centrada en la pared
    margen_de_ranura = (PARED_MM - RANURA_ANCHO_MM) / 2
    lengueta = _anillo_de_la_pared(cascara, y_corte, margen_de_pared, margen_de_pared + LENGUETA_ANCHO_MM,
                                   -LENGUETA_ALTO_MM, 0.2)
    ranura = _anillo_de_la_pared(cascara, y_corte, margen_de_ranura, margen_de_ranura + RANURA_ANCHO_MM,
                                 -LENGUETA_ALTO_MM - 0.3, 0.05)
    return omnibot.unir([adelante, lengueta]), omnibot.restar(atras, ranura)


# =============================================================================================
# Brazos sueltos que encastran en las muñecas interiores
# =============================================================================================
ESPIGA_RADIO_MM, AGUJERO_RADIO_MM, ESPIGA_LARGO_MM = 1.0, 1.15, 1.2


def brazos_con_espiga(brazos_reales: list[trimesh.Trimesh], cuerpo: trimesh.Trimesh, escala: float):
    """(brazos, centros): cada brazo escalado, sin la parte que se metía en el cuerpo, con una espiga hacia adentro."""
    z_centro = ((omnibot.PLACA_Z0 + omnibot.PLACA_Z1) / 2 - omnibot.ELEVACION) * escala
    x_costado = omnibot.TORSO_RADIO * escala
    sueltos, centros = [], []
    for brazo in brazos_reales:
        lado = 1.0 if brazo.bounds[1][0] > 0 else -1.0
        pieza = omnibot.restar(escalar(brazo, escala), cuerpo)
        espiga = omnibot.cilindro((lado * (x_costado - 0.15), 0.0, z_centro), ESPIGA_RADIO_MM, ESPIGA_LARGO_MM + 0.9, "x")
        unido = omnibot.unir([pieza, espiga])
        sueltos.append(max(unido.split(only_watertight=False), key=lambda parte: parte.volume))   # sin migas sueltas
        centros.append(np.array([lado * (x_costado - 0.6), 0.0, z_centro]))
    return sueltos, centros


def agujeros_para_las_espigas(centros: list[np.ndarray]) -> list[trimesh.Trimesh]:
    return [omnibot.cilindro(tuple(c), AGUJERO_RADIO_MM, ESPIGA_LARGO_MM + 0.2, "x") for c in centros]


# =============================================================================================
# El set completo
# =============================================================================================
@dataclass
class Muneca:
    indice: int
    escala: float                    # respecto del Omnibot real
    exterior: trimesh.Trimesh        # silueta sin vaciar
    cascara: trimesh.Trimesh         # las dos mitades unidas, con el hueco adentro
    frente: trimesh.Trimesh
    espalda: trimesh.Trimesh
    y_corte: float
    apoyo_de_la_siguiente: float     # altura a la que apoya la muñeca de adentro
    se_puede_abrir: bool = True      # verificado con la barrida en vóxeles
    factor_hacia_la_siguiente: float | None = None
    brazos_sueltos: list = field(default_factory=list)       # brazos aparte (solo las interiores); espiga hacia adentro
    agujeros_de_brazo: list = field(default_factory=list)    # centro de cada agujero donde encastra la espiga


@dataclass
class Matrioshka:
    munecas: list[Muneca] = field(default_factory=list)
    pendrive: Bolsillo | None = None

    def posicion_dentro_de_la_anterior(self, exterior_de_adentro: trimesh.Trimesh) -> trimesh.Trimesh:
        """La silueta de una muñeca puesta en su lugar dentro de la anterior (apoyada en el piso de su hueco)."""
        posicion = next(i for i, muneca in enumerate(self.munecas) if muneca.exterior is exterior_de_adentro)
        colocada = exterior_de_adentro.copy()
        colocada.apply_translation((0, 0, self.munecas[posicion - 1].apoyo_de_la_siguiente))
        return colocada


def construir_matrioshka(altura_mayor: float = 100.0, cantidad: int = 2, paso: float = 0.5) -> Matrioshka:
    """Arma `cantidad` muñecas, la mayor de `altura_mayor` mm. Solo la primera (exterior) lleva brazos pegados."""
    completo_real, cuerpo_real, brazos_reales = construir_modelo_compacto()
    escala = altura_mayor / completo_real.extents[2]
    conjunto = Matrioshka()
    for indice in range(cantidad):
        lleva_brazos = indice == 0
        figura = escalar(completo_real if lleva_brazos else cuerpo_real, escala)
        cuerpo = escalar(cuerpo_real, escala)
        grilla = Grilla.alrededor_de(figura, paso)
        ocupado_figura, ocupado_cuerpo = grilla.voxelizar(figura), grilla.voxelizar(cuerpo)
        profundidad = profundidad_bajo_la_superficie(ocupado_cuerpo, paso)     # los brazos pegados quedan macizos
        hueco = mascara_del_hueco(profundidad)
        cascara = omnibot.restar(figura, malla_del_hueco(profundidad, hueco, grilla))
        brazos, agujeros = [], []
        if not lleva_brazos:
            brazos, agujeros = brazos_con_espiga(brazos_reales, cuerpo, escala)
            cascara = omnibot.restar(cascara, *agujeros_para_las_espigas(agujeros))
        es_la_ultima = indice == cantidad - 1
        if es_la_ultima:
            y_corte, factor = 0.0, None
            conjunto.pendrive = buscar_bolsillo_del_pendrive(hueco, grilla)
        else:
            factor, y_corte = buscar_factor_de_anidado(ocupado_cuerpo, ocupado_figura, hueco, grilla)
        frente, espalda = partir_en_mitades(cascara, y_corte)
        conjunto.munecas.append(Muneca(indice + 1, escala, figura, cascara, frente, espalda, y_corte,
                                       apoyo_de_la_muneca_de_adentro(paso), True, factor, brazos, agujeros))
        if factor is not None:
            escala *= factor
    return conjunto


# =============================================================================================
# Salidas: STL, vistas previas y resumen
# =============================================================================================
AUMENTO_DE_VISTA = 3.6              # el renderizador del Omnibot espera ~360 mm de alto
COLOR_CASCARA, COLOR_INTERIOR, COLOR_PENDRIVE = (226, 221, 205), (200, 160, 110), (60, 90, 170)


def _vista(piezas: dict[str, tuple[trimesh.Trimesh, tuple]], guino: float, cabeceo: float, alto_px: int) -> Image.Image:
    """Dibuja piezas {nombre: (malla, color)} con el rasterizador del Omnibot (cada color es uniforme)."""
    original = omnibot._color_por_triangulo
    colores = {nombre: color for nombre, (_, color) in piezas.items()}
    omnibot._color_por_triangulo = lambda nombre, malla: np.tile(np.array(colores[nombre], float), (len(malla.faces), 1))
    try:
        agrandadas = {nombre: escalar(malla, AUMENTO_DE_VISTA) for nombre, (malla, _) in piezas.items()}
        return omnibot.renderizar(agrandadas, guino, cabeceo, alto_px)
    finally:
        omnibot._color_por_triangulo = original


def _caja_del_pendrive(bolsillo: Bolsillo) -> trimesh.Trimesh:
    mitad = np.array(bolsillo.medidas) / 2
    return omnibot.caja(*(v for c, m in zip(bolsillo.centro, mitad) for v in (c - m, c + m)))


def _unir_imagenes(imagenes: list[Image.Image], titulos: list[str]) -> Image.Image:
    hoja = Image.new("RGB", (sum(i.width for i in imagenes), imagenes[0].height + 20), "white")
    x = 0
    for imagen, titulo in zip(imagenes, titulos):
        hoja.paste(imagen, (x, 20))
        ImageDraw.Draw(hoja).text((x + 6, 4), titulo, fill=(0, 0, 0))
        x += imagen.width
    return hoja


def exportar(altura_mayor: float = 100.0, cantidad: int = 2, paso: float = 0.5, carpeta: Path = SALIDA) -> None:
    SALIDA = carpeta
    SALIDA.mkdir(parents=True, exist_ok=True)
    conjunto = construir_matrioshka(altura_mayor, cantidad, paso)
    lineas = []
    for muneca in conjunto.munecas:
        omnibot.guardar_stl(muneca.frente, SALIDA / f"muneca{muneca.indice}_frente.stl")
        omnibot.guardar_stl(muneca.espalda, SALIDA / f"muneca{muneca.indice}_espalda.stl")
        omnibot.guardar_stl(omnibot.unir([muneca.frente, muneca.espalda]), SALIDA / f"muneca{muneca.indice}_cerrada.stl")
        for numero, brazo in enumerate(muneca.brazos_sueltos, 1):
            omnibot.guardar_stl(brazo, SALIDA / f"muneca{muneca.indice}_brazo{numero}.stl")
        ancho, fondo, alto = muneca.exterior.extents
        lineas.append(f"muneca {muneca.indice}: {ancho:.1f} x {fondo:.1f} x {alto:.1f} mm (ancho x fondo x alto), "
                      f"escala {muneca.escala:.4f}, corte en y={muneca.y_corte:+.1f} mm, pared {PARED_MM} mm, "
                      f"cascara {muneca.cascara.volume / 1000:.1f} cm3")
        if muneca.factor_hacia_la_siguiente:
            lineas.append(f"   la siguiente es {muneca.factor_hacia_la_siguiente:.3f} de esta y apoya a {muneca.apoyo_de_la_siguiente:.1f} mm del piso")
    centro, medidas = conjunto.pendrive.centro, conjunto.pendrive.medidas
    lineas.append("pendrive en la ultima muneca: centro (%.1f, %.1f, %.1f) mm, ocupa %.1f x %.1f x %.1f mm" % (*centro, *medidas))
    (SALIDA / "resumen.txt").write_text("\n".join(lineas) + "\n", encoding="utf-8")

    mayor, menor = conjunto.munecas[0], conjunto.munecas[-1]
    cerradas = [_vista({"a": (m.cascara, COLOR_CASCARA)}, 30, 14, 520) for m in conjunto.munecas]
    _unir_imagenes(cerradas, [f"muneca {m.indice} cerrada" for m in conjunto.munecas]).save(SALIDA / "vistaCerrada.png")
    adentro = conjunto.posicion_dentro_de_la_anterior(conjunto.munecas[1].exterior) if len(conjunto.munecas) > 1 else None
    interior_de_la_mayor = {"a": (mayor.espalda, COLOR_CASCARA)}
    if adentro is not None:
        interior_de_la_mayor["b"] = (adentro, COLOR_INTERIOR)
    pendrive = {"a": (menor.espalda, COLOR_CASCARA), "b": (_caja_del_pendrive(conjunto.pendrive), COLOR_PENDRIVE)}
    abiertas = [_vista(interior_de_la_mayor, 20, 18, 520), _vista({"a": (mayor.frente, COLOR_CASCARA)}, 180, 14, 520),
                _vista(pendrive, 20, 30, 520)]
    _unir_imagenes(abiertas, ["mitad de atras de la 1 con la 2 adentro", "mitad de adelante de la 1 (vista desde atras)",
                              "mitad de atras de la mas chica con el pendrive"]).save(SALIDA / "vistaAbierta.png")
    print("\n".join(lineas))
    print("escrito en", SALIDA)


if __name__ == "__main__":
    # Uso: python tools/generarMatrioshkaOmnibot.py [altura_mayor_mm] [cantidad] [paso_mm]
    argumentos = sys.argv[1:]
    altura, cuantas, grilla_mm = (float(argumentos[0]) if argumentos else 100.0,
                                  int(argumentos[1]) if len(argumentos) > 1 else 2,
                                  float(argumentos[2]) if len(argumentos) > 2 else 0.5)
    destino = SALIDA if (altura, cuantas) == (100.0, 2) else SALIDA.parent / f"matrioshkaOmnibot_{cuantas}munecas"
    exportar(altura, cuantas, grilla_mm, destino)
