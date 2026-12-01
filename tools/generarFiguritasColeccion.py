"""Compone las 17 figuritas de 1000 × 1400 con el marco de la variante 4.

Uso: python tools/generarFiguritasColeccion.py [--ilustraciones lámina.png]
Requiere Pillow, FFmpeg y las fuentes de Windows. La lámina opcional tiene
3 columnas y 2 filas en el orden 01, 02, 03, 04, 05, 08. Para regenerar sin
la lámina, el script recupera esas seis ventanas de los PNG entregados.
"""

import argparse
import io
import os
from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps


RAIZ = Path(__file__).resolve().parents[1]
FIGURITAS = RAIZ / "docs/designKits/propuestas/comunidad/figuritas"
COLECCION = FIGURITAS / "coleccion"
GAUCHO = RAIZ / "assets/Gaucho"
REFERENCIA = FIGURITAS / "variantes/variante4_foilEspecial.png"
FUENTES = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts"
VENTANA = (125, 180, 874, 1165)
TAMANO_VENTANA = (VENTANA[2] - VENTANA[0], VENTANA[3] - VENTANA[1])
AZUL = "#0A2B46"
TALLER = "#0B0F14"
TINTA = "#133A51"
CREMA = "#F4E2C4"
CELESTE = "#74ACDF"
SOL = "#EAA540"

# Nombre de archivo, título y líneas del brief. El grupo se incorpora al pie.
FICHAS = (
    ("slaLive", "SLA Live, Ep. 10.", "12/08/2026", "Mi historia"),
    ("elOrigenHito", "Gaucho: El Origen.", "18/08/2026", "Mi historia"),
    ("gauchoAdventuresHito", "Gaucho Adventures", "26/08/2026", "Mi historia"),
    ("misionDespertar", "Misión Despertar.", "10/09/2026", "Mi historia"),
    ("gauchomentaryHito", "Gauchomentary, Ep. 1.", "30/10/2026", "Mi historia"),
    ("elOrigenPeli", "Gaucho: El Origen", "Mi peli · 18/08/2026", "Pelis y juegos"),
    ("gauchomentaryDoc", "Gauchomentary", "Mi documental · 30/10/2026", "Pelis y juegos"),
    ("gauchoAdventuresJuego", "Gaucho Adventures", "Mi juego · Sega Megadrive", "Pelis y juegos"),
    ("portada", "Gaucho Adventures", "Mi portada", "Gonzalo Martinese"),
    ("pressStart", "Press start", "Dale, jugá", "En la ofi"),
    ("sanGaucho", "San Gaucho", "Mi estampita", "Patrono del código"),
    ("creacionDelGaucho", "La creación del Gaucho", "Me dibujó a birome", "Facundo Burgos"),
    ("gauchoStudio", "GauchoStudio", "Me renderizaron", "Versión chaqueña"),
    ("merchOficial", "Merch oficial", "Mi póster", "11/09/2026"),
    ("pixelArt", "Pixel art", "Mi retrato 16-bit", "Sombrero y saco"),
    ("doItForHim", "Do it for him", "Mi tarjeta", "@thecualcaexperience"),
    ("laChinita", "Mavi y la chinita", "Estampita", "Falta la foto"),
)
ILUSTRADAS = (1, 2, 3, 4, 5, 8)
FOTOS = {
    9: "juego/gaucho_adventures_juego_sega_gonzalo_martinese.png",
    10: "juego/gaucho_junto_a_tv_gaucho_adventures_press_start.png",
    11: "arte/san_gaucho_estampita_patrono_del_codigo.jpeg",
    13: "render3d/gaucho_studio_render_3d_sombrero_pajilla_poncho_y_escopeta.png",
    14: "arte/merch_oficial_gaucho_omnibot_tomy_1984.png",
    15: "arte/gaucho_pixel_art_sombrero_y_saco.png",
    16: "arte/do_it_for_him_thecualcaexperience.png",
}
FOTOGRAMAS = {
    6: ("gaucho_precuela_el_origen_x.mp4", "17.24", 0.48),
    7: ("gaucho_youtube_el_robot_de_los_80s_que_cobro_vida.mp4", "728.95", 0.64),
}


def ruta_figurita(numero):
    nombre = FICHAS[numero - 1][0]
    return COLECCION / f"figurita{numero:02d}_{nombre}.png"


def cargar_rgb(ruta):
    with Image.open(ruta) as imagen:
        return ImageOps.exif_transpose(imagen).convert("RGB")


