"""Genera la copia WebP liviana del cartel de neón de Paisanos, que es la foto del hero.

El master (PNG de 7424x6552, ~62 MB) queda en assets/ sin tocar. La web sirve la copia WebP
de 3712 px de ancho (2x del hero a pantalla completa) que se guarda al lado del master.

Uso, desde la raíz del repo:  python tools/optimizarFotoDelHero.py
"""
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None  # el master tiene ~48 millones de píxeles

CARPETA_DE_LA_FOTO = Path(__file__).resolve().parent.parent / "assets" / "Gaucho" / "fotitos" / "fotos"
FOTO_MASTER = CARPETA_DE_LA_FOTO / "gaucho_robot_cartel_neon_paisanos_bandera.png"
FOTO_PARA_LA_WEB = CARPETA_DE_LA_FOTO / "gaucho_robot_cartel_neon_paisanos_bandera_web.webp"
ANCHO_PARA_LA_WEB_EN_PX = 3712
CALIDAD_WEBP = 90


def optimizar_foto_del_hero() -> None:
    """Reduce el master al ancho de la web (Lanczos) y lo guarda como WebP."""
    with Image.open(FOTO_MASTER) as foto:
        alto_proporcional = round(foto.height * ANCHO_PARA_LA_WEB_EN_PX / foto.width)
        foto_reducida = foto.convert("RGB").resize((ANCHO_PARA_LA_WEB_EN_PX, alto_proporcional), Image.LANCZOS)
    foto_reducida.save(FOTO_PARA_LA_WEB, "WEBP", quality=CALIDAD_WEBP, method=6)
    peso_en_mb = FOTO_PARA_LA_WEB.stat().st_size / 1024 / 1024
    print(f"{FOTO_PARA_LA_WEB.name}: {foto_reducida.size[0]}x{foto_reducida.size[1]}, {peso_en_mb:.2f} MB")


if __name__ == "__main__":
    optimizar_foto_del_hero()
