"""Arma los sprites del easter egg del encuentro (la chinita y Gaucho) a partir de los logos oficiales.

Gaucho sale de docs/logo/opcion2_sombrero_32.png (con su sombrero) y la chinita de docs/logo/chinita/opcion1_frente_32.png.
Cada personaje tiene 5 poses de 32 x 32 (camina1, camina2, frente, saluda1, saluda2). Lo que cambia de una pose a otra:
  - frente: el logo tal cual.
  - saluda1 / saluda2: se pasa a la pose "saludo" del logo (pinza arriba); el segundo cuadro mueve la pinza para que se vea el vaivén.
  - camina1 / camina2: los brazos se balancean (uno sube y el otro baja), el cuerpo rebota y las ruedas se alternan.
El resultado se escribe en src/scripts/spritesDelEncuentro.js. Se regenera con: python tools/generarSpritesDelEncuentro.py
"""
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
DESTINO = RAIZ / "src" / "scripts" / "spritesDelEncuentro.js"

# Misma tabla de letras que tools/generarLogoGaucho.py (así los mapas se leen igual que los de los logos).
LETRA_DE_CADA_COLOR = {
    "#0B0F14": "#", "#0A2B46": "N", "#133A51": "B", "#F4E2C4": "C", "#E8C69D": "P", "#B89572": "T",
    "#F3462E": "R", "#FF6A55": "L", "#9C2B24": "D", "#EAA540": "A", "#F28409": "F", "#74ACDF": "S",
    "#523823": "M", "#9C6D3C": "H", "#696B6F": "g", "#A3A29A": "G", "#678D78": "v",
}
LADO = 32


def leer_mapa(ruta):
    """Lee un PNG de 32 x 32 y lo convierte en una lista de filas de letras ('.' = transparente)."""
    imagen = Image.open(ruta).convert("RGBA")
    assert imagen.size == (LADO, LADO), f"{ruta} no mide {LADO} x {LADO}"
    filas = []
    for y in range(LADO):
        fila = ""
        for x in range(LADO):
            rojo, verde, azul, alfa = imagen.getpixel((x, y))
            fila += "." if alfa == 0 else LETRA_DE_CADA_COLOR["#%02X%02X%02X" % (rojo, verde, azul)]
        filas.append(fila)
    return filas


def diferencias(frente, otra):
    """Devuelve {(x, y): letra} con los píxeles que `otra` cambia respecto de `frente`."""
    return {(x, y): otra[y][x] for y in range(LADO) for x in range(LADO) if otra[y][x] != frente[y][x]}


def aplicar(base, cambios, mover_x=0, mover_y=0):
    """Pinta `cambios` sobre una copia de `base`, corridos `mover_x` / `mover_y` píxeles. Lo que cambia a '.' borra."""
    filas = [list(fila) for fila in base]
    for (x, y), letra in cambios.items():
        nuevo_x, nuevo_y = x + mover_x, y + mover_y
        if 0 <= nuevo_x < LADO and 0 <= nuevo_y < LADO:
            filas[nuevo_y][nuevo_x] = letra
    return ["".join(fila) for fila in filas]


def mover_region(mapa, desde_x, hasta_x, desde_y, hasta_y, mover_y, mover_x=0):
    """Mueve un rectángulo (por ejemplo un brazo) y deja transparente lo que desocupa."""
    filas = [list(fila) for fila in mapa]
    region = {(x, y): mapa[y][x] for y in range(desde_y, hasta_y) for x in range(desde_x, hasta_x)}
    for (x, y) in region:
        filas[y][x] = "."
    for (x, y), letra in region.items():
        if letra != "." and 0 <= y + mover_y < LADO and 0 <= x + mover_x < LADO:
            filas[y + mover_y][x + mover_x] = letra
    return ["".join(fila) for fila in filas]


def subir_cuerpo(mapa, pixeles):
    """Todo el dibujo sube `pixeles` (rebote del paso); la fila de abajo queda vacía."""
    return mapa[pixeles:] + ["." * LADO] * pixeles


def espejar(mapa):
    return [fila[::-1] for fila in mapa]


def rueda_adelantada(mapa, lado):
    """Alterna las ruedas: la del lado `lado` ('izq' o 'der') se corre un píxel hacia afuera en la última fila."""
    filas = [list(fila) for fila in mapa]
    ultima = max(y for y in range(LADO) if any(c != "." for c in filas[y]))
    columnas = [x for x in range(LADO) if filas[ultima][x] != "."]
    if not columnas:
        return mapa
    mitad = LADO // 2
    elegidas = [x for x in columnas if (x < mitad) == (lado == "izq")]
    for x in elegidas:
        letra = filas[ultima][x]
        filas[ultima][x] = "."
        destino = x - 1 if lado == "izq" else x + 1
        if 0 <= destino < LADO:
            filas[ultima][destino] = letra
    return ["".join(fila) for fila in filas]


