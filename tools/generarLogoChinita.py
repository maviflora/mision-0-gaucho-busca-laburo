"""Dibuja los logos de la chinita (Omnibot 2000) con Pillow.

Los maestros usan coordenadas enteras en una grilla de 32 x 32.
Cada favicon tiene su propia grilla. La hoja usa los maestros ampliados
a 512 x 512 con vecino más cercano, sobre crema TOMY y negro taller.
"""
from pathlib import Path

from PIL import Image, ImageDraw


DESTINO = Path(__file__).resolve().parents[1] / "docs" / "logo" / "chinita"
COLORES = {
    ".": (0, 0, 0, 0),
    "#": "#0B0F14", "N": "#0A2B46", "B": "#133A51",
    "C": "#F4E2C4", "P": "#E8C69D", "T": "#B89572",
    "A": "#EAA540", "O": "#F28409", "R": "#F3462E",
    "g": "#696B6F", "G": "#A3A29A",
}

# Un carácter por píxel. Las franjas del cuello y la casetera se
# simplifican a líneas, con espacio entre los ojos y las dos ruedas.
FAVICONS = {
    "frente": """
...##########...
..#CCCCCCCCPP#..
.#C##AA##AA##P#.
.#PNNOONNOONNP#.
..#PPPPPPPPPP#..
....#GggggG#....
...##CPPPPC##...
..#P#C#BB#P#P#..
.#C##C#gR#P##P#.
.#P##C#GG#P##P#.
.#g##CPPPPP##g#.
.#G##CCCCCC##G#.
..##CCCCCCCC##..
..#CPPPPPPPPN#..
..#BBBBBBBBBB#..
...##g####g##...
""",
    "saludo": """
..##########....
.#CCCCCCCCPP#.#.
#C##AA##AA##P#G#
#PNNOONNOONNP#g#
.#PPPPPPPPPP#GG#
...#GggggG#.#G#.
..##CPPPPC###g#.
.#P#C#BB#P#GG#..
#C##C#gR#P###...
#P##C#GG#P#.....
#g##CPPPPP#.....
#G##CCCCCC##....
.##CCCCCCCC##...
.#CPPPPPPPPN#...
.#BBBBBBBBBB#...
..##g####g##....
""",
    "caminando": """
...##########...
..#CCCCCCCCPP#..
.#C##AA##AA##P#.
.#PNNOONNOONNP#.
..#PPPPPPPPPP#..
....#GggggG#....
...##CPPPPC##...
..#P#C#BB#P#P#..
.#C##C#gR#P##G#.
#gP##C#GG#P####.
#GG##CPPPPP#....
.###CCCCCCC##...
..#CCCCCCCCCP#..
..#BBBBBBBBBB#..
...##g####GG##..
.........####...
""",
}


