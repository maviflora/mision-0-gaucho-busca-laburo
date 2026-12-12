"""Muñeca 2 de la matrioshka (125 mm) con el mismo encastre rústico que la 3 y la 4; la 3 entra adentro.

Ver specs/matrioshkaOmnibot.md. Uso (desde la raíz del repo):  python tools/generarMunecaDosRustica.py
Usa los mismos pasadores que la 3 y la 4. Los brazos usan los refuerzos del constructor compartido.
"""
from __future__ import annotations

import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

from tools import generarMunecaChicaRustica as rustica  # noqa: E402

SALIDA = RAIZ / "exports" / "matrioshkaOmnibot_dos_rustica"
ALTURA_MAXIMA_DE_VISTA_MM = 90.0
SUBIDA_EN_LA_VISTA_MM = 16.0          # aire abajo: al inclinar la cámara, la base se sale por el borde inferior

MEDIDAS = rustica.Medidas(
    altura_mm=125.0,                      # la segunda muñeca del set de 4
    taco_saliente_mm=4.6,                 # entre la pared y la 3 hay 5,2 mm como mínimo: quedan 0,6 de aire
    alturas_de_union_mm=(14.0, 56.0),     # mismas alturas relativas que en la 3
    brazo_y_del_pasador_mm=-7.25,         # mismo lugar relativo que en la 3 y la 4
    ojos_macizos=True,                    # con paso 0,4 el vaciado soltaba los lentes y salían como agujeros
)


def construir_muneca_dos(paso: float = 0.4) -> rustica.MunecaRustica:
    return rustica.construir_muneca_rustica(MEDIDAS, paso)


def guardar_vista(muneca: rustica.MunecaRustica, carpeta: Path) -> None:
    """vista.png achicada: el dibujante compartido recorta todo lo que pase de ALTURA_MAXIMA_DE_VISTA_MM."""
    matrioshka = rustica.matrioshka
    escala = ALTURA_MAXIMA_DE_VISTA_MM / MEDIDAS.altura_mm
    frente, espalda, brazo1, brazo2 = (matrioshka.escalar(pieza, escala)
                                       for pieza in (muneca.frente, muneca.espalda, *muneca.brazos))
    for pieza in (frente, espalda, brazo1, brazo2):
        pieza.apply_translation((0, 0, SUBIDA_EN_LA_VISTA_MM))
    cascara, interior = matrioshka.COLOR_CASCARA, matrioshka.COLOR_INTERIOR
    armada = {"espalda": (espalda, cascara), "frente": (frente, cascara),
              "brazo1": (brazo1, interior), "brazo2": (brazo2, interior)}
    paneles = [matrioshka._vista({"espalda": (espalda, cascara)}, 20, 20, 520),
               matrioshka._vista({"frente": (frente, cascara)}, 180, 14, 520),
               matrioshka._vista(armada, 35, 14, 520)]
    titulos = ["espalda abierta", "frente abierto", "armada"]
    matrioshka._unir_imagenes(paneles, titulos).save(carpeta / "vista.png")


def exportar(carpeta: Path = SALIDA, paso: float = 0.4) -> None:
    muneca = construir_muneca_dos(paso)
    rustica.exportar_muneca(muneca, carpeta)
    guardar_vista(muneca, carpeta)   # reemplaza la vista compartida, que a este tamaño sale cortada


if __name__ == "__main__":
    exportar()
