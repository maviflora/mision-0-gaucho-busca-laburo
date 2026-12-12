"""Par 16-17: sección de novedades (izquierda) y aviso con titular serif gorda (derecha).

Referencia: docs/revista/referencias/maquetas/paginas16-17_novedades_y_titular_serif.png
- Hoja 16: rótulo "NOVEDADES" + cintillo rojo, 4 columnas de notas (regla roja corta, título, capitular),
  una foto de dos columnas con epígrafe y un recuadro amarillo con dos columnas.
- Hoja 17: franja negra con título espaciado, ilustración ancha, titular serif gorda de 3 líneas, 3 columnas de
  texto con un recuadro de opción y un gráfico de barras, logo y letra chica.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda3 as aux

Y_DEL_ROTULO_DE_SECCION_PT = 22
Y_DEL_CINTILLO_PT = 38
ALTO_DEL_CINTILLO_PT = 13
Y_INICIAL_DE_LAS_COLUMNAS_PT = 110
Y_FINAL_DE_LAS_COLUMNAS_PT = 736
Y_DE_LA_FOTO_PT = 80
ALTO_DE_LA_FOTO_PT = 178
Y_DEL_RECUADRO_AMARILLO_PT = 548
RELLENO_DEL_RECUADRO_PT = 8


def dibujar_pagina_16(lienzo) -> None:
    """Hoja izquierda: novedades en 4 columnas, foto de 2 columnas y recuadro amarillo."""
    columnas = rev.columnas_de_la_grilla(4, 16)
    (x1, ancho), (x2, _), (x3, _), (x4, _) = columnas
    ancho_de_dos_columnas = ancho * 2 + rev.cargar_tokens()["grilla"]["medianilPt"]

    rev.rectangulo(lienzo, 0, 0, aux.ANCHO_DE_HOJA_PT, aux.ALTO_DE_HOJA_PT, relleno="gauchoCremaTomy")
    rev.caja_de_texto(lienzo, "NOVEDADES", x1, Y_DEL_ROTULO_DE_SECCION_PT, ancho * 4 + 36,
                      aux.ESTILOS_DE_LA_TANDA["rotuloDeSeccion"])
    rev.cintillo_de_seccion(lienzo, "Sección • Subsección", x1, Y_DEL_CINTILLO_PT, ancho * 4 + 36,
                            ALTO_DEL_CINTILLO_PT)

    # Columna 1: una nota completa que llena la columna.
    aux.nota_en_columna(lienzo, "Titular de nota de ejemplo", Y_FINAL_DE_LAS_COLUMNAS_PT, x1,
                        Y_INICIAL_DE_LAS_COLUMNAS_PT, ancho)

    # Columnas 2-3: foto con epígrafe, nota (columna 2) y texto que sigue (columna 3).
    rev.placeholder_de_foto(lienzo, x2, Y_DE_LA_FOTO_PT, ancho_de_dos_columnas, ALTO_DE_LA_FOTO_PT)
    y_del_epigrafe = Y_DE_LA_FOTO_PT + ALTO_DE_LA_FOTO_PT + 5
    rev.caja_de_texto(lienzo, "Epígrafe de la foto. " + rev.lorem(18), x2, y_del_epigrafe, ancho_de_dos_columnas,
                      "epigrafe")
    y_de_las_notas = 316
    y_final_de_las_notas = Y_DEL_RECUADRO_AMARILLO_PT - 10
    aux.nota_en_columna(lienzo, "Subtítulo de ejemplo de la nota", y_final_de_las_notas, x2, y_de_las_notas, ancho)
    rev.caja_de_texto(lienzo, rev.lorem(aux.palabras_que_llenan(y_final_de_las_notas - y_de_las_notas, ancho)), x3,
                      y_de_las_notas, ancho, "cuerpo")

    # Recuadro amarillo de dos columnas.
    alto_del_recuadro = Y_FINAL_DE_LAS_COLUMNAS_PT - Y_DEL_RECUADRO_AMARILLO_PT
    rev.rectangulo(lienzo, x2, Y_DEL_RECUADRO_AMARILLO_PT, ancho_de_dos_columnas, alto_del_recuadro,
                   relleno="solSuave", borde="gauchoTaller", grosor_borde=0.75)
    y_del_titulo = Y_DEL_RECUADRO_AMARILLO_PT + RELLENO_DEL_RECUADRO_PT
    alto_del_titulo = rev.caja_de_texto(lienzo, "Titular del recuadro amarillo de ejemplo", x2 + RELLENO_DEL_RECUADRO_PT,
                                        y_del_titulo, ancho_de_dos_columnas - 2 * RELLENO_DEL_RECUADRO_PT,
                                        aux.ESTILOS_DE_LA_TANDA["tituloDeNota"])
    rev.columnas_de_texto(lienzo, [rev.lorem(104)], x2 + RELLENO_DEL_RECUADRO_PT, y_del_titulo + alto_del_titulo + 6,
                          ancho_de_dos_columnas - 2 * RELLENO_DEL_RECUADRO_PT, 2, "cuerpo", medianil=8)

    # Columna 4: texto que sigue arriba y otra nota con capitular abajo.
    y_de_la_segunda_nota = 226
    rev.caja_de_texto(lienzo, rev.lorem(aux.palabras_que_llenan(y_de_la_segunda_nota - 12 - Y_INICIAL_DE_LAS_COLUMNAS_PT,
                                                                 ancho, "cuerpo")),
                      x4, Y_INICIAL_DE_LAS_COLUMNAS_PT, ancho, "cuerpo")
    aux.nota_en_columna(lienzo, "Otro titular de nota de ejemplo", Y_FINAL_DE_LAS_COLUMNAS_PT, x4,
                        y_de_la_segunda_nota, ancho)

    rev.numero_de_pagina_y_pie(lienzo, 16, aux.TEXTO_DEL_PIE_CON_FECHA)


# ---------------------------------------------------------------------------
# Hoja 17: aviso con titular serif gorda
# ---------------------------------------------------------------------------

ALTO_DE_LA_FRANJA_NEGRA_PT = 30
Y_DE_LA_ILUSTRACION_PT = 42
ALTO_DE_LA_ILUSTRACION_PT = 236
Y_DEL_TITULAR_PT = 316
Y_DEL_TEXTO_PT = 514
Y_FINAL_DEL_TEXTO_PT = 700
LINEAS_DEL_TITULAR = ["Lorem ipsum dolor,", "sit amet elit sed", "do eiusmod tempor."]


def _dibujar_grafico_de_barras(lienzo, x: float, y: float, ancho: float, alto: float) -> None:
    """Gráfico de barras de ejemplo: título, eje, rótulos y 3 barras (cada una una forma propia)."""
    estilo_de_rotulo = aux.estilo_extra("textoLegal", tamanoPt=5.5, interlineadoPt=7, alineacion="izquierda")
    rev.caja_de_texto(lienzo, "Título del gráfico de ejemplo", x, y, ancho, aux.estilo_extra(
        "epigrafe", alineacion="centro", tamanoPt=8))
    y_del_eje_superior = y + 24
    alto_del_area = alto - 24 - 22
    for indice, porcentaje in enumerate((100, 75, 50, 25)):
        y_de_la_marca = y_del_eje_superior + alto_del_area * indice / 4
        rev.regla(lienzo, x + 24, y_de_la_marca, x + ancho, y_de_la_marca, "filete", 0.35)
        rev.caja_de_texto(lienzo, f"{porcentaje}%", x, y_de_la_marca - 3, 22, aux.estilo_extra(
            "textoLegal", tamanoPt=5.5, interlineadoPt=7, alineacion="derecha"))
    y_de_la_base = y_del_eje_superior + alto_del_area
    rev.regla(lienzo, x + 24, y_de_la_base, x + ancho, y_de_la_base, "gauchoTaller", 0.75)
    ancho_de_barra = (ancho - 24 - 24) / 3
    for indice, (porcentaje, color) in enumerate(((100, "gauchoAzulOmnibot"), (62, "filete"), (44, "filete"))):
        x_de_la_barra = x + 30 + indice * (ancho_de_barra + 6)
        alto_de_la_barra = alto_del_area * porcentaje / 100 * 0.95
        rev.rectangulo(lienzo, x_de_la_barra, y_de_la_base - alto_de_la_barra, ancho_de_barra - 6, alto_de_la_barra,
                       relleno=color)
        rev.caja_de_texto(lienzo, f"Dato {indice + 1}", x_de_la_barra - 3, y_de_la_base + 3, ancho_de_barra, estilo_de_rotulo)


def dibujar_pagina_17(lienzo) -> None:
    """Hoja derecha: franja negra, ilustración, titular serif gorda, 3 columnas, gráfico y logo."""
    margen_interior = rev.cargar_tokens()["pagina"]["margenes"]["interiorPt"]
    margen_exterior = rev.cargar_tokens()["pagina"]["margenes"]["exteriorPt"]
    ancho_util = aux.ANCHO_DE_HOJA_PT - margen_interior - margen_exterior
    (x1, ancho), (x2, _), (x3, _) = rev.columnas_de_la_grilla(3, 17)

    rev.rectangulo(lienzo, 0, 0, aux.ANCHO_DE_HOJA_PT, aux.ALTO_DE_HOJA_PT, relleno="gauchoCremaTomy")
    rev.rectangulo(lienzo, 0, 0, aux.ANCHO_DE_HOJA_PT, ALTO_DE_LA_FRANJA_NEGRA_PT, relleno="gauchoTaller")
    rev.caja_de_texto(lienzo, "TITULAR DE SERIE", x1, 7, ancho_util, aux.ESTILOS_DE_LA_TANDA["titularEspaciado"])

    rev.placeholder_de_foto(lienzo, x1, Y_DE_LA_ILUSTRACION_PT, ancho_util, ALTO_DE_LA_ILUSTRACION_PT, "ILUSTRACIÓN")
    anchos_de_pie = ancho_util / 3
    for indice, rotulo in enumerate(("Producto uno", "Producto dos", "Producto tres")):
        rev.caja_de_texto(lienzo, rotulo, x1 + indice * anchos_de_pie, Y_DE_LA_ILUSTRACION_PT + ALTO_DE_LA_ILUSTRACION_PT + 4,
                          anchos_de_pie, aux.estilo_extra("textoLegal", tamanoPt=6.5, interlineadoPt=8, alineacion="centro"))

    # Titular serif gorda de 3 líneas centradas; el tamaño hace entrar la línea más larga en el ancho útil.
    tamano = min(aux.tamano_que_hace_entrar(linea, ancho_util - 4, "titularSerifGorda", -0.016)
                 for linea in LINEAS_DEL_TITULAR)
    estilo_del_titular = aux.estilo_extra("titularSerifGorda", tamanoPt=tamano, interlineadoPt=round(tamano * 1.1),
                                          trackingPt=round(-0.016 * tamano, 2), alineacion="centro")
    for numero, linea in enumerate(LINEAS_DEL_TITULAR):
        rev.caja_de_texto(lienzo, linea, x1, Y_DEL_TITULAR_PT + numero * estilo_del_titular["interlineadoPt"],
                          ancho_util, estilo_del_titular)
    rev.caja_de_texto(lienzo, "Visite el stand\nN.º 0000", x3 + 20, Y_DEL_TITULAR_PT + 6, ancho - 20,
                      aux.estilo_extra("textoLegal", tamanoPt=6.5, interlineadoPt=8, alineacion="derecha"))

    # Columna 1: texto y debajo el gráfico de barras.
    rev.caja_de_texto(lienzo, rev.lorem(30), x1, Y_DEL_TEXTO_PT, ancho, "cuerpo")
    _dibujar_grafico_de_barras(lienzo, x1, 592, ancho, 128)
    # Columna 2: recuadro de opción (título rojo) y texto.
    rev.rectangulo(lienzo, x2, Y_DEL_TEXTO_PT, ancho, 72, relleno="gauchoCremaTomy", borde="gauchoTaller", grosor_borde=0.75)
    rev.caja_de_texto(lienzo, "Opción de ejemplo", x2 + 6, Y_DEL_TEXTO_PT + 6, ancho - 12,
                      aux.estilo_extra("tituloDeNota", color="gauchoMarronSombrero", alineacion="centro"))
    rev.caja_de_texto(lienzo, rev.lorem(20), x2 + 6, Y_DEL_TEXTO_PT + 24, ancho - 12,
                      aux.estilo_extra("epigrafe", alineacion="centro"))
    rev.caja_de_texto(lienzo, rev.lorem(aux.palabras_que_llenan(Y_FINAL_DEL_TEXTO_PT - (Y_DEL_TEXTO_PT + 82), ancho)),
                      x2, Y_DEL_TEXTO_PT + 82, ancho, "cuerpo")
    # Columna 3: texto largo, logo de la marca y letra chica.
    rev.caja_de_texto(lienzo, rev.lorem(aux.palabras_que_llenan(Y_FINAL_DEL_TEXTO_PT - 40 - Y_DEL_TEXTO_PT, ancho)),
                      x3, Y_DEL_TEXTO_PT, ancho, "cuerpo")
    rev.placeholder_de_foto(lienzo, x3 + 8, Y_FINAL_DEL_TEXTO_PT - 30, ancho - 8, 28, "LOGO")
    rev.caja_de_texto(lienzo, rev.lorem(34), x1, 722, ancho_util, "textoLegal")

    rev.numero_de_pagina_y_pie(lienzo, 17, aux.TEXTO_DEL_PIE_CON_FECHA)
