"""Muñeca 3 de la matrioshka (100 mm) con el mismo encastre rústico que la 4, que entra adentro.

Ver specs/matrioshkaOmnibot.md. Uso (desde la raíz del repo):  python tools/generarMunecaTresRustica.py
Usa los mismos pasadores que la 4. Los tacos se meten menos hacia adentro para no chocar con ella.
"""
from __future__ import annotations

import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

from tools import generarMunecaChicaRustica as rustica  # noqa: E402

SALIDA = RAIZ / "exports" / "matrioshkaOmnibot_tres_rustica"

MEDIDAS = rustica.Medidas(
    altura_mm=100.0,                      # la tercera muñeca del set de 4
    taco_saliente_mm=3.6,                 # entre la pared y la 4 hay 4,3 mm: quedan 0,7 de aire
    alturas_de_union_mm=(11.0, 45.0),     # base y torso, por debajo del pasador del brazo
    brazo_y_del_pasador_mm=-5.8,          # mismo lugar relativo que en la 4
)


def construir_muneca_tres(paso: float = 0.4) -> rustica.MunecaRustica:
    return rustica.construir_muneca_rustica(MEDIDAS, paso)


def exportar(carpeta: Path = SALIDA, paso: float = 0.4) -> None:
    rustica.exportar_muneca(construir_muneca_tres(paso), carpeta)


if __name__ == "__main__":
    exportar()