def ilustraciones(ruta_lamina):
    if ruta_lamina is None:
        return {numero: cargar_rgb(ruta_figurita(numero)).crop(VENTANA)
                for numero in ILUSTRADAS}

    lamina = cargar_rgb(ruta_lamina)
    resultado = {}
    for indice, numero in enumerate(ILUSTRADAS):
        fila, columna = divmod(indice, 3)
        # El margen de dos píxeles descarta las líneas entre celdas.
        recorte = (columna * lamina.width // 3 + 2, fila * lamina.height // 2 + 2,
                   (columna + 1) * lamina.width // 3 - 2,
                   (fila + 1) * lamina.height // 2 - 2)
        celda = lamina.crop(recorte)
        if numero == 8:
            celda = recolorear_vegetacion(celda)
        resultado[numero] = encuadrar(celda, AZUL)
    return resultado


def recolorear_vegetacion(imagen):
    """Lleva los verdes del fondo de juego al azul y celeste del brief."""
    matiz, saturacion, _ = imagen.convert("HSV").split()
    verdes = ImageChops.multiply(
        matiz.point(lambda tono: 255 if 39 <= tono <= 112 else 0),
        saturacion.point(lambda intensidad: 255 if intensidad > 78 else 0),
    )
    luminosidad = imagen.convert("L")
    azul = ImageOps.colorize(luminosidad, TINTA, CELESTE)
    return Image.composite(azul, imagen, verdes)


def encuadrar(imagen, fondo=TALLER):
    """Encaja una fuente completa y centra sus márgenes sin deformarla."""
    imagen = ImageOps.contain(imagen, TAMANO_VENTANA, Image.Resampling.LANCZOS)
    ventana = Image.new("RGB", TAMANO_VENTANA, fondo)
    ventana.paste(imagen, ((ventana.width - imagen.width) // 2,
                           (ventana.height - imagen.height) // 2))
    return ventana


def fotograma(numero):
    archivo, segundo, centro_horizontal = FOTOGRAMAS[numero]
    ejecutable = shutil.which("ffmpeg") or r"C:\ProgramData\chocolatey\bin\ffmpeg.exe"
    datos = subprocess.check_output([
        ejecutable, "-loglevel", "error", "-ss", segundo,
        "-i", str(GAUCHO / "videitos" / archivo),
        "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-",
    ])
    with Image.open(io.BytesIO(datos)) as imagen:
        return ImageOps.fit(imagen.convert("RGB"), TAMANO_VENTANA,
                            Image.Resampling.LANCZOS, centering=(centro_horizontal, 0.5))


def texto_centrado(dibujo, centro, texto, fuente, tamano, color, ancho_maximo):
    tipografia = ImageFont.truetype(str(FUENTES / fuente), tamano)
    while dibujo.textlength(texto, font=tipografia) > ancho_maximo:
        tamano -= 1
        tipografia = ImageFont.truetype(str(FUENTES / fuente), tamano)
    dibujo.text(centro, texto, font=tipografia, fill=color, anchor="mm")


def estampita_pendiente():
    ventana = Image.new("RGB", TAMANO_VENTANA, AZUL)
    dibujo = ImageDraw.Draw(ventana)
    dibujo.rounded_rectangle((184, 168, 565, 680), radius=30,
                             fill=TALLER, outline=TINTA, width=7)
    dibujo.rounded_rectangle((210, 194, 539, 654), radius=18,
                             outline=TINTA, width=4)
    texto_centrado(dibujo, (374, 418), "?", "arialbd.ttf", 232, SOL, 270)
    texto_centrado(dibujo, (374, 759), "Acá va la foto con la chinita",
                   "arialbd.ttf", 38, CREMA, 660)
    texto_centrado(dibujo, (374, 813), "(todavía no está)",
                   "bahnschrift.ttf", 32, CELESTE, 660)
    return ventana


def poner_ventana(figurita, ventana):
    # Conserva las esquinas redondeadas y el contorno negro del marco original.
    mascara = Image.new("L", TAMANO_VENTANA)
    ImageDraw.Draw(mascara).rounded_rectangle(
        (0, 0, ventana.width - 1, ventana.height - 1), radius=19, fill=255)
    figurita.paste(ventana, VENTANA[:2], mascara)


def dibujar_rotulos(dibujo, numero):
    _, titulo, frase, credito = FICHAS[numero - 1]
    if numero <= 5:
        sello = "Hito"
    elif numero <= 8:
        sello = "Estreno"
    elif numero == 17:
        sello = "Por descubrir"
    else:
        sello = "Edición especial"
    if numero < 9 or numero == 17:
        dibujo.rectangle((625, 80, 907, 120), fill=AZUL)
        texto_centrado(dibujo, (766, 101), sello, "arialbi.ttf", 35, CREMA, 283)

    dibujo.rectangle((130, 1200, 870, 1256), fill=AZUL)
    dibujo.rectangle((130, 1260, 870, 1300), fill=AZUL)
    dibujo.rectangle((130, 1304, 839, 1345), fill=AZUL)
    texto_centrado(dibujo, (500, 1230), titulo, "arialbi.ttf", 56, CREMA, 730)
    texto_centrado(dibujo, (500, 1281), frase, "bahnschrift.ttf", 34, CREMA, 730)
    if numero <= 5:
        pie = f"{credito}  ·  Historia"
    elif numero >= 9:
        pie = f"{credito}  ·  Arte de fans"
    else:
        pie = credito
    texto_centrado(dibujo, (456, 1326), pie, "bahnschrift.ttf", 29, CELESTE, 643)


def componer(marco, numero, ventana):
    figurita = marco.copy()
    dibujo = ImageDraw.Draw(figurita)
    if numero != 12:
        poner_ventana(figurita, ventana)
        dibujar_rotulos(dibujo, numero)
    # La 12 conserva la foto, el sello que ya coincide y el pie de la variante.
    dibujo.rectangle((867, 1308, 917, 1340), fill=SOL)
    texto_centrado(dibujo, (892, 1325), f"{numero:02d}", "arialbd.ttf", 31, AZUL, 50)
    return figurita


def main():
    opciones = argparse.ArgumentParser(description=__doc__)
    opciones.add_argument("--ilustraciones", type=Path)
    argumentos = opciones.parse_args()
    with Image.open(REFERENCIA) as referencia:
        marco = referencia.convert("RGBA")
    ventanas = ilustraciones(argumentos.ilustraciones)
    ventanas.update({numero: encuadrar(cargar_rgb(GAUCHO / "fotitos" / ruta))
                     for numero, ruta in FOTOS.items()})
    ventanas.update({numero: fotograma(numero) for numero in FOTOGRAMAS})
    ventanas[17] = estampita_pendiente()
    COLECCION.mkdir(exist_ok=True)
    for numero in range(1, len(FICHAS) + 1):
        componer(marco, numero, ventanas.get(numero)).save(ruta_figurita(numero))


if __name__ == "__main__":
    main()
