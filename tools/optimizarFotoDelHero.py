"""Genera las copias WebP livianas de la foto de la portada (hero) y del cartel de neón de Paisanos.

Portada (desde 10/12/2026): retrato real de Gaucho de assets/Gaucho/archivoDeEventos/, solo recomprimido (sin
agrandar ni retocar). El cartel de neón ya no está en la portada: lo usan la llamada de la entrevista y el CV.

El master mejorado con IA (PNG de 7424x6552, ~62 MB) queda en assets/ sin tocar. Desde 07/12/2026 la web sirve
la ORIGINAL (1856x1638, la de antes del upscale con IA): la copia WebP sale de ella y NO se agranda (no se inventan
píxeles). Para volver a la versión mejorada, cambiar FOTO_DE_ORIGEN por FOTO_MASTER_MEJORADO.

Uso, desde la raíz del repo:  python tools/optimizarFotoDelHero.py
"""
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None  # el master tiene ~48 millones de píxeles

CARPETA_DE_LA_FOTO = Path(__file__).resolve().parent.parent / "assets" / "Gaucho" / "fotitos" / "fotos"
FOTO_MASTER_MEJORADO = CARPETA_DE_LA_FOTO / "gaucho_robot_cartel_neon_paisanos_bandera.png"
FOTO_ORIGINAL = CARPETA_DE_LA_FOTO / "_upscale" / "gaucho_robot_cartel_neon_paisanos_bandera_original_respaldo.png"
FOTO_DE_ORIGEN = FOTO_ORIGINAL  # de cuál foto sale la copia que sirve la web
FOTO_PARA_LA_WEB = CARPETA_DE_LA_FOTO / "gaucho_robot_cartel_neon_paisanos_bandera_web.webp"
ANCHO_PARA_LA_WEB_EN_PX = 3712
CALIDAD_WEBP = 90

# Retrato de la portada: se lee del archivo de eventos (que no se publica) y se deja junto a las demás fotos.
RETRATO_ORIGINAL = CARPETA_DE_LA_FOTO.parents[1] / "archivoDeEventos" / "taller-y-sesiones" / "2026-09-03_taller-y-sesiones_23.jpg"
RETRATO_PARA_LA_WEB = CARPETA_DE_LA_FOTO / "gaucho_retrato_ojos_encendidos_taller_web.webp"
ANCHO_DEL_RETRATO_EN_PX = 2048

# Foto de la camiseta del Inter Miami (collage de la portada). Es vertical: 1067 de ancho deja el lado largo en 1600.
CAMISETA_ORIGINAL = CARPETA_DE_LA_FOTO.parents[1] / "archivoDeEventos" / "meetup-opencode" / "2026-09-28_meetup-opencode_42.jpg"
CAMISETA_PARA_LA_WEB = CARPETA_DE_LA_FOTO / "gaucho_camiseta_rosa_inter_miami_meetup_opencode_web.webp"
ANCHO_DE_LA_CAMISETA_EN_PX = 1067


# Fotos de Gaucho con la comunidad (los 4 costados del collage de la portada): (original, copia web).
ARCHIVO_DE_EVENTOS = CARPETA_DE_LA_FOTO.parents[1] / "archivoDeEventos"
CARPETA_DE_COMUNIDAD = CARPETA_DE_LA_FOTO.parent / "comunidad"
FOTOS_DE_COMUNIDAD_DEL_COLLAGE = [
    ("hackware/2026-09-06_hackware_27.jpg", "gaucho_con_equipo_de_hackware_web.webp"),
    ("react-ba/2026-09-18_react-ba_35.jpg", "gaucho_en_la_charla_de_react_ba_web.webp"),
    ("meetup-opencode/2026-09-28_meetup-opencode_43.jpg", "gaucho_con_la_meetup_de_opencode_web.webp"),
    ("hackware/2026-09-06_hackware_28.jpg", "gaucho_en_brazos_en_hackware_web.webp"),
]
ANCHO_DE_LAS_FOTOS_DE_COMUNIDAD_EN_PX = 1600
CALIDAD_DE_LAS_FOTOS_DE_COMUNIDAD = 82  # son fotos con mucho detalle: con 90 la grupal pesa de más


def generar_copia_webp(foto_de_origen: Path, copia_para_la_web: Path, ancho_maximo_en_px: int, calidad: int = CALIDAD_WEBP) -> None:
    """Reduce la foto de origen al ancho de la web (Lanczos, sin agrandarla) y la guarda como WebP."""
    with Image.open(foto_de_origen) as foto:
        ancho_final = min(ancho_maximo_en_px, foto.width)
        alto_proporcional = round(foto.height * ancho_final / foto.width)
        foto_reducida = foto.convert("RGB").resize((ancho_final, alto_proporcional), Image.LANCZOS)
    foto_reducida.save(copia_para_la_web, "WEBP", quality=calidad, method=6)
    peso_en_mb = copia_para_la_web.stat().st_size / 1024 / 1024
    print(f"{copia_para_la_web.name}: {foto_reducida.size[0]}x{foto_reducida.size[1]}, {peso_en_mb:.2f} MB")


if __name__ == "__main__":
    generar_copia_webp(RETRATO_ORIGINAL, RETRATO_PARA_LA_WEB, ANCHO_DEL_RETRATO_EN_PX)
    generar_copia_webp(CAMISETA_ORIGINAL, CAMISETA_PARA_LA_WEB, ANCHO_DE_LA_CAMISETA_EN_PX)
    for original, copia in FOTOS_DE_COMUNIDAD_DEL_COLLAGE:
        generar_copia_webp(ARCHIVO_DE_EVENTOS / original, CARPETA_DE_COMUNIDAD / copia, ANCHO_DE_LAS_FOTOS_DE_COMUNIDAD_EN_PX, CALIDAD_DE_LAS_FOTOS_DE_COMUNIDAD)
    generar_copia_webp(FOTO_DE_ORIGEN, FOTO_PARA_LA_WEB, ANCHO_PARA_LA_WEB_EN_PX)
