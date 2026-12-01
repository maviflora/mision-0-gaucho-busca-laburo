"""Compone las figuritas limitadas con sus marcos ImageGen y fuentes originales."""

import argparse
from dataclasses import dataclass
import io
from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont, ImageOps

try:
    from . import generarFiguritasColeccion as original
except ImportError:
    import generarFiguritasColeccion as original


FIGURITAS = original.FIGURITAS
DESTINO = FIGURITAS / "coleccionLimitada"
MARCOS = FIGURITAS / "marcosLimitados"
TAMANO = (1000, 1400)
# Los marcos y las fuentes mantienen sus identificadores de la edición de 18.
NUMEROS_ORIGINALES = (1, 5, 6, 8, 11, 12, 13, 14, 15, 17, 18)
TOTAL = len(NUMEROS_ORIGINALES)
MERCH_OFICIAL_ORIGINAL = 14
TALLER, CREMA, SOL = original.TALLER, original.CREMA, original.SOL
CELESTE, TINTA = original.CELESTE, original.TINTA
SELLOS = ("Dorada", "Estreno", "Pixel", "Despertar", "Documental",
          "Estreno", "Estreno", "Estreno") + ("Edición especial",) * 8 + ("Secreta", "Hito")
AVISO = "Acá va la foto con la chinita (todavía no está)"
FUENTE_TEXTO = "bahnschrift.ttf"
FUENTES_OFICIALES = {
    1: ("sla_live_ep10.png", (28, 86, 1298, 509)),
    3: ("gaucho_adventures_portada_sega.png", (247, 232, 965, 630)),
    5: ("gauchomentary_titulo.png", (12, 19, 1173, 537)),
    7: ("gauchomentary_titulo.png", (12, 27, 1162, 702)),
    8: ("gaucho_adventures_portada_sega.png", None),
    11: ("san_gaucho_estampita_nueva.png", None),
}


@dataclass(frozen=True)
class Composicion:
    ventana: tuple[int, int, int, int]
    titulo: tuple[int, int]
    credito: tuple[int, int]
    sello: tuple[int, int]
    folio: tuple[int, int]
    tipografia: str
    acento: str
    ancho_titulo: int = 750
    giro: int = 0
    color_texto: str = CREMA


# Coordenadas en el lienzo final. Cada tarjeta tiene su propia jerarquía y folio.
COMPOSICIONES = (
    Composicion((102, 295, 898, 950), (500, 1173), (462, 1241), (500, 205), (810, 1287), "georgiab.ttf", SOL),
    Composicion((50, 426, 950, 962), (500, 170), (520, 1145), (223, 1248), (782, 1270), "arialbd.ttf", CREMA),
    Composicion((245, 211, 912, 1040), (480, 1145), (375, 1237), (618, 224), (816, 1248), "consolab.ttf", CELESTE),
    Composicion((179, 290, 821, 1045), (500, 218), (500, 1124), (707, 112), (245, 114), "bahnschrift.ttf", "#FF6A55"),
    Composicion((190, 232, 810, 782), (500, 1128), (500, 1215), (500, 170), (500, 1010), "georgiai.ttf", SOL),
    Composicion((24, 24, 976, 1376), (500, 1115), (500, 1203), (165, 105), (836, 1300), "georgiab.ttf", SOL),
    Composicion((51, 268, 949, 968), (500, 979), (500, 1164), (763, 101), (228, 100), "consolab.ttf", CELESTE),
    Composicion((103, 334, 897, 1078), (500, 288), (500, 1163), (500, 146), (819, 1294), "arialbd.ttf", CELESTE),
    Composicion((204, 187, 796, 1049), (500, 1088), (500, 1242), (500, 136), (807, 1300), "georgiab.ttf", CELESTE, giro=4),
    Composicion((177, 315, 823, 1054), (500, 169), (500, 1097), (500, 245), (764, 1288), "arialbi.ttf", "#FF6A55"),
    Composicion((236, 291, 764, 1012), (500, 1069), (500, 1141), (500, 155), (500, 1338), "georgiab.ttf", TINTA, color_texto=TINTA),
    Composicion((255, 294, 831, 1079), (527, 177), (530, 1154), (342, 1292), (668, 88), "georgiai.ttf", TINTA, 700, -3, TINTA),
    Composicion((103, 334, 897, 1078), (500, 261), (500, 1140), (500, 126), (808, 1292), "georgiab.ttf", SOL),
    Composicion((110, 225, 890, 1035), (500, 235), (500, 1070), (500, 108), (500, 1282), "arialbi.ttf", SOL),
    Composicion((169, 294, 831, 1089), (403, 248), (464, 1155), (560, 114), (824, 1298), "consolab.ttf", CELESTE, 425),
    Composicion((244, 255, 844, 1034), (169, 624), (517, 1109), (634, 189), (785, 1300), "georgiai.ttf", TINTA, 580, 90, TINTA),
    Composicion((190, 300, 810, 1030), (500, 1065), (500, 1227), (500, 151), (768, 1325), "georgiab.ttf", SOL),
    Composicion((106, 248, 894, 1136), (500, 144), (467, 1204), (746, 1220), (235, 1248), "bahnschrift.ttf", SOL),
)


