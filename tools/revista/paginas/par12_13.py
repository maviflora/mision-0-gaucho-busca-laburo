"""Par 12-13 de la revista. Referencia: docs/revista/referencias/maquetas/paginas12-13_novedades_y_foto_aviso.png

- Página 12 (hoja izquierda): sección "NOVEDADES" con cintillo rojo, 4 columnas de la grilla (texto con
  capitular, foto central con epígrafe, texto), y un recuadro amarillo al pie con texto y foto.
- Página 13 (hoja derecha): foto superior a sangre con triángulo rojo y sello, titular sans negra
  (Anton) de dos líneas, dos columnas de texto con capitular negra, y dos logos al pie.

Cada función dibuja UNA hoja de 594 x 792 pt y no llama a showPage(). Todo es lorem ipsum y rótulos neutros.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda2 as aux

# --- Página 12 ---
BORDE_INFERIOR_DE_LAS_COLUMNAS = 550
RECUADRO_Y, RECUADRO_ALTO = 562, 176


def dibujar_pagina_12(lienzo) -> None:
    """Hoja izquierda: novedades con cintillo, columnas, foto con epígrafe y recuadro amarillo."""
    aux.fondo_de_papel(lienzo)
    columnas = rev.columnas_de_la_grilla(4, 12)
    margen_izquierdo = columnas[0][0]
    ancho_util = columnas[-1][0] + columnas[-1][1] - margen_izquierdo
    (x_a, ancho_columna), (x_b, _), (x_c, _), (x_d, _) = columnas

    rev.caja_de_texto(lienzo, "Novedades", margen_izquierdo, 36, ancho_util, "subtituloVersalitas", alineacion="centro")
    rev.cintillo_de_seccion(lienzo, "Sección de ejemplo", margen_izquierdo, 52, ancho_util, 14)

    # Columna A: regla roja, subtítulo y texto con capitular hasta el borde inferior.
    aux.regla_corta_roja(lienzo, x_a, 112)
    rev.caja_de_texto(lienzo, "Subtítulo de ejemplo", x_a, 122, ancho_columna, "subtituloDeNota")
    texto_a = aux.lorem_que_llena(ancho_columna, BORDE_INFERIOR_DE_LAS_COLUMNAS - 156, "cuerpoCapitular", lineas_de_menos=1)
    rev.caja_con_capitular(lienzo, texto_a, x_a, 156, ancho_columna)

    # Foto central (columnas B y C) con epígrafe.
    ancho_foto = columnas[2][0] + columnas[2][1] - x_b
    rev.placeholder_de_foto(lienzo, x_b, 80, ancho_foto, 298)
    rev.caja_de_texto(lienzo, "Epígrafe de la foto. " + aux.lorem_con_palabras(14), x_b, 384, ancho_foto, "epigrafe")

    # Bajo la foto: B con regla, subtítulo y capitular; C con texto.
    aux.regla_corta_roja(lienzo, x_b, 424)
    rev.caja_de_texto(lienzo, "Subtítulo de ejemplo", x_b, 434, ancho_columna, "subtituloDeNota")
    texto_b = aux.lorem_que_llena(ancho_columna, BORDE_INFERIOR_DE_LAS_COLUMNAS - 466, "cuerpoCapitular", lineas_de_menos=1)
    rev.caja_con_capitular(lienzo, texto_b, x_b, 466, ancho_columna)
    texto_c = aux.lorem_que_llena(ancho_columna, BORDE_INFERIOR_DE_LAS_COLUMNAS - 434, "cuerpo")
    rev.caja_de_texto(lienzo, texto_c, x_c, 434, ancho_columna, "cuerpo")

    # Columna D: un párrafo largo y la palabra "continúa" al pie.
    texto_d = aux.lorem_que_llena(ancho_columna, 440, "cuerpo")
    rev.caja_de_texto(lienzo, texto_d, x_d, 80, ancho_columna, "cuerpo")
    rev.caja_de_texto(lienzo, "continúa", x_d, 530, ancho_columna, aux.ESTILO_CONTINUA)

    _recuadro_amarillo(lienzo, margen_izquierdo, ancho_util)
    aux.pie_de_la_revista(lienzo, 12)


def _recuadro_amarillo(lienzo, x: float, ancho: float) -> None:
    """Recuadro al pie: título, dos columnas de texto (la primera con capitular) y una foto a la derecha."""
    rev.rectangulo(lienzo, x, RECUADRO_Y, ancho, RECUADRO_ALTO, relleno="solSuave", borde="gauchoTaller", grosor_borde=0.5)
    rev.caja_de_texto(lienzo, "Título del recuadro", x + 10, RECUADRO_Y + 10, ancho - 20, aux.ESTILO_TITULO_DE_RECUADRO)
    ancho_de_columna = 120
    alto_de_columna = 138
    texto_izquierdo = aux.lorem_que_llena(ancho_de_columna, alto_de_columna, "cuerpoCapitular", lineas_de_menos=1)
    rev.caja_con_capitular(lienzo, texto_izquierdo, x + 10, RECUADRO_Y + 32, ancho_de_columna)
    texto_derecho = aux.lorem_que_llena(ancho_de_columna, alto_de_columna, "cuerpo")
    rev.caja_de_texto(lienzo, texto_derecho, x + 10 + ancho_de_columna + 12, RECUADRO_Y + 32, ancho_de_columna, "cuerpo")
    x_de_la_foto = x + 10 + (ancho_de_columna + 12) * 2
    rev.placeholder_de_foto(lienzo, x_de_la_foto, RECUADRO_Y + 32, x + ancho - 10 - x_de_la_foto, 134)


# --- Página 13 ---
ALTO_DE_LA_FOTO_SUPERIOR = 275
LINEAS_DEL_TITULAR_DE_AVISO = ["TITULAR DE AVISO EN", "SANS NEGRA DE DOS LÍNEAS"]
Y_DE_LAS_COLUMNAS = 408


def dibujar_pagina_13(lienzo) -> None:
    """Hoja derecha: foto a sangre, titular de aviso, dos columnas de texto y dos logos."""
    aux.fondo_de_papel(lienzo)
    columnas = rev.columnas_de_la_grilla(2, 13)
    margen_izquierdo = columnas[0][0]
    ancho_util = columnas[-1][0] + columnas[-1][1] - margen_izquierdo

    rev.placeholder_de_foto(lienzo, 0, 0, 594, ALTO_DE_LA_FOTO_SUPERIOR)
    _triangulo_rojo_con_sello(lienzo)
    for numero_de_linea, linea in enumerate(LINEAS_DEL_TITULAR_DE_AVISO):
        rev.caja_de_texto(lienzo, linea, margen_izquierdo, 290 + numero_de_linea * 52, ancho_util, aux.ESTILO_TITULAR_DE_AVISO)

    # Dos columnas; cada una tiene tres párrafos (el primero con capitular negra).
    aux.parrafos_por_lineas(lienzo, [10, 6, 6], columnas[0][0], Y_DE_LAS_COLUMNAS, columnas[0][1],
                            con_capitular=True, estilo_de_la_capitular=aux.ESTILO_CAPITULAR_NEGRA)
    aux.parrafos_por_lineas(lienzo, [5, 9, 7], columnas[1][0], Y_DE_LAS_COLUMNAS, columnas[1][1],
                            con_capitular=True, estilo_de_la_capitular=aux.ESTILO_CAPITULAR_NEGRA)
    rev.caja_de_texto(lienzo, "Para más información, " + aux.lorem_con_palabras(9), margen_izquierdo, 664, ancho_util,
                      aux.ESTILO_NOTA_DE_AVISO)
    _dos_logos_al_pie(lienzo, margen_izquierdo, ancho_util)
    aux.pie_de_la_revista(lienzo, 13)


def _triangulo_rojo_con_sello(lienzo) -> None:
    """Triángulo rojo en la esquina superior derecha de la foto y un sello rectangular encima."""
    aux.triangulo(lienzo, (374, 0), (594, 0), (594, 100), "gauchoRojoOjos")
    rev.rectangulo(lienzo, 496, 8, 52, 40, relleno="solSuave", borde="gauchoTaller", grosor_borde=0.5)
    rev.caja_de_texto(lienzo, "Sello", 496, 24, 52, aux.ESTILO_TEXTO_CENTRADO_CHICO)


def _dos_logos_al_pie(lienzo, x: float, ancho: float) -> None:
    """Un logo a cada lado y, en el medio, un texto destacado del evento."""
    ancho_de_logo = 150
    rev.placeholder_de_foto(lienzo, x, 684, ancho_de_logo, 46, "LOGO")
    rev.placeholder_de_foto(lienzo, x + ancho - ancho_de_logo, 684, ancho_de_logo, 46, "LOGO")
    espacio_central = ancho - 2 * ancho_de_logo - 24
    rev.caja_de_texto(lienzo, "Texto destacado del evento", x + ancho_de_logo + 12, 694, espacio_central,
                      aux.ESTILO_TEXTO_DEL_EVENTO)
