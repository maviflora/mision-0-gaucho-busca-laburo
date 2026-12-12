"""Páginas 6-7: titular serif enorme que cruza el par y 4 columnas de texto.
Referencia: docs/revista/referencias/maquetas/paginas06-07_titular_doble_y_columnas.png

El titular (didona apretada, 2 líneas) cruza las dos hojas: cada hoja dibuja el titular completo recortado por
la hoja. Debajo van 4 columnas de texto (una angosta a la izquierda de la foto y tres a la derecha), una foto
central grande, subtítulos en versalitas, una foto chica con epígrafe y un recuadro de cupón.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda1 as aux

Y_DEL_TITULAR = 34
# 3 pt menos: la caja de la última letra de Playfair sobresale un poco de su avance, y así el borde derecho queda en 36 pt.
ANCHO_DEL_PAR_ENTRE_MARGENES = 2 * 594 - 2 * 36 - 3
LINEAS_DEL_TITULAR = [("Titular de ejemplo para la revista, que", 0), ("cruza las dos páginas del par.", 230)]
Y_DE_LAS_COLUMNAS = 190
LIMITE_INFERIOR = 735


def _titular_del_par(lienzo, es_hoja_izquierda: bool) -> None:
    aux.dibujar_titular_que_cruza_el_par(
        lienzo, LINEAS_DEL_TITULAR, es_hoja_izquierda, Y_DEL_TITULAR, aux.ESTILO_TITULAR_DEL_PAR_6_7,
        ANCHO_DEL_PAR_ENTRE_MARGENES)


def dibujar_pagina_06(lienzo) -> None:
    """Hoja izquierda: titular, columna 1 de texto y foto central grande."""
    rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCremaTomy")
    _titular_del_par(lienzo, es_hoja_izquierda=True)
    # Columna 1 (angosta): texto, subtítulo en versalitas y más texto.
    ancho_de_la_columna = 150
    alto_del_primer_texto = rev.columnas_de_texto(lienzo, [rev.lorem(75)], 36, Y_DE_LAS_COLUMNAS, ancho_de_la_columna, 1, "cuerpo")[0]
    y_del_subtitulo = Y_DE_LAS_COLUMNAS + alto_del_primer_texto + 8
    rev.caja_de_texto(lienzo, "Subtítulo en versalitas de ejemplo", 36, y_del_subtitulo, ancho_de_la_columna, "subtituloVersalitas")
    rev.columnas_de_texto(lienzo, [rev.lorem(135)], 36, y_del_subtitulo + 24, ancho_de_la_columna, 1, "cuerpo")
    # Foto central grande que se apoya sobre el centro de la hoja.
    rev.placeholder_de_foto(lienzo, 204, 200, 342, 470, "FOTO CENTRAL")
    rev.caja_de_texto(lienzo, "Epígrafe de la foto. Autor", 204, 676, 342, "epigrafe")
    # Letra legal al pie.
    rev.columnas_de_texto(lienzo, [rev.lorem(45)], 204, 706, 342, 1, "textoLegal")
    aux.pie_de_pagina(lienzo, 6)


def dibujar_pagina_07(lienzo) -> None:
    """Hoja derecha: titular (segunda mitad), 3 columnas de texto, foto chica, cupón y cierre."""
    rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCremaTomy")
    _titular_del_par(lienzo, es_hoja_izquierda=False)
    primera, segunda, tercera = 48, 236, 424
    ancho_amplio, ancho_angosto = 176, 134
    # Columna 2 (texto continuo).
    rev.columnas_de_texto(lienzo, [rev.lorem(95), rev.lorem(55)], primera, Y_DE_LAS_COLUMNAS, ancho_amplio, 1, "cuerpo")
    # Columna 3 con subtítulo en versalitas bajo regla corta.
    rev.regla(lienzo, segunda, Y_DE_LAS_COLUMNAS + 2, segunda + 40, Y_DE_LAS_COLUMNAS + 2, "gauchoRojoOjos", 1.5)
    rev.caja_de_texto(lienzo, "Otro subtítulo en versalitas", segunda, Y_DE_LAS_COLUMNAS + 10, ancho_amplio, "subtituloVersalitas")
    rev.columnas_de_texto(lienzo, [rev.lorem(110)], segunda, Y_DE_LAS_COLUMNAS + 34, ancho_amplio, 1, "cuerpo")
    # Columna 4 (angosta): foto chica con epígrafe y texto debajo.
    rev.placeholder_de_foto(lienzo, tercera, Y_DE_LAS_COLUMNAS, ancho_angosto, 88, "FOTO")
    rev.caja_de_texto(lienzo, "Epígrafe de la foto chica", tercera, Y_DE_LAS_COLUMNAS + 94, ancho_angosto, "epigrafe")
    rev.columnas_de_texto(lienzo, [rev.lorem(70)], tercera, Y_DE_LAS_COLUMNAS + 120, ancho_angosto, 1, "cuerpo")
    # Recuadro de cupón (caja amarilla con borde) y sus renglones para completar.
    rev.rectangulo(lienzo, segunda, 496, 322, 130, relleno="solSuave", borde="gauchoTaller", grosor_borde=0.8)
    rev.caja_de_texto(lienzo, "Cupón de ejemplo: completá tus datos y enviálo.", segunda + 10, 506, 302, aux.ESTILO_SUBTITULO_DE_AVISO)
    for numero_de_renglon, rotulo in enumerate(["Nombre", "Cargo", "Empresa", "Dirección"]):
        y_del_renglon = 540 + numero_de_renglon * 20
        rev.caja_de_texto(lienzo, rotulo, segunda + 10, y_del_renglon, 60, aux.ESTILO_CELDA_DE_TABLA)
        rev.regla(lienzo, segunda + 52, y_del_renglon + 8, segunda + 312, y_del_renglon + 8, "gauchoTaller", 0.5)
    # Cierre: frase destacada, foto chica y sello.
    rev.caja_de_texto(lienzo, "¿Cómo lo hacés vos?", 330, 644, 228, aux.ESTILO_DESTACADO_ITALICO)
    rev.placeholder_de_foto(lienzo, 236, 640, 80, 70, "FOTO")
    rev.caja_de_texto(lienzo, "Frase de cierre.", 330, 676, 228, "subtituloDeNota")
    rev.rectangulo(lienzo, 330, 708, 90, 18, relleno="gauchoTaller")
    rev.caja_de_texto(lienzo, "MARCA", 330, 713, 90, aux.ESTILO_MARCA_EN_NEGRO, alineacion="centro")
    rev.columnas_de_texto(lienzo, [rev.lorem(40)], 48, 644, 176, 1, "textoLegal")
    aux.pie_de_pagina(lienzo, 7)