def nombre_archivo(numero):
    numero_original = NUMEROS_ORIGINALES[numero - 1]
    nombre = "wallbit" if numero_original == 18 else original.FICHAS[numero_original - 1][0]
    return f"figurita{numero:02d}_{nombre}.png"


def rotulos(numero):
    numero_original = NUMEROS_ORIGINALES[numero - 1]
    if numero_original == 18:
        titulo, frase, credito = "Wallbit", "Delivery de alto voltaje", "24/11/2026"
    else:
        _, titulo, frase, credito = original.FICHAS[numero_original - 1]
    grupo = "Arte de fans" if 9 <= numero_original <= 17 else ""
    folio = f"{numero:02d}/{TOTAL}"
    edicion = "" if numero_original == MERCH_OFICIAL_ORIGINAL else "Edición limitada"
    return titulo, frase, credito, SELLOS[numero_original - 1], edicion, folio, grupo


def texto(figurita, punto, contenido, familia, tamano, color, ancho, giro=0):
    """Ajusta la tipografía al ancho y conserva todos los caracteres del brief."""
    fuente = ImageFont.truetype(str(original.FUENTES / familia), tamano)
    while fuente.getlength(contenido) > ancho:
        tamano -= 1
        fuente = ImageFont.truetype(str(original.FUENTES / familia), tamano)
    izquierda, arriba, derecha, abajo = fuente.getbbox(contenido, stroke_width=2)
    capa = Image.new("RGBA", (derecha - izquierda + 12, abajo - arriba + 12))
    sombra = CREMA if color == TINTA else TALLER
    ImageDraw.Draw(capa).text((6 - izquierda, 6 - arriba), contenido, font=fuente,
                             fill=color, stroke_width=2, stroke_fill=sombra)
    if giro:
        capa = capa.rotate(giro, resample=Image.Resampling.BICUBIC, expand=True)
    figurita.alpha_composite(capa, (punto[0] - capa.width // 2, punto[1] - capa.height // 2))


def fotograma(numero):
    archivo, segundo, _ = original.FOTOGRAMAS[numero]
    datos = subprocess.check_output([
        shutil.which("ffmpeg") or "ffmpeg", "-loglevel", "error", "-ss", segundo,
        "-i", str(original.GAUCHO / "videitos" / archivo),
        "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-",
    ])
    with Image.open(io.BytesIO(datos)) as imagen:
        return imagen.convert("RGB")


def cargar_arte(numero):
    if numero == 18:
        return original.cargar_rgb(MARCOS / "arte18.png")
    if numero in FUENTES_OFICIALES:
        nombre, recorte = FUENTES_OFICIALES[numero]
        imagen = original.cargar_rgb(FIGURITAS / "fuentes" / nombre)
        return imagen.crop(recorte) if recorte else imagen
    if numero in original.ILUSTRADAS:
        return original.cargar_rgb(original.ruta_figurita(numero)).crop(original.VENTANA)
    if numero in original.FOTOGRAMAS:
        return fotograma(numero)
    ruta = original.FOTOS.get(numero, "arte/la_creacion_del_gaucho_dibujo_facundo_burgos.png")
    imagen = original.cargar_rgb(original.GAUCHO / "fotitos" / ruta)
    if numero == 13:
        # La captura incluye un rótulo de interfaz arriba. El modelo ocupa el centro.
        return imagen.crop((177, round(imagen.height * 0.12), imagen.width - 177, imagen.height))
    return imagen


def colocar_arte(figurita, numero, caja):
    izquierda, arriba, derecha, abajo = caja
    ancho, alto = derecha - izquierda, abajo - arriba
    fuente = cargar_arte(numero)
    if numero == 6:
        # El fotograma full art llena la tarjeta y conserva el centro de interés de v1.
        arte = ImageOps.fit(fuente, (ancho, alto), Image.Resampling.LANCZOS, centering=(0.48, 0.5))
    else:
        muestreo = Image.Resampling.NEAREST if numero in (3, 8, 15) else Image.Resampling.LANCZOS
        arte = ImageOps.contain(fuente, (ancho, alto), muestreo)
    posicion = (izquierda + (ancho - arte.width) // 2, arriba + (alto - arte.height) // 2)
    mascara = Image.new("L", arte.size)
    ImageDraw.Draw(mascara).rounded_rectangle((0, 0, arte.width - 1, arte.height - 1),
                                             radius=13, fill=255)
    figurita.paste(arte, posicion, mascara)
    if numero == 18:
        # El nombre se imprime sobre la tarjeta sostenida por Gaucho.
        centro = (posicion[0] + round(arte.width * 0.64),
                  posicion[1] + round(arte.height * 0.63))
        texto(figurita, centro, "Wallbit", FUENTE_TEXTO, 54, CREMA, 270)


def colocar_invitacion(figurita):
    dibujo = ImageDraw.Draw(figurita)
    dibujo.ellipse((399, 393, 601, 596), fill=TALLER, outline=TINTA, width=3)
    dibujo.rounded_rectangle((308, 579, 692, 827), radius=90, fill=TALLER, outline=TINTA, width=3)
    texto(figurita, (500, 644), "?", "georgiab.ttf", 155, SOL, 250)
    linea_principal, aclaracion = AVISO.split(" (", 1)
    texto(figurita, (500, 905), linea_principal, FUENTE_TEXTO, 36, CREMA, 575)
    texto(figurita, (500, 952), f"({aclaracion}", FUENTE_TEXTO, 33, CREMA, 465)


def oscurecer_apertura_blanca(figurita, numero):
    """Cambia únicamente el blanco conectado del hueco generado por ImageGen."""
    if numero not in (2, 5, 8, 9):
        return
    brillo = figurita.convert("L").point(lambda valor: 255 if valor > 237 else 0)
    izquierda, arriba, derecha, abajo = COMPOSICIONES[numero - 1].ventana
    centro = ((izquierda + derecha) // 2, (arriba + abajo) // 2)
    if brillo.getpixel(centro):
        ImageDraw.floodfill(brillo, centro, 128)
        mascara = brillo.point(lambda valor: 255 if valor == 128 else 0)
        figurita.paste(original.AZUL, (0, 0, *TAMANO), mascara)


def colocar_rotulos(figurita, numero, diseno):
    titulo, frase, credito, sello, edicion, folio, grupo = rotulos(numero)
    numero_original = NUMEROS_ORIGINALES[numero - 1]
    # La placa inferior del fotograma a sangre concentra el contraste bajo los rótulos.
    if numero_original == 6:
        degradado = Image.new("RGBA", (952, 420))
        opacidad = Image.linear_gradient("L").resize(degradado.size).point(lambda valor: min(valor, 225))
        degradado.paste(TALLER, (0, 0, *degradado.size))
        degradado.putalpha(opacidad)
        figurita.alpha_composite(degradado, (24, 956))
    if numero_original in (1, 4, 9, 14):
        # Pequeño respaldo de tinta para separar los sellos de los reflejos intensos.
        x, y = diseno.sello
        ImageDraw.Draw(figurita).rounded_rectangle(
            (x - 143, y - 24, x + 143, y + 57), radius=15, fill=TALLER)
    if numero_original in (9, 14):
        x, y = diseno.folio
        ImageDraw.Draw(figurita).rounded_rectangle(
            (x - 80, y - 24, x + 80, y + 24), radius=12, fill=TALLER)
    # Merch oficial va sin título impreso (pedido de Mavi, 30/11/2026): el póster ya se explica solo
    if numero_original != MERCH_OFICIAL_ORIGINAL:
        texto(figurita, diseno.titulo, titulo, diseno.tipografia, 67, diseno.color_texto,
              diseno.ancho_titulo, diseno.giro)
    x, y = diseno.credito
    texto(figurita, (x, y), frase, FUENTE_TEXTO, 37, diseno.color_texto, 680)
    texto(figurita, (x, y + 43), credito, FUENTE_TEXTO, 32, diseno.color_texto, 665)
    if grupo:
        texto(figurita, (x, y + 80), grupo, FUENTE_TEXTO, 25, diseno.acento, 400)
    x, y = diseno.sello
    # Centra el sello en su respaldo cuando se imprime sin la segunda línea.
    centro_sello = y if edicion else y + 16
    texto(figurita, (x, centro_sello), sello, diseno.tipografia, 32, diseno.acento, 263)
    if edicion:
        texto(figurita, (x, y + 38), edicion, FUENTE_TEXTO, 25, diseno.color_texto, 253)
    color_folio = SOL if numero_original == 11 else diseno.acento
    texto(figurita, diseno.folio, folio, "consolab.ttf", 39, color_folio, 160)


def componer(numero):
    numero_original = NUMEROS_ORIGINALES[numero - 1]
    configuracion = COMPOSICIONES[numero_original - 1]
    with Image.open(MARCOS / f"marco{numero_original:02d}.png") as imagen:
        figurita = imagen.convert("RGBA").resize(TAMANO, Image.Resampling.LANCZOS)
    oscurecer_apertura_blanca(figurita, numero_original)
    if numero_original == 17:
        colocar_invitacion(figurita)
    else:
        colocar_arte(figurita, numero_original, configuracion.ventana)
    colocar_rotulos(figurita, numero, configuracion)
    mascara = Image.new("L", TAMANO)
    ImageDraw.Draw(mascara).rounded_rectangle((4, 4, 995, 1395), radius=48, fill=255)
    exterior = Image.new("RGB", TAMANO, TALLER)
    exterior.paste(figurita, (0, 0), mascara)
    return exterior


def generar(destino=DESTINO):
    destino.mkdir(parents=True, exist_ok=True)
    for numero in range(1, TOTAL + 1):
        componer(numero).save(destino / nombre_archivo(numero))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destino", type=Path, default=DESTINO)
    generar(parser.parse_args().destino)
