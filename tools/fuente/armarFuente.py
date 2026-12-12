"""Convierte la plantilla completada en la fuente "Letra de Mavi".

    python -m tools.fuente.armarFuente

Entrada: docs/fuente/plantillaCompletada.pdf (la tinta viene como una imagen aparte, con transparencia).
Salida:  docs/fuente/LetraDeMavi.ttf y docs/fuente/muestraDeLaLetra.png
Spec:    specs/fuenteDeLetraPropia.md
"""
from pathlib import Path
from statistics import median

import cv2
import numpy as np
import pymupdf
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from PIL import Image, ImageDraw, ImageFont

CARPETA = Path(__file__).resolve().parent.parent.parent / "docs" / "fuente"
RUTA_DE_LA_PLANTILLA = CARPETA / "plantillaCompletada.pdf"
RUTA_DE_LA_FUENTE = CARPETA / "LetraDeMavi.ttf"
NOMBRE = "Letra de Mavi"

# Mismo orden y misma grilla que tools/fuente/armarPlantillaDeLetra.py (en puntos, desde arriba)
PAGINAS = [
    "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ",
    "abcdefghijklmnñopqrstuvwxyz",
    "0123456789.,:;¿?¡!-()\"'$%&@…´¨",
]
COLUMNAS = 5
ANCHO_DE_CASILLA, ALTO_DE_CASILLA = 100, 112
IZQUIERDA_DE_LA_GRILLA, ARRIBA_DE_LA_GRILLA = (595.276 - COLUMNAS * ANCHO_DE_CASILLA) / 2, 100
PIXELES_POR_PUNTO = 10

UNIDADES_POR_EM, ALTO_DE_MAYUSCULA = 1000, 700
ENGROSADO_PX = 5          # el trazo original es muy fino para leerse en chico
AIRE_A_LOS_COSTADOS = 38  # unidades de fuente a cada lado de la letra

CON_COLITA = "gpqy¿¡"     # se alinean por arriba (altura de la x): la cola o el signo cuelga solo
APOYADAS = "ABCDEFGHIJKLMNOPRSTUVWXYZÑabcdehiklmnñorstuvwxz0123456789.:!?%$&@…)("
ACENTOS = {"Á": "A", "É": "E", "Í": "I", "Ó": "O", "Ú": "U", "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u",
           "Ü": "U", "ü": "u"}
EQUIVALENTES = {"“": '"', "”": '"', "‘": "'", "’": "'", "–": "-", "—": "-"}


def _tinta_de_la_pagina(documento, pagina):
    """Máscara (0-255) de la hoja entera a PIXELES_POR_PUNTO, solo con la tinta."""
    hoja = np.zeros((round(pagina.rect.height * PIXELES_POR_PUNTO), round(pagina.rect.width * PIXELES_POR_PUNTO)), np.uint8)
    for imagen in pagina.get_images(full=True):
        transparencia = pymupdf.Pixmap(documento, imagen[1])
        alfa = np.frombuffer(transparencia.samples, np.uint8).reshape(transparencia.height, transparencia.width)
        for rect in pagina.get_image_rects(imagen[0]):
            x, y = round(rect.x0 * PIXELES_POR_PUNTO), round(rect.y0 * PIXELES_POR_PUNTO)
            ancho, alto = round(rect.width * PIXELES_POR_PUNTO), round(rect.height * PIXELES_POR_PUNTO)
            pegada = cv2.resize(alfa, (ancho, alto), interpolation=cv2.INTER_CUBIC)
            zona = hoja[y:y + alto, x:x + ancho]
            np.maximum(zona, pegada[:zona.shape[0], :zona.shape[1]], out=zona)
    return hoja


