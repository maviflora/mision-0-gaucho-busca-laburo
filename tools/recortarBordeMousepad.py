"""Quita el borde de papel gastado del arte del mousepad para que llene todo el pad.

El editor de notmid.ar (https://notmid.ar/paginas/crea-tu-mousepad) corta el pad con esquinas
redondeadas; si la imagen trae un borde claro, ese borde queda a la vista. Este script recorta
ese borde y deja la imagen en proporción exacta 2:1 (el pad es de 120 x 60 cm).

Uso, desde la raíz del repo:  python tools/recortarBordeMousepad.py
"""
from pathlib import Path

from PIL import Image

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent
CARPETA_DE_RESULTADOS = RAIZ_DEL_REPO / "docs" / "mousepad" / "resultados"
RUTA_DE_ORIGEN = CARPETA_DE_RESULTADOS / "disenio3_realista_oficial.png"
RUTA_DE_DESTINO = CARPETA_DE_RESULTADOS / "disenio3_realista_oficial_notmid.png"
BORDE_A_QUITAR_EN_PX = 16  # el papel gastado mide ~10 px; se suma un margen para el antialias
PROPORCION_ANCHO_SOBRE_ALTO = 2


def recortar_borde(ruta_origen: Path, ruta_destino: Path, borde_en_px: int = BORDE_A_QUITAR_EN_PX) -> None:
    """Recorta al menos `borde_en_px` por lado y deja la imagen exactamente 2:1, centrada."""
    with Image.open(ruta_origen) as imagen:
        imagen = imagen.convert("RGB")
        # El alto manda: se saca el borde arriba y abajo, y el ancho se ajusta a 2:1 (siempre <= ancho - 2 * borde).
        alto_recortado = min(imagen.height - 2 * borde_en_px,
                             (imagen.width - 2 * borde_en_px) // PROPORCION_ANCHO_SOBRE_ALTO)
        ancho_recortado = alto_recortado * PROPORCION_ANCHO_SOBRE_ALTO
        izquierda = (imagen.width - ancho_recortado) // 2
        arriba = (imagen.height - alto_recortado) // 2
        imagen.crop((izquierda, arriba, izquierda + ancho_recortado, arriba + alto_recortado)).save(ruta_destino)


if __name__ == "__main__":
    recortar_borde(RUTA_DE_ORIGEN, RUTA_DE_DESTINO)
    print(f"Listo: {RUTA_DE_DESTINO}")
