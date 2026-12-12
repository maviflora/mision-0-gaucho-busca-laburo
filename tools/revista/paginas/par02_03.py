"""Páginas 2-3: el índice ("Sumario"). Referencia: docs/revista/referencias/maquetas/paginas02-03_indice.png

Hoja izquierda (2): regla fina arriba, foto arriba a la derecha con epígrafe, "Sumario" gigante en cursiva,
regla roja gruesa y 2 columnas de entradas. Hoja derecha (3): dos fotos arriba, marca y fecha arriba a la
derecha, regla roja que continúa la de la izquierda y 2 columnas (la segunda cierra con letra chica).
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda1 as aux

Y_DE_LA_REGLA_ROJA = 282
Y_INICIAL_DE_LAS_COLUMNAS = 298
LIMITE_INFERIOR_DEL_CONTENIDO = 745


def _bajada(cantidad_de_palabras: int = 14) -> str:
    return rev.lorem(cantidad_de_palabras)


def dibujar_pagina_02(lienzo) -> None:
    """Hoja izquierda del índice (página 2)."""
    rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCremaTomy")
    # Regla fina arriba a la izquierda (la de la referencia) y foto arriba a la derecha sangrando por arriba.
    rev.regla(lienzo, 36, 52, 240, 52, "gauchoTaller", 0.75)
    rev.placeholder_de_foto(lienzo, 330, 0, 216, 262, "FOTO")
    rev.caja_de_texto(lienzo, "Epígrafe de la foto / 118", 330, 268, 216, "epigrafe", alineacion="derecha")
    # Título gigante y regla roja que cruza la hoja hasta el borde.
    rev.caja_de_texto(lienzo, "Sumario", 36, 205, 400, "titularIndice")
    rev.regla(lienzo, 36, Y_DE_LA_REGLA_ROJA, 594, Y_DE_LA_REGLA_ROJA, "gauchoRojoOjos", 2.2)

    primera_columna, segunda_columna = rev.columnas_de_la_grilla(2, 2)
    fin_de_la_primera = aux.lista_de_indice(lienzo, primera_columna[0], Y_INICIAL_DE_LAS_COLUMNAS, primera_columna[1], [
        ("seccion", "65", "Sección de ejemplo"),
        ("simple", "67", "Título corto"),
        ("simple", "89", "Otro título corto"),
        ("subtitulo", "Primeras impresiones"),
        ("entrada", "103", "Título de la entrada", "Autor", _bajada(12)),
        ("entrada", "113", "Otro título de ejemplo", "Autor", _bajada(16)),
        ("subtitulo", "Reseñas"),
        ("entrada", "118", "Título de una reseña", "Autor", _bajada(14)),
    ])
    # Foto de producto en la columna izquierda y última entrada debajo.
    rev.placeholder_de_foto(lienzo, primera_columna[0] + 70, fin_de_la_primera + 6, 175, 92, "FOTO")
    aux.lista_de_indice(lienzo, primera_columna[0], fin_de_la_primera + 106, primera_columna[1], [
        ("entrada", "131", "Título final de la columna", "Autor", _bajada(12)),
    ])
    aux.lista_de_indice(lienzo, segunda_columna[0], Y_INICIAL_DE_LAS_COLUMNAS, segunda_columna[1], [
        ("entrada", "137", "Título de la entrada", "Autor", _bajada(10)),
        ("entrada", "144", "Título de ejemplo más largo para la entrada", "Autor", _bajada(14)),
        ("entrada", "150", "Título de ejemplo", "Autor", _bajada(14)),
        ("entrada", "163", "Título de entrada con dos líneas de largo", "Autor", _bajada(14)),
        ("entrada", "168", "Título de la entrada", "Autor", _bajada(14)),
        ("entrada", "181", "Título de ejemplo", "Autor", _bajada(18)),
        ("simple", "189", "Título corto"),
        ("subtitulo", "Columnas"),
        ("entrada", "193", "Título de la columna", "Autor", _bajada(14)),
        ("entrada", "211", "Título de la última entrada", "Autor", _bajada(10)),
    ])
    rev.caja_de_texto(lienzo, "Ilustración de tapa: Autor", 330, 758, 216, "epigrafe", alineacion="derecha")
    aux.pie_de_pagina(lienzo, 2)


def dibujar_pagina_03(lienzo) -> None:
    """Hoja derecha del índice (página 3)."""
    rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCremaTomy")
    # Dos fotos verticales arriba y sus epígrafes.
    rev.placeholder_de_foto(lienzo, 24, 18, 164, 242, "FOTO")
    rev.placeholder_de_foto(lienzo, 200, 18, 164, 242, "FOTO")
    rev.caja_de_texto(lienzo, "Epígrafe / 217", 24, 266, 164, "epigrafe", alineacion="derecha")
    rev.caja_de_texto(lienzo, "Epígrafe / 261", 200, 266, 164, "epigrafe", alineacion="derecha")
    # Marca y datos de la edición arriba a la derecha.
    rev.rectangulo(lienzo, 478, 24, 80, 24, relleno="gauchoTaller")
    rev.caja_de_texto(lienzo, "GAUCHO", 478, 31, 80, aux.ESTILO_MARCA_EN_NEGRO, alineacion="centro")
    for numero_de_renglon, renglon in enumerate(["AGOSTO 1984", "VOLUMEN 1", "NÚMERO 1"]):
        rev.caja_de_texto(lienzo, renglon, 398, 56 + numero_de_renglon * 10, 160, aux.ESTILO_NUMERO_DE_FECHA)
    # Regla roja que continúa la de la hoja izquierda (empalma en el borde).
    rev.regla(lienzo, 0, Y_DE_LA_REGLA_ROJA, 558, Y_DE_LA_REGLA_ROJA, "gauchoRojoOjos", 2.2)

    primera_columna, segunda_columna = rev.columnas_de_la_grilla(2, 3)
    aux.lista_de_indice(lienzo, primera_columna[0], Y_INICIAL_DE_LAS_COLUMNAS, primera_columna[1], [
        ("seccion", "217", "En profundidad: tema de ejemplo"),
        ("simple", "218", "Introducción"),
        ("entrada", "219", "Título de la nota principal", "Autor", _bajada(18)),
        ("entrada", "227", "Título de ejemplo de la nota", "Autor", _bajada(16)),
        ("entrada", "237", "Título de la nota con dos líneas", "Autor y Autora", _bajada(18)),
        ("entrada", "249", "Título de ejemplo", "Autor", _bajada(20)),
        ("simple", "256", "Guía de recursos"),
        ("seccion", "261", "Notas"),
        ("entrada", "263", "Título de una nota larga con subtítulo", "Autor", _bajada(14)),
        ("entrada", "273", "Título de ejemplo de la nota", "Autor", _bajada(16)),
        ("entrada", "285", "Título de la última nota", "Autor", _bajada(14)),
    ])
    y_de_la_segunda = aux.lista_de_indice(lienzo, segunda_columna[0], Y_INICIAL_DE_LAS_COLUMNAS, segunda_columna[1], [
        ("entrada", "293", "Título de ejemplo de la nota", "Autor", _bajada(18)),
        ("seccion", "", "Secciones fijas"),
        ("simple", "6", "Editorial"),
        ("simple", "11", "Notas breves"),
        ("simple", "22", "Cartas"),
        ("simple", "32", "Correo del taller"),
        ("simple", "36", "Preguntas"),
        ("simple", "51", "Reseñas de libros"),
        ("simple", "339", "Próximo número"),
        ("seccion", "", "Servicio al lector"),
        ("simple", "338", "Índice por empresa"),
        ("simple", "341", "Índice alfabético"),
        ("simple", "343", "Índice por categoría"),
    ])
    # Círculo de logo y letra chica al pie de la segunda columna.
    rev.circulo(lienzo, segunda_columna[0] + segunda_columna[1] - 16, y_de_la_segunda + 14, 15, borde="gauchoTaller", grosor_borde=1.2)
    rev.caja_de_texto(lienzo, "Listados de programas", segunda_columna[0], y_de_la_segunda + 6, 190, "subtituloVersalitas")
    rev.caja_de_texto(lienzo, "Texto de ejemplo: teléfono 000-0000", segunda_columna[0], y_de_la_segunda + 18, 190,
                      aux.ESTILO_TEXTO_A_LA_IZQUIERDA)
    rev.columnas_de_texto(lienzo, [rev.lorem(120)], segunda_columna[0], y_de_la_segunda + 46, segunda_columna[1], 1, "textoLegal")
    rev.caja_de_texto(lienzo, "Ilustración de sección: Autor", 48, 758, 200, "epigrafe")
    aux.pie_de_pagina(lienzo, 3)
