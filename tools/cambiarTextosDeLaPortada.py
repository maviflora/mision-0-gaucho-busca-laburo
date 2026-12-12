"""Cambia tres textos pintados en la tapa de la revista y genera además la versión en tamaño A4.

    python tools/cambiarTextosDeLaPortada.py

Lee docs/revista/portadas/portadaEquipoV1.png (no la modifica) y escribe:
  - portadaEquipoV5.png    : 1536 x 2048 (3:4), con los textos nuevos. Es la que usa el PDF.
  - portadaEquipoV5_A4.png : 2480 x 3508 (A4 a 300 dpi). La imagen entera, sin recortes: como A4 es un poco
                             más alta que 3:4, la ilustración se estira un 6 % en vertical. Los textos nuevos
                             se escriben después de estirar la base borrada, así no se deforman.
Cada texto viejo se borra reconstruyendo el fondo (inpainting) y el nuevo se escribe encima.
"""
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

CARPETA = Path(__file__).resolve().parent.parent / "docs" / "revista" / "portadas"
RUTA_ORIGINAL = CARPETA / "portadaEquipoV1.png"
RUTA_NUEVA = CARPETA / "portadaEquipoV5.png"
RUTA_A4 = CARPETA / "portadaEquipoV5_A4.png"
TAMANO_A4 = (2480, 3508)
FUENTE = "C:/Windows/Fonts/segoeuib.ttf"  # sans negrita parecida a la pintada
COLOR_CREMA = (250, 226, 176)


@dataclass(frozen=True)
class Texto:
    viejo: str
    nuevo: str
    zona: tuple          # (x0, y0, x1, y1) de lo único que se puede tocar, en píxeles del original
    caja_vieja: tuple    # (x0, y0, x1, y1) que ocupaban las mayúsculas del texto viejo
    alineado: str        # "derecha" o "izquierda"
    subrayado: tuple = None  # (y0, y1) de la raya de abajo, si tiene


TEXTOS = [
    Texto("AGOSTO  1984", "DICIEMBRE 2026", (1150, 34, 1520, 88), (1246, 45, 1502, 75), "derecha"),
    Texto("Un Omnibot 5402 al rescate", "Un Omnibot 5402 desempleado", (1040, 134, 1520, 182), (1107, 144, 1504, 170), "derecha"),
    Texto("BUSQUEDA LABORAL", "Discovery y Cultura", (36, 1928, 668, 2022), (50, 1944, 646, 1989), "izquierda", (2000, 2010)),
]


def borrar_textos_viejos(imagen_rgb):
    """Devuelve una copia sin los textos viejos: se marcan sus píxeles claros (y el borde) y se rellena el fondo."""
    mascara = np.zeros(imagen_rgb.shape[:2], np.uint8)
    for texto in TEXTOS:
        x0, y0, x1, y1 = texto.zona
        recorte = imagen_rgb[y0:y1, x0:x1].astype(int)
        es_letra = (recorte[:, :, 0] > 135) & (recorte[:, :, 1] > 105) & (recorte[:, :, 2] > 70)
        engordada = cv2.dilate(es_letra.astype(np.uint8) * 255, np.ones((7, 7), np.uint8))
        engordada[:3], engordada[-3:], engordada[:, :3], engordada[:, -3:] = 0, 0, 0, 0
        mascara[y0:y1, x0:x1] = engordada
    return cv2.inpaint(imagen_rgb, mascara, 6, cv2.INPAINT_TELEA)


def escribir_texto(lienzo, texto, escala_x, escala_y):
    """Escribe el texto nuevo con el alto de mayúscula y la condensación que tenía el viejo."""
    x0, y0, x1, y1 = texto.caja_vieja
    alto_de_mayuscula = (y1 - y0) * escala_x  # escala_x: el texto no se estira aunque la base sí
    prueba = ImageFont.truetype(FUENTE, 100)
    caja_h = prueba.getbbox("H")
    fuente = ImageFont.truetype(FUENTE, round(100 * alto_de_mayuscula / (caja_h[3] - caja_h[1])))
    condensado = (x1 - x0) * escala_x / fuente.getlength(texto.viejo)
    ancho_maximo = (texto.zona[2] - texto.zona[0] - 8) * escala_x
    condensado = min(condensado, ancho_maximo / fuente.getlength(texto.nuevo))

    arriba_h, abajo_p = fuente.getbbox("H")[1], fuente.getbbox("Hy")[3]
    capa = Image.new("RGBA", (int(fuente.getlength(texto.nuevo)) + 12, abajo_p + 12), (0, 0, 0, 0))
    dibujo = ImageDraw.Draw(capa)
    dibujo.text((6, 3), texto.nuevo, font=fuente, fill=(20, 10, 10, 170))   # sombra suave
    dibujo.text((4, 0), texto.nuevo, font=fuente, fill=COLOR_CREMA + (255,))
    capa = capa.resize((max(1, round(capa.width * condensado)), capa.height), Image.LANCZOS)

    ancho = capa.width - round(12 * condensado)
    centro_y = (y0 + y1) / 2 * escala_y
    izquierda = x0 * escala_x if texto.alineado == "izquierda" else x1 * escala_x - ancho
    arriba = centro_y - alto_de_mayuscula / 2 - arriba_h
    lienzo.paste(capa, (round(izquierda - 4 * condensado), round(arriba)), capa)
    if texto.subrayado:
        ImageDraw.Draw(lienzo).rectangle(
            [izquierda, texto.subrayado[0] * escala_y, izquierda + ancho, texto.subrayado[1] * escala_y], fill=COLOR_CREMA)


def _componer(tamano=None):
    original = np.array(Image.open(RUTA_ORIGINAL).convert("RGB"))
    base = Image.fromarray(borrar_textos_viejos(original))
    escala_x = escala_y = 1.0
    if tamano:
        escala_x, escala_y = tamano[0] / base.width, tamano[1] / base.height
        base = base.resize(tamano, Image.LANCZOS)
    for texto in TEXTOS:
        escribir_texto(base, texto, escala_x, escala_y)
    return base


def cambiar_textos():
    return _componer()


def pasar_a_a4():
    return _componer(TAMANO_A4)


if __name__ == "__main__":
    cambiar_textos().save(RUTA_NUEVA)
    pasar_a_a4().save(RUTA_A4, dpi=(300, 300))
    print(RUTA_NUEVA, RUTA_A4, sep="\n")
