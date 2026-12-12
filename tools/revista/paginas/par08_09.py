"""Par 8-9 de la revista. Referencia: docs/revista/referencias/maquetas/paginas08-09_aviso_verde_y_microbytes.png

- Página 8 (hoja izquierda): aviso con fondo verde a sangre, panel crema enmarcado, titular bordo, foto de
  producto, texto con capitular, tres bloques de precios, caja lateral con lista y caja inferior con contacto.
- Página 9 (hoja derecha): sección "MICROLABURO" con regla roja, bajada en cursiva, titular de nota, texto en
  3 columnas con capitular, foto y epígrafe en recuadro amarillo.

Cada función dibuja UNA hoja de 594 x 792 pt y no llama a showPage(). Todo es lorem ipsum y rótulos neutros.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda2 as aux

# --- Página 8: medidas del aviso (pt, desde arriba a la izquierda) ---
PANEL_X, PANEL_Y, PANEL_ANCHO, PANEL_ALTO = 36, 36, 510, 702
COLUMNA_IZQUIERDA_X, COLUMNA_IZQUIERDA_ANCHO = 50, 205
COLUMNA_CENTRAL_X, COLUMNA_CENTRAL_ANCHO = 268, 140
CAJA_LATERAL_X, CAJA_LATERAL_Y, CAJA_LATERAL_ANCHO, CAJA_LATERAL_ALTO = 422, 218, 112, 382
CAJA_INFERIOR_X, CAJA_INFERIOR_Y, CAJA_INFERIOR_ANCHO, CAJA_INFERIOR_ALTO = 52, 650, 482, 76


def dibujar_pagina_08(lienzo) -> None:
    """Hoja izquierda: aviso verde de página completa."""
    rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCeleste")
    rev.rectangulo(lienzo, PANEL_X, PANEL_Y, PANEL_ANCHO, PANEL_ALTO, relleno="gauchoCremaSucio", borde="gauchoTaller")
    _franja_de_rotulo_y_cabecera_del_aviso(lienzo)
    _foto_y_texto_de_la_columna_izquierda(lienzo)
    _bloques_de_precios_de_la_columna_central(lienzo)
    _caja_lateral_con_lista(lienzo)
    _caja_inferior_de_contacto(lienzo)
    aux.pie_de_la_revista(lienzo, 8)


def _franja_de_rotulo_y_cabecera_del_aviso(lienzo) -> None:
    """Rótulo espaciado arriba, sello rojo, titular bordo y frase destacada."""
    rev.rectangulo(lienzo, 76, 48, 430, 24, relleno="gauchoCremaTomy", borde="gauchoTaller", grosor_borde=0.5)
    rev.caja_de_texto(lienzo, "Rótulo del aviso", 76, 55, 430, aux.ESTILO_ROTULO_DE_AVISO)
    # Sello rojo cuadrado a la izquierda del titular (un logo de ejemplo).
    rev.rectangulo(lienzo, 52, 86, 44, 60, relleno="gauchoRojoOjos")
    rev.caja_de_texto(lienzo, "Logo", 52, 112, 44, "etiquetaSeccion")
    rev.caja_de_texto(lienzo, "Titular aviso", 108, 84, 430, aux.ESTILO_TITULAR_BORDO)
    rev.caja_de_texto(lienzo, "...Frase destacada del aviso, centrada en dos líneas, que cierra con punto.",
                      76, 152, 430, aux.ESTILO_SUBTITULO_DE_AVISO)
    rev.caja_de_texto(lienzo, "Fuente de la frase - Agosto 1984", 76, 180, 430, aux.ESTILO_CABECERA_DE_CAJA)


def _foto_y_texto_de_la_columna_izquierda(lienzo) -> None:
    """Foto de producto y dos párrafos (el primero con capitular)."""
    rev.placeholder_de_foto(lienzo, COLUMNA_IZQUIERDA_X, 196, COLUMNA_IZQUIERDA_ANCHO, 190)
    aux.parrafos_por_lineas(lienzo, [11, 10], COLUMNA_IZQUIERDA_X, 400, COLUMNA_IZQUIERDA_ANCHO, con_capitular=True)


def _bloques_de_precios_de_la_columna_central(lienzo) -> None:
    """Dos citas en cursiva y tres bloques: nombre de modelo, precio y letra chica."""
    rev.caja_de_texto(lienzo, aux.lorem_con_palabras(18), COLUMNA_CENTRAL_X, 196, COLUMNA_CENTRAL_ANCHO,
                      aux.ESTILO_NOTA_DE_AVISO)
    rev.caja_de_texto(lienzo, aux.lorem_con_palabras(8), COLUMNA_CENTRAL_X, 240, COLUMNA_CENTRAL_ANCHO,
                      aux.ESTILO_NOTA_DE_AVISO)
    for numero_de_bloque in range(3):
        y_del_bloque = 290 + numero_de_bloque * 96
        rev.caja_de_texto(lienzo, "Modelo de ejemplo 486/25", COLUMNA_CENTRAL_X, y_del_bloque,
                          COLUMNA_CENTRAL_ANCHO, aux.ESTILO_MODELO_DE_AVISO)
        rev.caja_de_texto(lienzo, f"${5295 - numero_de_bloque * 1300}", COLUMNA_CENTRAL_X, y_del_bloque + 30,
                          COLUMNA_CENTRAL_ANCHO, "precioDeAviso")
        rev.caja_de_texto(lienzo, aux.lorem_con_palabras(22), COLUMNA_CENTRAL_X, y_del_bloque + 54,
                          COLUMNA_CENTRAL_ANCHO, aux.ESTILO_TEXTO_CENTRADO_CHICO)


def _caja_lateral_con_lista(lienzo) -> None:
    """Caja con borde: cabecera, párrafo y cuatro grupos de nombre + precio."""
    rev.rectangulo(lienzo, CAJA_LATERAL_X, CAJA_LATERAL_Y, CAJA_LATERAL_ANCHO, CAJA_LATERAL_ALTO, borde="gauchoTaller")
    x_interior, ancho_interior = CAJA_LATERAL_X + 8, CAJA_LATERAL_ANCHO - 16
    rev.caja_de_texto(lienzo, "Titular de la caja", x_interior, CAJA_LATERAL_Y + 10, ancho_interior,
                      aux.ESTILO_CABECERA_DE_CAJA)
    rev.caja_de_texto(lienzo, aux.lorem_con_palabras(24), x_interior, CAJA_LATERAL_Y + 32, ancho_interior,
                      aux.ESTILO_TEXTO_CENTRADO_CHICO)
    for numero_de_grupo in range(4):
        y_del_grupo = CAJA_LATERAL_Y + 100 + numero_de_grupo * 66
        rev.caja_de_texto(lienzo, "Producto de ejemplo", x_interior, y_del_grupo, ancho_interior,
                          aux.ESTILO_CABECERA_DE_CAJA)
        rev.caja_de_texto(lienzo, f"{325 + numero_de_grupo * 100}\n$" + str(4695 + numero_de_grupo * 800),
                          x_interior, y_del_grupo + 21, ancho_interior, aux.ESTILO_PRECIO_CHICO)


def _caja_inferior_de_contacto(lienzo) -> None:
    """Caja inferior: lista con viñetas a la izquierda, logo y teléfono a la derecha."""
    rev.rectangulo(lienzo, CAJA_INFERIOR_X, CAJA_INFERIOR_Y, CAJA_INFERIOR_ANCHO, CAJA_INFERIOR_ALTO,
                   relleno="gauchoCremaTomy", borde="gauchoTaller")
    rev.caja_de_texto(lienzo, "Todos los sistemas incluyen", CAJA_INFERIOR_X + 10, CAJA_INFERIOR_Y + 8, 260,
                      aux.ESTILO_CABECERA_DE_CAJA)
    for numero_de_vineta in range(4):
        rev.caja_de_texto(lienzo, "• Lorem ipsum dolor sit amet consectetur", CAJA_INFERIOR_X + 10,
                          CAJA_INFERIOR_Y + 22 + numero_de_vineta * 12, 260, aux.ESTILO_CUERPO_A_BANDERA)
    rev.regla(lienzo, 326, CAJA_INFERIOR_Y + 8, 326, CAJA_INFERIOR_Y + CAJA_INFERIOR_ALTO - 8, "filete", 0.5)
    rev.rectangulo(lienzo, 383, CAJA_INFERIOR_Y + 8, 90, 20, relleno="gauchoRojoOjos")
    rev.caja_de_texto(lienzo, "Logo", 383, CAJA_INFERIOR_Y + 13, 90, "etiquetaSeccion")
    rev.caja_de_texto(lienzo, "0800-000-0000", 330, CAJA_INFERIOR_Y + 32, 196, aux.ESTILO_TELEFONO_DE_AVISO)
    rev.caja_de_texto(lienzo, aux.lorem_con_palabras(9), 336, CAJA_INFERIOR_Y + 54, 184,
                      aux.ESTILO_TEXTO_CENTRADO_CHICO)


# --- Página 9: medidas de la sección ---
ALTURA_DE_LAS_COLUMNAS_PT = 147   # 14 líneas de cuerpo
FOTO_Y, FOTO_ALTO, FOTO_ANCHO = 342, 396, 255


def dibujar_pagina_09(lienzo) -> None:
    """Hoja derecha: sección MICROLABURO."""
    aux.fondo_de_papel(lienzo)
    columnas = rev.columnas_de_la_grilla(3, 9)
    margen_izquierdo = columnas[0][0]
    ancho_util = columnas[-1][0] + columnas[-1][1] - margen_izquierdo

    rev.caja_de_texto(lienzo, "Microlaburo", margen_izquierdo, 48, ancho_util, "tituloDeSeccion")
    rev.regla(lienzo, margen_izquierdo, 82, margen_izquierdo + ancho_util, 82, "filete", 0.5)
    aux.regla_corta_roja(lienzo, margen_izquierdo, 87, ancho=158, grosor=3)
    rev.caja_de_texto(lienzo, aux.lorem_con_palabras(13), margen_izquierdo, 106, ancho_util, "bajada")
    rev.caja_de_texto(lienzo, "Editado por Autor", margen_izquierdo, 124, ancho_util, "autorDeEntrada", alineacion="centro")
    rev.caja_de_texto(lienzo, "Titular de nota principal en negrita", margen_izquierdo, 150, ancho_util,
                      aux.ESTILO_TITULAR_DE_NOTA)

    # Tres columnas, cada una un cuadro de texto propio; la primera abre con capitular roja.
    for numero_de_columna, (x_de_la_columna, ancho_de_la_columna) in enumerate(columnas):
        if numero_de_columna == 0:
            texto = aux.lorem_que_llena(ancho_de_la_columna, ALTURA_DE_LAS_COLUMNAS_PT, "cuerpoCapitular", lineas_de_menos=1)
            rev.caja_con_capitular(lienzo, texto, x_de_la_columna, 178, ancho_de_la_columna)
        else:
            texto = aux.lorem_que_llena(ancho_de_la_columna, ALTURA_DE_LAS_COLUMNAS_PT, "cuerpo")
            rev.caja_de_texto(lienzo, texto, x_de_la_columna, 178, ancho_de_la_columna, "cuerpo")

    # Foto alta a la izquierda y epígrafe en recuadro amarillo a la derecha, mismo alto.
    rev.placeholder_de_foto(lienzo, margen_izquierdo, FOTO_Y, FOTO_ANCHO, FOTO_ALTO)
    x_del_epigrafe = margen_izquierdo + FOTO_ANCHO
    ancho_del_recuadro = ancho_util - FOTO_ANCHO
    rev.rectangulo(lienzo, x_del_epigrafe, FOTO_Y, ancho_del_recuadro, FOTO_ALTO, relleno="gauchoCremaSucio")
    texto_del_epigrafe = aux.lorem_que_llena(ancho_del_recuadro - 24, FOTO_ALTO - 24, "epigrafe")
    rev.caja_de_texto(lienzo, texto_del_epigrafe, x_del_epigrafe + 12, FOTO_Y + 12, ancho_del_recuadro - 24, "epigrafe")
    aux.pie_de_la_revista(lienzo, 9)
