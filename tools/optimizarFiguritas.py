"""Optimiza las figuritas de la colección "edición limitada" para la web.

Convierte las PNG de docs/designKits/propuestas/comunidad/figuritas/coleccionLimitada/ (1000 x 1400)
a WebP de 700 x 980 en public/figuritas/, que es lo que sirve la web (spec: specs/figuritasComunidad.md).

Uso, desde la raíz del repo:  python tools/optimizarFiguritas.py
"""
from pathlib import Path

from PIL import Image

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent
CARPETA_DE_ORIGEN = RAIZ_DEL_REPO / "docs" / "designKits" / "propuestas" / "comunidad" / "figuritas" / "coleccionLimitada"
CARPETA_DE_DESTINO = RAIZ_DEL_REPO / "public" / "figuritas"
ANCHO_EN_PX = 700
ALTO_EN_PX = 980  # proporción 5:7, la misma de las figuritas originales
CALIDAD_WEBP = 84


def optimizar_figuritas() -> None:
    """Convierte cada figuritaNN_*.png a public/figuritas/figuritaNN.webp."""
    CARPETA_DE_DESTINO.mkdir(parents=True, exist_ok=True)
    for ruta_vieja in CARPETA_DE_DESTINO.glob("figurita*.webp"):  # borra las de una colección anterior
        ruta_vieja.unlink()
    for ruta_original in sorted(CARPETA_DE_ORIGEN.glob("figurita*.png")):
        numero = ruta_original.name[len("figurita"):len("figurita") + 2]
        ruta_destino = CARPETA_DE_DESTINO / f"figurita{numero}.webp"
        with Image.open(ruta_original) as imagen:
            imagen = imagen.convert("RGB").resize((ANCHO_EN_PX, ALTO_EN_PX), Image.LANCZOS)
            imagen.save(ruta_destino, "WEBP", quality=CALIDAD_WEBP, method=6)
        print(f"{ruta_destino.name}: {ruta_destino.stat().st_size // 1024} KB")


if __name__ == "__main__":
    optimizar_figuritas()
