"""Par 18-19: columna de texto con aviso de esquina (izquierda) y aviso enmarcado con ilustración (derecha).

Referencia: docs/revista/referencias/maquetas/paginas18-19_columna_y_aviso_robot.png
- Hoja 18: rótulo de columna arriba, 3 columnas de texto; en la esquina inferior izquierda un aviso con borde
  grueso (titular sans negra, foto, texto, logo, teléfono y letra chica) que ocupa 2 columnas; la tercera
  columna corre de arriba abajo.
- Hoja 19: aviso con marco grueso: sello, logo, subtítulo, bloques con encabezado de color y listas con
  estrellas o viñetas, ilustración grande, columna de compatibilidades, foto de equipo, teléfono grande.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda3 as aux

# ---------------------------------------------------------------------------
# Hoja 18
# ---------------------------------------------------------------------------

Y_DEL_ROTULO_DE_COLUMNA_PT = 24
Y_INICIAL_DEL_TEXTO_PT = 78
Y_FINAL_DEL_TEXTO_PT = 736
Y_DEL_AVISO_PT = 232
RELLENO_DEL_AVISO_PT = 10


def dibujar_pagina_18(lienzo) -> None:
    """Hoja izquierda: 3 columnas de texto y el aviso de esquina."""
    (x1, ancho), (x2, _), (x3, _) = rev.columnas_de_la_grilla(3, 18)
    medianil = rev.cargar_tokens()["grilla"]["medianilPt"]
    ancho_del_aviso = ancho * 2 + medianil
    alto_del_aviso = Y_FINAL_DEL_TEXTO_PT - Y_DEL_AVISO_PT

    rev.rectangulo(lienzo, 0, 0, aux.ANCHO_DE_HOJA_PT, aux.ALTO_DE_HOJA_PT, relleno="gauchoCremaTomy")
    rev.caja_de_texto(lienzo, "Título de la columna", x1, Y_DEL_ROTULO_DE_COLUMNA_PT, ancho * 3 + 2 * medianil,
                      aux.ESTILOS_DE_LA_TANDA["rotuloDeSeccion"])

    # Texto: columnas 1 y 2 arriba del aviso; columna 3 de arriba abajo.
    alto_sobre_el_aviso = Y_DEL_AVISO_PT - 10 - Y_INICIAL_DEL_TEXTO_PT
    palabras_arriba = aux.palabras_que_llenan(alto_sobre_el_aviso, ancho)
    rev.caja_de_texto(lienzo, rev.lorem(palabras_arriba), x1, Y_INICIAL_DEL_TEXTO_PT, ancho, "cuerpo")
    rev.caja_de_texto(lienzo, rev.lorem(palabras_arriba + 4), x2, Y_INICIAL_DEL_TEXTO_PT, ancho, "cuerpo")
    rev.caja_de_texto(lienzo, rev.lorem(aux.palabras_que_llenan(Y_FINAL_DEL_TEXTO_PT - Y_INICIAL_DEL_TEXTO_PT, ancho)),
                      x3, Y_INICIAL_DEL_TEXTO_PT, ancho, "cuerpo")

    _dibujar_aviso_de_esquina(lienzo, x1, Y_DEL_AVISO_PT, ancho_del_aviso, alto_del_aviso)
    rev.numero_de_pagina_y_pie(lienzo, 18, aux.TEXTO_DEL_PIE_CON_FECHA)


def _dibujar_aviso_de_esquina(lienzo, x: float, y: float, ancho: float, alto: float) -> None:
    """Aviso de esquina con borde grueso: titular, foto, texto + logo, teléfono y letra chica."""
    rev.rectangulo(lienzo, x, y, ancho, alto, relleno="gauchoCremaTomy", borde="gauchoTaller", grosor_borde=2)
    x_interior = x + RELLENO_DEL_AVISO_PT
    ancho_interior = ancho - 2 * RELLENO_DEL_AVISO_PT
    rev.caja_de_texto(lienzo, "TITULAR DE AVISO.", x_interior, y + 10, ancho_interior,
                      aux.ESTILOS_DE_LA_TANDA["titularDeAviso"])

    y_de_la_foto = y + 58
    alto_de_la_foto = 238
    rev.placeholder_de_foto(lienzo, x_interior, y_de_la_foto, ancho_interior, alto_de_la_foto, "FOTO")

    y_del_texto = y_de_la_foto + alto_de_la_foto + 12
    ancho_del_logo = 96
    ancho_del_texto = ancho_interior - ancho_del_logo - 14
    alto_del_subtitulo = rev.caja_de_texto(lienzo, "SUBTÍTULO DEL AVISO", x_interior, y_del_texto, ancho_del_texto,
                                           aux.ESTILOS_DE_LA_TANDA["subtituloDeAviso"])
    alto_del_cuerpo = rev.caja_de_texto(lienzo, rev.lorem(30), x_interior, y_del_texto + alto_del_subtitulo + 2,
                                        ancho_del_texto, aux.estilo_extra("cuerpo", alineacion="izquierda"))
    rev.placeholder_de_foto(lienzo, x_interior + ancho_interior - ancho_del_logo, y_del_texto, ancho_del_logo, 96,
                            "LOGO")

    y_del_telefono = y_del_texto + max(alto_del_subtitulo + alto_del_cuerpo + 2, 96) + 8
    rev.caja_de_texto(lienzo, "800-000-0000", x_interior, y_del_telefono, ancho_interior,
                      aux.estilo_de_la_tanda("telefonoDeAviso", tamanoPt=24, color="gauchoTaller", alineacion="izquierda"))
    rev.caja_de_texto(lienzo, "Rótulo de contacto: " + rev.lorem(14), x_interior, y_del_telefono + 30, ancho_interior,
                      aux.estilo_extra("textoLegal", tamanoPt=7, interlineadoPt=8.5, alineacion="izquierda"))
    rev.caja_de_texto(lienzo, rev.lorem(46), x_interior, y + alto - 34, ancho_interior, "textoLegal")


# ---------------------------------------------------------------------------
# Hoja 19
# ---------------------------------------------------------------------------

X_DEL_MARCO_PT = 48
Y_DEL_MARCO_PT = 24
ANCHO_DEL_MARCO_PT = 510
ALTO_DEL_MARCO_PT = 720
X_INTERIOR_PT = 62                         # margen del contenido adentro del marco
X_DE_LA_COLUMNA_DE_LA_DERECHA_PT = 330
ANCHO_DE_LA_COLUMNA_DE_LA_DERECHA_PT = 214
ANCHO_DE_LAS_LISTAS_PT = 252


def _bloque_de_lista(lienzo, encabezado: str, color_del_encabezado: str, items: list, y: float,
                     forma_de_vineta: str) -> float:
    """Encabezado de color en sans negra y debajo la lista con viñetas. Devuelve la y donde termina."""
    estilo_del_encabezado = aux.estilo_de_la_tanda("encabezadoDeLista", color=color_del_encabezado)
    y += rev.caja_de_texto(lienzo, encabezado, X_INTERIOR_PT, y, ANCHO_DE_LAS_LISTAS_PT, estilo_del_encabezado) + 2
    return aux.lista_con_vinetas(lienzo, items, X_INTERIOR_PT, y, ANCHO_DE_LAS_LISTAS_PT, "itemDeLista",
                                 forma=forma_de_vineta, color_de_la_vineta=color_del_encabezado)


def _bloque_de_estrellas_en_dos_columnas(lienzo, encabezado: str, items_izquierda: list, items_derecha: list,
                                         y: float) -> float:
    """Encabezado rojo y dos columnas de items en versalitas con estrellas rojas."""
    estilo_del_encabezado = aux.estilo_de_la_tanda("encabezadoDeLista", color="gauchoMarronSombrero")
    y += rev.caja_de_texto(lienzo, encabezado, X_INTERIOR_PT, y, ANCHO_DE_LAS_LISTAS_PT, estilo_del_encabezado) + 3
    y_final_izquierda = aux.lista_con_vinetas(lienzo, items_izquierda, X_INTERIOR_PT, y, 120, "itemDeListaNegrita",
                                              forma="estrella", color_de_la_vineta="gauchoRojoOjos", separacion=2)
    aux.lista_con_vinetas(lienzo, items_derecha, X_INTERIOR_PT + 128, y, 124, "itemDeListaNegrita",
                          forma="estrella", color_de_la_vineta="gauchoRojoOjos", separacion=2)
    return y_final_izquierda


def dibujar_pagina_19(lienzo) -> None:
    """Hoja derecha: aviso enmarcado con sello, logo, listas, ilustración y columna de compatibilidades."""
    rev.rectangulo(lienzo, 0, 0, aux.ANCHO_DE_HOJA_PT, aux.ALTO_DE_HOJA_PT, relleno="gauchoCremaTomy")
    rev.rectangulo(lienzo, X_DEL_MARCO_PT, Y_DEL_MARCO_PT, ANCHO_DEL_MARCO_PT, ALTO_DEL_MARCO_PT, relleno="gauchoCremaTomy",
                   borde="gauchoTaller", grosor_borde=2.25)

    # Cabecera: sello, logo y bajada en sans negra.
    rev.circulo(lienzo, 96, 66, 27, relleno="gauchoRojoOjos")
    rev.caja_de_texto(lienzo, "VISITE EL STAND 0000", 71, 54, 50, aux.ESTILOS_DE_LA_TANDA["textoDeSello"])
    rev.placeholder_de_foto(lienzo, 140, 36, 400, 44, "LOGO")
    rev.caja_de_texto(lienzo, "TITULAR DEL AVISO EN MAYÚSCULAS", X_INTERIOR_PT, 88, 482,
                      aux.estilo_de_la_tanda("titularDeAviso", tamanoPt=17, interlineadoPt=19, alineacion="centro"))

    # Columna izquierda: bloques con encabezado de color y listas.
    y = _bloque_de_estrellas_en_dos_columnas(
        lienzo, "PRIMER BLOQUE DE EJEMPLO", ["Apagones", "Bajones", "Subidas"], ["Picos", "Cortes", "Ruido"], 118)
    y = _bloque_de_lista(lienzo, "SEGUNDO BLOQUE DE EJEMPLO", "gauchoAzulOmnibot", [
        "Ejemplo de ítem de lista 250 a 2300", "Salida de texto de ejemplo, transferencia de 1 ms",
        "Lorem ipsum dolor sit amet consectetur adipiscing", "Paquetes de ejemplo externos para tiempo extendido"],
        y + 8, "punto")
    y = _bloque_de_lista(lienzo, "TERCER BLOQUE DE EJEMPLO", "gauchoAzulOmnibot", [
        "Ejemplo de ítem de lista 500 a 5000", "Desvío estático de ejemplo estándar",
        "Lorem ipsum salidas de onda ejemplo", "Interfaz de comunicación y paquetes externos de ejemplo"],
        y + 8, "punto")
    y = _bloque_de_lista(lienzo, "CUARTO BLOQUE DE EJEMPLO", "gauchoAzulOmnibot", [
        "Software de ejemplo para operación sin atención", "Lorem ipsum dolor sit amet consectetur adipiscing elit",
        "Módulo de ejemplo 286 y 386"], y + 8, "punto")

    # Parte baja de la columna izquierda: modelos, foto de equipo, logo con dirección y teléfono grande.
    y_de_los_modelos = y + 14
    rev.caja_de_texto(lienzo, "MODELOS DE EJEMPLO Y MÁS", X_INTERIOR_PT, y_de_los_modelos, ANCHO_DE_LAS_LISTAS_PT,
                      aux.estilo_de_la_tanda("subtituloDeAviso", color="gauchoAzulOmnibot"))
    rev.placeholder_de_foto(lienzo, X_INTERIOR_PT, y_de_los_modelos + 20, 250, 150, "EQUIPO")
    rev.placeholder_de_foto(lienzo, X_INTERIOR_PT + 20, y_de_los_modelos + 182, 120, 36, "LOGO")
    rev.caja_de_texto(lienzo, "Dirección de ejemplo 000, Ciudad. Tel: 000-0000 Fax: 000-0000", X_INTERIOR_PT + 150,
                      y_de_los_modelos + 182, 102, aux.estilo_extra("textoLegal", tamanoPt=6, interlineadoPt=7.5,
                                                                      alineacion="izquierda"))
    rev.caja_de_texto(lienzo, "1-800-000-0000", X_INTERIOR_PT, 690, ANCHO_DE_LAS_LISTAS_PT,
                      aux.ESTILOS_DE_LA_TANDA["telefonoDeAviso"])

    # Columna derecha: ilustración, encabezado centrado, compatibilidades con viñetas, equipo y sello.
    x = X_DE_LA_COLUMNA_DE_LA_DERECHA_PT
    ancho = ANCHO_DE_LA_COLUMNA_DE_LA_DERECHA_PT
    rev.placeholder_de_foto(lienzo, x, 104, ancho, 236, "ILUSTRACIÓN")
    rev.caja_de_texto(lienzo, "INTERFAZ DE COMUNICACIÓN", x, 350, ancho,
                      aux.estilo_de_la_tanda("subtituloDeAviso", alineacion="centro"))
    rev.caja_de_texto(lienzo, "Texto de apoyo de ejemplo centrado", x, 386, ancho,
                      aux.estilo_extra("bajada", tamanoPt=9.5, interlineadoPt=12))
    rev.caja_de_texto(lienzo, "COMPATIBLE CON:", x, 428, ancho, aux.estilo_extra(
        "subtituloVersalitas", alineacion="centro"))
    estilo_de_compatibles = aux.estilo_extra("cuerpo", tamanoPt=7.5, interlineadoPt=9, alineacion="izquierda")
    aux.lista_con_vinetas(lienzo, ["Sistema uno", "Gestor de red", "Sistema dos"], x + 6, 442, 100,
                          estilo_de_compatibles, color_de_la_vineta="gauchoRojoOjos", separacion=2)
    aux.lista_con_vinetas(lienzo, ["Producto tres", "Producto cuatro", "Configuración a medida"], x + 112, 442, 102,
                          estilo_de_compatibles, color_de_la_vineta="gauchoRojoOjos", separacion=2)
    rev.placeholder_de_foto(lienzo, x, 494, ancho, 104, "EQUIPO")
    rev.rectangulo(lienzo, x, 612, 98, 40, relleno="gauchoCremaTomy", borde="gauchoTaller", grosor_borde=0.75)
    rev.caja_de_texto(lienzo, "SELLO DE APROBACIÓN", x + 4, 620, 90, aux.estilo_extra(
        "subtituloVersalitas", tamanoPt=6, interlineadoPt=8, alineacion="centro"))
    rev.caja_de_texto(lienzo, "MONITOR DE EJEMPLO DISPONIBLE", x + 108, 612, ancho - 108,
                      aux.estilo_de_la_tanda("subtituloDeAviso", tamanoPt=10, interlineadoPt=12, alineacion="centro"))
    rev.caja_de_texto(lienzo, "Distribuido en más de ochenta países", x, 702, ancho, "epigrafe")

    rev.numero_de_pagina_y_pie(lienzo, 19, aux.TEXTO_DEL_PIE_CON_FECHA)
