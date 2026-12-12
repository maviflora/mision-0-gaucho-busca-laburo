"""Arma la plantilla A4 donde se escribe la letra a mano para convertirla en fuente.

    .venv-revista\\Scripts\\python -m tools.fuente.armarPlantillaDeLetra

Escribe docs/fuente/plantillaDeLetra.pdf. Las guías van en celeste claro para poder borrarlas por color
al procesar el escaneo; los cuatro cuadrados negros de las esquinas sirven para enderezar una foto.
"""
from pathlib import Path

from reportlab.lib.colors import Color
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

RUTA_DE_LA_PLANTILLA = Path(__file__).resolve().parent.parent.parent / "docs" / "fuente" / "plantillaDeLetra.pdf"

# Un texto por hoja, en el orden en que aparecen las casillas
PAGINAS = [
    "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ",
    "abcdefghijklmnñopqrstuvwxyz",
    "0123456789.,:;¿?¡!-()\"'$%&@…´¨",
]
TITULOS = ["Mayúsculas", "Minúsculas", "Números, signos, tilde y diéresis"]

COLUMNAS, FILAS = 5, 6
ANCHO_DE_CASILLA, ALTO_DE_CASILLA = 100, 112
MARGEN_IZQUIERDO = (A4[0] - COLUMNAS * ANCHO_DE_CASILLA) / 2
BORDE_SUPERIOR_DE_LA_GRILLA = A4[1] - 100
LADO_DE_MARCA = 16
CELESTE = Color(0.62, 0.82, 0.95)
GRIS_DE_ROTULO = Color(0.45, 0.45, 0.45)

# Alturas de las guías, medidas desde la base de la casilla
ALTURA_DE_DESCENDENTE = 12   # hasta dónde bajan g, j, p, q, y
ALTURA_DE_BASE = 34          # renglón donde apoyan las letras
ALTURA_DE_MINUSCULA = 62     # tope de a, e, o...
ALTURA_DE_MAYUSCULA = 88     # tope de mayúsculas y de b, d, l...


def _dibujar_casilla(lienzo, caracter, izquierda, abajo):
    lienzo.setStrokeColor(CELESTE)
    lienzo.setLineWidth(0.8)
    lienzo.rect(izquierda, abajo, ANCHO_DE_CASILLA, ALTO_DE_CASILLA, stroke=1, fill=0)
    for altura, guiones, grosor in [(ALTURA_DE_DESCENDENTE, (1, 3), 0.6), (ALTURA_DE_BASE, (), 1.4),
                                    (ALTURA_DE_MINUSCULA, (3, 3), 0.6), (ALTURA_DE_MAYUSCULA, (), 0.6)]:
        lienzo.setDash(*guiones) if guiones else lienzo.setDash()
        lienzo.setLineWidth(grosor)
        lienzo.line(izquierda, abajo + altura, izquierda + ANCHO_DE_CASILLA, abajo + altura)
    lienzo.setDash()
    lienzo.setFillColor(GRIS_DE_ROTULO)
    lienzo.setFont("Helvetica", 11)
    lienzo.drawString(izquierda + 5, abajo + ALTO_DE_CASILLA - 13, caracter)  # modelo, arriba de la zona de escritura


def _dibujar_marcas_de_esquina(lienzo):
    lienzo.setFillColorRGB(0, 0, 0)
    for izquierda in (22, A4[0] - 22 - LADO_DE_MARCA):
        for abajo in (22, A4[1] - 22 - LADO_DE_MARCA):
            lienzo.rect(izquierda, abajo, LADO_DE_MARCA, LADO_DE_MARCA, stroke=0, fill=1)


def armar_plantilla(ruta=RUTA_DE_LA_PLANTILLA):
    ruta = Path(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    lienzo = canvas.Canvas(str(ruta), pagesize=A4)
    for numero, (caracteres, titulo) in enumerate(zip(PAGINAS, TITULOS), start=1):
        _dibujar_marcas_de_esquina(lienzo)
        lienzo.setFont("Helvetica-Bold", 14)
        lienzo.drawString(MARGEN_IZQUIERDO, A4[1] - 55, f"Hoja {numero} de {len(PAGINAS)}: {titulo}")
        lienzo.setFont("Helvetica", 9)
        lienzo.drawString(MARGEN_IZQUIERDO, A4[1] - 72,
                          "Marcador negro de punta media. Apoyá en la línea gruesa y no toques los bordes de la casilla.")
        for posicion, caracter in enumerate(caracteres):
            fila, columna = divmod(posicion, COLUMNAS)
            _dibujar_casilla(lienzo, caracter, MARGEN_IZQUIERDO + columna * ANCHO_DE_CASILLA,
                             BORDE_SUPERIOR_DE_LA_GRILLA - (fila + 1) * ALTO_DE_CASILLA)
        lienzo.showPage()
    lienzo.save()
    return ruta


if __name__ == "__main__":
    print(armar_plantilla())
