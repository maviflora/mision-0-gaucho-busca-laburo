"""Par 14-15: titular didona que cruza las dos hojas y 8 cajas negras con cita (2 por hoja y fila).

Referencia: docs/revista/referencias/maquetas/paginas14-15_citas_en_cajas_negras.png
Es un aviso a doble página: fondo papel, titular de dos líneas, 2 filas de 4 cajas (2 por hoja),
cada caja con un recuadro blanco arriba (nombre y cargo) y una caja negra con la cita en blanco;
abajo, un texto por hoja, el logo (placeholder) en la derecha y la letra chica legal.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda3 as aux

LINEAS_DEL_TITULAR = ["Lorem ipsum dolor sit amet", "consectetur adipiscing elit"]
ANCHO_OBJETIVO_DEL_TITULAR_PT = 1090
Y_DEL_TITULAR_PT = 22

ANCHO_DE_CAJA_PT = 244
SEPARACION_ENTRE_CAJAS_PT = 14
ALTO_DEL_ENCABEZADO_PT = 34
ALTO_DE_LA_CAJA_NEGRA_PT = 160
RELLENO_DE_CAJA_NEGRA_PT = 12          # aire entre el borde de la caja negra y la cita
Y_DE_LA_FILA_UNO_PT = 236
Y_DE_LA_FILA_DOS_PT = 446
Y_DEL_TEXTO_DE_PIE_PT = 658
Y_DE_LA_LETRA_CHICA_PT = 710

# Cada caja: (nombre del autor, cargo y organización, cantidad de palabras de la cita).
CITAS_DE_LA_HOJA_14 = [
    [("Nombre Apellido", "Cargo, Organización de ejemplo, Ciudad", 40), ("Autor Ejemplo", "Cargo, Organización, Ciudad", 46)],
    [("Autora Ejemplo", "Cargo, Organización, Ciudad", 48), ("Otro Nombre", "Cargo, Organización, Ciudad", 42)],
]
CITAS_DE_LA_HOJA_15 = [
    [("Primer Autor", "Autor del libro de ejemplo, Presidente, Organización, Ciudad", 44),
     ("Segundo Autor", "Analista de programación, Organización, Ciudad", 41)],
    [("Tercer Autor", "Presidente, Organización de ejemplo, Ciudad", 38),
     ("Cuarto Autor", "Presidente, Organización, Ciudad", 43)],
]


ESTILO_DE_LA_CITA = aux.estilo_extra("citaEnCaja", tamanoPt=12, interlineadoPt=15)


def _estilo_del_titular() -> dict:
    """Didona del token titularDidona, con el tamaño que hace entrar la línea más larga en el ancho del par."""
    tracking_por_tamano = rev.estilo_de("titularDidona")["trackingPt"] / rev.estilo_de("titularDidona")["tamanoPt"]
    tamano = min(aux.tamano_que_hace_entrar(linea, ANCHO_OBJETIVO_DEL_TITULAR_PT, "titularDidona", tracking_por_tamano)
                 for linea in LINEAS_DEL_TITULAR)
    return aux.estilo_extra("titularDidona", tamanoPt=tamano, interlineadoPt=round(tamano * 0.92),
                            trackingPt=round(tracking_por_tamano * tamano, 2))


def _x_de_las_cajas(numero_de_hoja: int) -> list:
    """Posición x de las 2 cajas de la hoja; la derecha es el espejo de la izquierda (margen exterior de 36 pt)."""
    margen_exterior = rev.cargar_tokens()["pagina"]["margenes"]["exteriorPt"]
    ancho_de_las_dos = ANCHO_DE_CAJA_PT * 2 + SEPARACION_ENTRE_CAJAS_PT
    if numero_de_hoja % 2 == 0:
        primera = margen_exterior
    else:
        primera = aux.ANCHO_DE_HOJA_PT - margen_exterior - ancho_de_las_dos
    return [primera, primera + ANCHO_DE_CAJA_PT + SEPARACION_ENTRE_CAJAS_PT]


def _dibujar_una_cita(lienzo, x: float, y: float, nombre: str, cargo: str, palabras_de_la_cita: int) -> None:
    """Un recuadro blanco con nombre y cargo, y debajo la caja negra con la cita centrada en blanco."""
    rev.rectangulo(lienzo, x, y, ANCHO_DE_CAJA_PT, ALTO_DEL_ENCABEZADO_PT, relleno="gauchoCremaTomy", borde="gauchoTaller",
                   grosor_borde=0.5)
    rev.caja_de_texto(lienzo, nombre, x + 6, y + 6, ANCHO_DE_CAJA_PT - 12, aux.ESTILOS_DE_LA_TANDA["nombreDeCita"])
    rev.caja_de_texto(lienzo, cargo, x + 6, y + 16, ANCHO_DE_CAJA_PT - 12, aux.ESTILOS_DE_LA_TANDA["cargoDeCita"])

    y_de_la_caja = y + ALTO_DEL_ENCABEZADO_PT
    rev.rectangulo(lienzo, x, y_de_la_caja, ANCHO_DE_CAJA_PT, ALTO_DE_LA_CAJA_NEGRA_PT, relleno="gauchoTaller")
    cita = f"“{rev.lorem(palabras_de_la_cita)}”"
    ancho_de_la_cita = ANCHO_DE_CAJA_PT - 2 * RELLENO_DE_CAJA_NEGRA_PT - 12
    alto_de_la_cita = aux.alto_de_un_parrafo(cita, ancho_de_la_cita, ESTILO_DE_LA_CITA)
    y_de_la_cita = y_de_la_caja + (ALTO_DE_LA_CAJA_NEGRA_PT - alto_de_la_cita) / 2
    rev.caja_de_texto(lienzo, cita, x + RELLENO_DE_CAJA_NEGRA_PT + 6, y_de_la_cita, ancho_de_la_cita, ESTILO_DE_LA_CITA)


def _dibujar_hoja(lienzo, numero_de_hoja: int, citas_por_fila: list) -> None:
    margen_exterior = rev.cargar_tokens()["pagina"]["margenes"]["exteriorPt"]
    rev.rectangulo(lienzo, 0, 0, aux.ANCHO_DE_HOJA_PT, aux.ALTO_DE_HOJA_PT, relleno="gauchoCremaTomy")
    aux.titular_que_cruza_el_par(lienzo, numero_de_hoja, LINEAS_DEL_TITULAR, Y_DEL_TITULAR_PT, _estilo_del_titular())

    x_de_las_cajas = _x_de_las_cajas(numero_de_hoja)
    for y_de_la_fila, citas_de_la_fila in zip((Y_DE_LA_FILA_UNO_PT, Y_DE_LA_FILA_DOS_PT), citas_por_fila):
        for x, (nombre, cargo, palabras) in zip(x_de_las_cajas, citas_de_la_fila):
            _dibujar_una_cita(lienzo, x, y_de_la_fila, nombre, cargo, palabras)

    ancho_de_texto = ANCHO_DE_CAJA_PT * 2 + SEPARACION_ENTRE_CAJAS_PT
    x_del_texto = x_de_las_cajas[0]
    if numero_de_hoja % 2 == 0:
        rev.caja_de_texto(lienzo, rev.lorem(34), x_del_texto, Y_DEL_TEXTO_DE_PIE_PT, ancho_de_texto,
                          aux.ESTILOS_DE_LA_TANDA["textoDeAvisoCentrado"])
    else:
        ancho_del_logo = 96
        rev.caja_de_texto(lienzo, "Rótulo de contacto: " + rev.lorem(22), x_del_texto, Y_DEL_TEXTO_DE_PIE_PT,
                          ancho_de_texto - ancho_del_logo - 24, aux.ESTILOS_DE_LA_TANDA["textoDeAviso"])
        rev.placeholder_de_foto(lienzo, x_del_texto + ancho_de_texto - ancho_del_logo, Y_DEL_TEXTO_DE_PIE_PT - 2,
                                ancho_del_logo, 34, "LOGO")
    rev.caja_de_texto(lienzo, rev.lorem(46), x_del_texto, Y_DE_LA_LETRA_CHICA_PT, ancho_de_texto, "textoLegal")
    rev.numero_de_pagina_y_pie(lienzo, numero_de_hoja, aux.TEXTO_DEL_PIE_CON_FECHA)


def dibujar_pagina_14(lienzo) -> None:
    """Hoja izquierda del par: porción izquierda del titular y las 4 primeras cajas negras."""
    _dibujar_hoja(lienzo, 14, CITAS_DE_LA_HOJA_14)


def dibujar_pagina_15(lienzo) -> None:
    """Hoja derecha del par: porción derecha del titular, las 4 últimas cajas, el logo y la letra chica."""
    _dibujar_hoja(lienzo, 15, CITAS_DE_LA_HOJA_15)