def dibujar_maestro(postura):
    """Traza piezas con contorno de un píxel y sombras de plástico."""
    imagen = Image.new("RGBA", (32, 32))
    dibujo = ImageDraw.Draw(imagen)
    desplazamiento = -2 if postura == "saludo" else 0

    def poligono(puntos, color, borde=None):
        dibujo.polygon(
            [(x + desplazamiento, y) for x, y in puntos],
            fill=COLORES[color], outline=COLORES[borde] if borde else None,
        )

    def rectangulo(x1, y1, x2, y2, color, borde=None):
        dibujo.rectangle(
            (x1 + desplazamiento, y1, x2 + desplazamiento, y2),
            fill=COLORES[color], outline=COLORES[borde] if borde else None,
        )

    # Hombros curvos sobre brazos largos. Las pinzas quedan detrás del torso.
    for lado in ("izquierdo", "derecho"):
        if postura == "saludo" and lado == "derecho":
            continue
        espejo = lado == "derecho"
        altura = 0
        if postura == "caminando":
            altura = -2 if espejo else 1
        brazo = [(4, 13), (7, 12), (9, 15), (8, 20), (7, 23),
                 (3, 23), (2, 21), (2, 16)]
        poligono([(31 - x if espejo else x, y + altura) for x, y in brazo],
                 "P", "#")
        brillo = [(4, 15), (5, 14), (5, 20), (4, 21), (3, 20), (3, 16)]
        poligono([(31 - x if espejo else x, y + altura) for x, y in brillo], "C")
        pinza = [(2, 21), (6, 21), (7, 23), (7, 26), (5, 26),
                 (5, 24), (4, 24), (4, 26), (1, 26), (1, 23)]
        alcance = -1 if postura == "caminando" and not espejo else 0
        poligono([(31 - x if espejo else x + alcance, y + altura)
                  for x, y in pinza], "g", "#")
        x_pinza = 27 if espejo else 2 + alcance
        rectangulo(x_pinza, 23 + altura, x_pinza + 2, 23 + altura, "G")

    if postura == "saludo":
        poligono([(22, 15), (25, 13), (27, 13), (28, 11), (28, 8),
                  (32, 8), (32, 13), (30, 17), (26, 20), (23, 19)], "P", "#")
        poligono([(25, 15), (28, 14), (30, 11), (31, 11),
                  (30, 14), (28, 16), (25, 17)], "C")
        poligono([(28, 3), (30, 3), (30, 6), (31, 6), (31, 2),
                  (33, 2), (33, 8), (32, 10), (29, 10), (27, 8),
                  (27, 5)], "g", "#")
        rectangulo(28, 5, 29, 7, "G")
        rectangulo(32, 3, 32, 6, "G")
        rectangulo(29, 8, 31, 8, "G")

    # Ruedas y base alta en cuña, con franja azul sobre el borde inferior.
    caminando = postura == "caminando"
    rectangulo(5, 27, 10, 29 if caminando else 31, "g", "#")
    rectangulo(21, 27, 27 if caminando else 26, 31, "g", "#")
    if not caminando:
        rectangulo(6, 30, 9, 30, "G")
    rectangulo(22, 30, 26 if caminando else 25, 30, "G")
    poligono([(7, 23), (24, 23), (27, 25), (28, 28), (27, 29),
              (4, 29), (3, 28), (4, 25)], "P", "#")
    poligono([(7, 24), (24, 24), (26, 25), (5, 25)], "C")
    rectangulo(5, 26, 26, 26, "T")
    rectangulo(4, 28, 27, 28, "N")
    rectangulo(6, 28, 25, 28, "B")

    # Torso con panel de control, casetera y teclas.
    poligono([(11, 11), (20, 11), (24, 14), (24, 22),
              (22, 24), (9, 24), (7, 22), (7, 14)], "P", "#")
    poligono([(11, 12), (20, 12), (23, 14), (8, 14)], "C")
    rectangulo(8, 15, 9, 21, "C")
    rectangulo(22, 15, 23, 22, "T")
    rectangulo(10, 15, 21, 21, "N", "#")
    rectangulo(11, 16, 16, 16, "B")
    rectangulo(18, 16, 20, 16, "G")
    rectangulo(20, 17, 20, 17, "R")
    rectangulo(12, 18, 19, 18, "g")
    for x in (12, 14, 16, 18, 20):
        rectangulo(x, 20, x, 20, "G")
    rectangulo(10, 22, 21, 22, "T")

    # El cuello queda visible entre el visor y el bisel del torso.
    rectangulo(11, 8, 20, 12, "g", "#")
    for y in (10, 12):
        rectangulo(12, y, 19, y, "G")
    rectangulo(12, 11, 19, 11, "#")

    # Visor ovalado, sin cámara ni cables. Dos ojos con reflejos ámbar.
    poligono([(8, 1), (23, 1), (26, 2), (27, 4), (27, 7),
              (25, 9), (22, 10), (9, 10), (6, 9), (4, 7),
              (4, 4), (5, 2)], "C", "#")
    poligono([(5, 6), (9, 8), (22, 8), (26, 6), (26, 7),
              (24, 9), (7, 9), (5, 7)], "P")
    poligono([(8, 3), (23, 3), (25, 4), (25, 6), (23, 8),
              (8, 8), (6, 6), (6, 4)], "N", "#")
    for x in (11, 20):
        poligono([(x - 1, 4), (x + 1, 4), (x + 2, 5), (x + 2, 6),
                  (x + 1, 7), (x - 1, 7), (x - 2, 6), (x - 2, 5)], "O")
        rectangulo(x - 1, 4, x + 1, 5, "A")

    return imagen


def dibujar_favicon(grilla):
    filas = grilla.strip().splitlines()
    if len(filas) != 16 or any(len(fila) != 16 for fila in filas):
        raise ValueError("La grilla del favicon debe medir 16 x 16")

    imagen = Image.new("RGBA", (16, 16))
    dibujo = ImageDraw.Draw(imagen)
    for y, fila in enumerate(filas):
        for x, simbolo in enumerate(fila):
            dibujo.point((x, y), fill=COLORES[simbolo])
    return imagen


def generar_logos():
    DESTINO.mkdir(parents=True, exist_ok=True)
    lado = 512
    hoja = Image.new("RGBA", (3 * lado, 2 * lado), COLORES["C"])
    hoja.paste(COLORES["#"], (0, lado, hoja.width, hoja.height))

    for numero, (postura, grilla) in enumerate(FAVICONS.items(), start=1):
        prefijo = f"opcion{numero}_{postura}"
        maestro = dibujar_maestro(postura)
        ampliacion = maestro.resize((lado, lado), Image.Resampling.NEAREST)
        dibujar_favicon(grilla).save(DESTINO / f"{prefijo}_16.png")
        maestro.save(DESTINO / f"{prefijo}_32.png")
        ampliacion.save(DESTINO / f"{prefijo}_512.png")
        x = (numero - 1) * lado
        hoja.alpha_composite(ampliacion, (x, 0))
        hoja.alpha_composite(ampliacion, (x, lado))

    hoja.save(DESTINO / "hojaDeOpciones.png")


if __name__ == "__main__":
    generar_logos()