def poses_de_gaucho():
    frente = leer_mapa(RAIZ / "docs" / "logo" / "opcion2_sombrero_32.png")
    # La pinza levantada sale de la pose "saludo" del logo (sin sombrero) comparada con el frente sin sombrero.
    frente_sin_sombrero = leer_mapa(RAIZ / "docs" / "logo" / "opcion1_frente_32.png")
    saludo_sin_sombrero = leer_mapa(RAIZ / "docs" / "logo" / "opcion3_saludo_32.png")
    # En el logo de saludo todo el cuerpo se corre un poco: de ahí solo se toma el brazo derecho (esquina de arriba a la derecha).
    pinza_arriba = {(x, y): letra for (x, y), letra in diferencias(frente_sin_sombrero, saludo_sin_sombrero).items() if x >= 26 and y <= 19}
    saluda1 = aplicar(frente, pinza_arriba)
    saluda2 = mover_region(saluda1, 26, 32, 0, 9, 0, mover_x=-1)  # segundo cuadro: la mano se inclina hacia adentro
    camina1 = rueda_adelantada(mover_region(mover_region(frente, 0, 5, 7, 20, 1), 27, 32, 7, 20, -1), "izq")
    camina2 = rueda_adelantada(subir_cuerpo(mover_region(mover_region(frente, 0, 5, 7, 20, -1), 27, 32, 7, 20, 1), 1), "der")
    return {"camina1": camina1, "camina2": camina2, "frente": frente, "saluda1": saluda1, "saluda2": saluda2}


def poses_de_la_chinita():
    carpeta = RAIZ / "docs" / "logo" / "chinita"
    frente = leer_mapa(carpeta / "opcion1_frente_32.png")
    saludo = leer_mapa(carpeta / "opcion2_saludo_32.png")
    caminando = leer_mapa(carpeta / "opcion3_caminando_32.png")
    pinza_arriba = diferencias(frente, saludo)
    saluda2 = mover_region(saludo, 26, 32, 0, 9, 0, mover_x=-1)  # segundo cuadro: la mano se inclina hacia adentro
    return {
        "camina1": caminando,
        "camina2": subir_cuerpo(espejar(caminando), 1),  # el otro paso: mismo dibujo espejado y un píxel más arriba
        "frente": frente,
        "saluda1": saludo,
        "saluda2": saluda2,
    }


def paleta_usada(poses):
    """Solo las letras que aparecen en las poses, con su color."""
    letras = {letra for mapa in poses.values() for fila in mapa for letra in fila if letra != "."}
    color_de = {letra: color for color, letra in LETRA_DE_CADA_COLOR.items()}
    return {letra: color_de[letra] for letra in sorted(letras)}


def como_js(nombre_del_personaje, poses):
    paleta = paleta_usada(poses)
    lineas = [f"  {nombre_del_personaje}: {{", "    paleta: {"]
    lineas += [f"      '{letra}': '{color}'," for letra, color in paleta.items()]
    lineas += ["    },", "    poses: {"]
    for nombre_de_pose in ("camina1", "camina2", "frente", "saluda1", "saluda2"):
        lineas.append(f"      {nombre_de_pose}: [")
        lineas += [f"        '{fila}'," for fila in poses[nombre_de_pose]]
        lineas.append("      ],")
    lineas += ["    },", "  },"]
    return "\n".join(lineas)


def main():
    cabecera = (
        "// Sprites del easter egg del encuentro (la chinita y Gaucho), de 32 x 32 píxeles.\n"
        "// ARCHIVO GENERADO por tools/generarSpritesDelEncuentro.py a partir de los logos oficiales de docs/logo/. No se edita a mano.\n"
        "// Cada letra es un píxel (el color lo dice la paleta del personaje) y '.' es transparente.\n"
        "// Poses: camina1 y camina2 (paso), frente (parado) y saluda1 y saluda2 (pinza levantada, dos cuadros).\n\n"
        "export const SPRITES_GENERADOS = {\n"
    )
    cuerpo = como_js("chinita", poses_de_la_chinita()) + "\n" + como_js("gaucho", poses_de_gaucho()) + "\n"
    DESTINO.write_text(cabecera + cuerpo + "};\n", encoding="utf-8")
    print(f"Escribí {DESTINO}")


if __name__ == "__main__":
    main()
