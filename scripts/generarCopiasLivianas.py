"""Genera las copias livianas de imágenes pesadas para la web. Se puede volver a correr cuando cambie el original.

Uso (desde la raíz del repo):  python scripts/generarCopiasLivianas.py
Requiere Pillow (pip install pillow). NO modifica, mueve ni borra los originales: solo escribe las copias.

Copias que genera:
  - La foto de la oficina (PNG de 7424x6552, ~62 MB, upscale intencional) -> JPEG de 1600 px de ancho, misma
    proporción. La usa el fondo "oficina" de la videollamada (src/data/fondosDeGaucho.js).
El hero no usa este script: su copia WebP sale de tools/optimizarFotoDelHero.py.
"""
from pathlib import Path

from PIL import Image

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent
ANCHO_DE_LA_COPIA = 1600
CALIDAD_JPEG = 85

# (original, copia liviana), rutas desde la raíz del repo.
COPIAS_A_GENERAR = [
    (
        # Desde 07/12/2026 sale de la ORIGINAL (1856x1638), no del master mejorado con IA (7424x6552, queda intacto).
        "assets/Gaucho/fotitos/fotos/_upscale/gaucho_robot_cartel_neon_paisanos_bandera_original_respaldo.png",
        "assets/Gaucho/fondosVideollamada/gaucho_fondo_oficina_web.jpg",
    ),
]


def generar_copia_liviana(ruta_del_original: Path, ruta_de_la_copia: Path) -> tuple[int, int]:
    """Achica el original a ANCHO_DE_LA_COPIA px de ancho (manteniendo la proporción, sin agrandarlo) y lo guarda como JPEG."""
    Image.MAX_IMAGE_PIXELS = None  # el original tiene ~48 megapíxeles: es legítimo, no es una bomba de descompresión
    with Image.open(ruta_del_original) as original:
        ancho_original, alto_original = original.size
        ancho_final = min(ANCHO_DE_LA_COPIA, ancho_original)
        alto_de_la_copia = round(alto_original * ancho_final / ancho_original)
        copia = original.convert("RGB").resize((ancho_final, alto_de_la_copia), Image.LANCZOS)
    ruta_de_la_copia.parent.mkdir(parents=True, exist_ok=True)
    copia.save(ruta_de_la_copia, "JPEG", quality=CALIDAD_JPEG, optimize=True, progressive=True)
    return copia.size


if __name__ == "__main__":
    for original, copia in COPIAS_A_GENERAR:
        ancho, alto = generar_copia_liviana(RAIZ_DEL_REPO / original, RAIZ_DEL_REPO / copia)
        peso_en_kb = (RAIZ_DEL_REPO / copia).stat().st_size // 1024
        print(f"{copia}: {ancho}x{alto}, {peso_en_kb} KB")