def _recortar_letras(hoja, caracteres):
    """Reparte los trazos por casilla (según su centro). Devuelve {caracter: máscara de la hoja con solo esa letra}."""
    solida = (hoja > 90).astype(np.uint8)
    _, etiquetas, datos, centros = cv2.connectedComponentsWithStats(solida)
    por_casilla = {}
    for etiqueta in range(1, len(datos)):
        if datos[etiqueta][cv2.CC_STAT_AREA] < 30:  # motas
            continue
        x, y = centros[etiqueta] / PIXELES_POR_PUNTO
        columna = int((x - IZQUIERDA_DE_LA_GRILLA) // ANCHO_DE_CASILLA)
        fila = int((y - ARRIBA_DE_LA_GRILLA) // ALTO_DE_CASILLA)
        posicion = fila * COLUMNAS + columna
        if 0 <= columna < COLUMNAS and 0 <= posicion < len(caracteres):
            por_casilla.setdefault(posicion, []).append(etiqueta)
    letras = {}
    for posicion, propias in por_casilla.items():
        cerca = cv2.dilate(np.isin(etiquetas, propias).astype(np.uint8), np.ones((5, 5), np.uint8))
        letras[caracteres[posicion]] = np.where(cerca > 0, hoja, 0).astype(np.uint8)
    return letras


def _caja(mascara):
    filas, columnas = np.where(mascara > 90)
    return columnas.min(), filas.min(), columnas.max() + 1, filas.max() + 1


def _leer_letras():
    """Devuelve {caracter: (recorte, renglón dentro del recorte)} y los altos de mayúscula y de x, en píxeles."""
    documento = pymupdf.open(RUTA_DE_LA_PLANTILLA)
    enteras, renglones = {}, {}
    for indice, caracteres in enumerate(PAGINAS):
        letras = _recortar_letras(_tinta_de_la_pagina(documento, documento[indice]), caracteres)
        faltan = set(caracteres) - set(letras)
        if faltan:
            raise ValueError(f"En la hoja {indice + 1} no encontré: {''.join(sorted(faltan))}")
        for caracter, mascara in letras.items():
            enteras[caracter] = (mascara, indice, caracteres.index(caracter) // COLUMNAS)
    documento.close()

    cajas = {c: _caja(m) for c, (m, _, _) in enteras.items()}
    for caracter, (_, hoja, fila) in enteras.items():
        if caracter in APOYADAS:
            renglones.setdefault((hoja, fila), []).append(cajas[caracter][3])
    alto_mayuscula = median(cajas[c][3] - cajas[c][1] for c in "ABDEFHIKLMNPRTUVXZ")
    alto_x = median(cajas[c][3] - cajas[c][1] for c in "acemnorsuvwxz")

    resultado = {}
    for caracter, (mascara, hoja, fila) in enteras.items():
        x0, y0, x1, y1 = cajas[caracter]
        if caracter in CON_COLITA:
            renglon = y0 + alto_x
        elif caracter.isalnum() and caracter not in "jQf":
            renglon = y1                                  # apoyada: se asienta justo en el renglón
        else:
            renglon = median(renglones[(hoja, fila)])     # signos: conservan su altura dentro de la fila
        margen = 12
        recorte = mascara[y0 - margen:y1 + margen, x0 - margen:x1 + margen]
        resultado[caracter] = (recorte, renglon - (y0 - margen))
    return resultado, alto_mayuscula, alto_x


def _contornos(recorte, renglon, escala):
    """Pasa la máscara a contornos en unidades de fuente: renglón en y=0, afuera horario y huecos antihorario."""
    suave = cv2.GaussianBlur(recorte, (0, 0), 1.6)
    solida = cv2.dilate((suave > 90).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ENGROSADO_PX,) * 2))
    encontrados, jerarquia = cv2.findContours(solida, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    izquierda = np.where(solida > 0)[1].min()
    contornos = []
    for indice, contorno in enumerate(encontrados):
        puntos = cv2.approxPolyDP(contorno, 0.9, True)[:, 0, :]
        if len(puntos) < 3:
            continue
        puntos = [(round(float(x - izquierda) * escala + AIRE_A_LOS_COSTADOS), round(float(renglon - y) * escala))
                  for x, y in puntos]
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(puntos, puntos[1:] + puntos[:1]))
        es_hueco = jerarquia[0][indice][3] >= 0
        if (area > 0) != es_hueco:
            puntos.reverse()
        contornos.append(puntos)
    return contornos


def _limites(contornos):
    xs, ys = zip(*[p for c in contornos for p in c])
    return min(xs), min(ys), max(xs), max(ys)


def _sin_punto(contornos):
    """Le saca el punto a la i (se queda con el trazo más grande) para ponerle la tilde."""
    return [max(contornos, key=lambda c: _limites([c])[3] - _limites([c])[1])]


def _con_acento(base, acento):
    bx0, _, bx1, by1 = _limites(base)
    ax0, ay0, ax1, _ = _limites(acento)
    dx, dy = round((bx0 + bx1) / 2 - (ax0 + ax1) / 2), by1 + 70 - ay0
    return base + [[(x + dx, y + dy) for x, y in c] for c in acento]


def _glifo(contornos):
    lapiz = TTGlyphPen(None)
    for contorno in contornos:
        lapiz.moveTo(contorno[0])
        for punto in contorno[1:]:
            lapiz.lineTo(punto)
        lapiz.closePath()
    return lapiz.glyph()


def armar_fuente(ruta=RUTA_DE_LA_FUENTE):
    letras, alto_mayuscula, _ = _leer_letras()
    escala = ALTO_DE_MAYUSCULA / alto_mayuscula
    formas = {c: _contornos(recorte, renglon, escala) for c, (recorte, renglon) in letras.items()}
    for acentuada, base in ACENTOS.items():
        cuerpo = _sin_punto(formas[base]) if base == "i" else formas[base]
        formas[acentuada] = _con_acento(cuerpo, formas["¨" if acentuada in "Üü" else "´"])

    nombres = {c: f"uni{ord(c):04X}" for c in formas}
    glifos = {".notdef": _glifo([]), "space": _glifo([])}
    avances = {".notdef": 500, "space": 270}
    for caracter, contornos in formas.items():
        glifos[nombres[caracter]] = _glifo(contornos)
        avances[nombres[caracter]] = _limites(contornos)[2] + AIRE_A_LOS_COSTADOS
    mapa = {ord(c): n for c, n in nombres.items()}
    mapa.update({32: "space", 160: "space"})
    mapa.update({ord(igual): nombres[original] for igual, original in EQUIVALENTES.items()})

    armador = FontBuilder(UNIDADES_POR_EM, isTTF=True)
    armador.setupGlyphOrder(list(glifos))
    armador.setupCharacterMap(mapa)
    armador.setupGlyf(glifos)
    for glifo in glifos.values():
        glifo.recalcBounds(armador.font["glyf"])
    armador.setupHorizontalMetrics({n: (avances[n], getattr(g, "xMin", 0)) for n, g in glifos.items()})
    arriba = max(getattr(g, "yMax", 0) for g in glifos.values())
    abajo = min(getattr(g, "yMin", 0) for g in glifos.values())
    armador.setupHorizontalHeader(ascent=arriba, descent=abajo)
    armador.setupNameTable({"familyName": NOMBRE, "styleName": "Regular", "fullName": NOMBRE,
                            "psName": "LetraDeMavi-Regular", "version": "1.000"})
    armador.setupOS2(sTypoAscender=arriba, sTypoDescender=abajo, usWinAscent=arriba, usWinDescent=-abajo,
                     fsType=0, sCapHeight=ALTO_DE_MAYUSCULA)
    armador.setupPost()
    armador.save(str(ruta))
    return Path(ruta)


def dibujar_muestra(ruta_de_la_fuente=RUTA_DE_LA_FUENTE, ruta=CARPETA / "muestraDeLaLetra.png"):
    renglones = ["Gaucho busca laburo!", "¡Hola! Soy un Omnibot 5402, ¿tenés trabajo?",
                 "El veloz murciélago hindú comía feliz cardillo y kiwi.", "La cigüeña tocaba el saxofón detrás del palenque.",
                 "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ", "abcdefghijklmnñopqrstuvwxyz ÁÉÍÓÚÜ",
                 "0123456789 .,:; ¿? ¡! - () \"' $ % & @ …"]
    imagen = Image.new("RGB", (1500, 110 * len(renglones) + 60), "#f4e2c4")
    lapiz = ImageDraw.Draw(imagen)
    fuente = ImageFont.truetype(str(ruta_de_la_fuente), 64)
    for numero, texto in enumerate(renglones):
        lapiz.text((50, 110 + numero * 110), texto, font=fuente, fill="#0b0f14", anchor="ls")
    imagen.save(ruta)
    return ruta


if __name__ == "__main__":
    print(armar_fuente(), dibujar_muestra(), sep="\n")
