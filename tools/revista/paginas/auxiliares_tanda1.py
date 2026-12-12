"""Herramientas y estilos propios de la tanda 1 (pares 2-3, 4-5 y 6-7).

Todo usa los colores y las familias de docs/revista/base/tokens.json; acá solo se arman variantes de
estilos que ya existen (tamaño o color distinto) y piezas que se repiten en más de una página.
Las coordenadas son las de herramientasDeRevista: puntos, origen arriba a la izquierda.
"""
from reportlab.pdfbase import pdfmetrics

from tools.revista import herramientasDeRevista as rev

ANCHO_DE_HOJA_PT = 594
ALTO_DE_HOJA_PT = 792
TEXTO_DEL_PIE = "Gaucho busca laburo! · AGOSTO 1984"


def estilo_derivado(nombre_del_estilo_base: str, **cambios) -> dict:
    """Copia de un estilo de tokens.json con algunos campos cambiados (tamaño, color, alineación...)."""
    return {**rev.estilo_de(nombre_del_estilo_base), **cambios}


# Estilos extra de la tanda 1, siempre sobre colores y familias de tokens.json.
ESTILO_TITULAR_BLANCO_SOBRE_FOTO = estilo_derivado(
    "titularSerifGorda", tamanoPt=46, interlineadoPt=50, color="gauchoCremaTomy", trackingPt=-0.8)
ESTILO_CREDITO_BLANCO = estilo_derivado("textoLegal", color="gauchoCremaTomy", tamanoPt=6, interlineadoPt=8, alineacion="izquierda")
ESTILO_TITULAR_DE_AVISO = estilo_derivado("titularSerifGorda", tamanoPt=40, interlineadoPt=44, alineacion="centro")
ESTILO_NOMBRE_DE_PRODUCTO = estilo_derivado("titularSerifGorda", tamanoPt=15, interlineadoPt=18, trackingPt=0)
ESTILO_SUBTITULO_DE_AVISO = estilo_derivado("subtituloVersalitas", tamanoPt=10.5, interlineadoPt=13, mayusculas=False, trackingPt=0)
ESTILO_TELEFONO_DE_AVISO = estilo_derivado("subtituloVersalitas", tamanoPt=12, interlineadoPt=14, mayusculas=False, trackingPt=0)
ESTILO_TEXTO_A_LA_IZQUIERDA = estilo_derivado("cuerpo", alineacion="izquierda")
ESTILO_TEXTO_DE_SELLO = estilo_derivado("textoLegal", color="gauchoCremaTomy", alineacion="centro", tamanoPt=5.5, interlineadoPt=7)
ESTILO_CELDA_DE_TABLA = estilo_derivado("textoLegal", tamanoPt=5.5, interlineadoPt=7, alineacion="izquierda")
ESTILO_DESTACADO_ITALICO = estilo_derivado("bajada", tamanoPt=13, interlineadoPt=16, alineacion="izquierda")
ESTILO_SECCION_DE_INDICE = estilo_derivado("numeroDeIndice", mayusculas=True)
ESTILO_NUMERO_DE_FECHA = estilo_derivado("pieDePagina", alineacion="derecha")
ESTILO_MARCA_EN_NEGRO = estilo_derivado("etiquetaSeccion", color="gauchoCremaTomy", tamanoPt=9, interlineadoPt=11, trackingPt=1.5)
ESTILO_TITULAR_DEL_PAR_6_7 = estilo_derivado("titularDidona", tamanoPt=60, interlineadoPt=62, trackingPt=-3.0, alineacion="izquierda")


def pie_de_pagina(lienzo, numero_de_pagina: int) -> None:
    """Pie estándar de la revista: número de página y 'AGOSTO 1984', espejado según la hoja."""
    rev.numero_de_pagina_y_pie(lienzo, numero_de_pagina, TEXTO_DEL_PIE)


def placeholder_de_foto_oscuro(lienzo, x, y, ancho, alto, etiqueta="FOTO", color_de_fondo="gauchoAzulOmnibot") -> None:
    """Espacio de foto con fondo oscuro (para titulares blancos encima): fondo, 2 diagonales, recuadro y rótulo."""
    rev.rectangulo(lienzo, x, y, ancho, alto, relleno=color_de_fondo)
    rev.regla(lienzo, x, y, x + ancho, y + alto, "gauchoCeleste", 0.35)
    rev.regla(lienzo, x + ancho, y, x, y + alto, "gauchoCeleste", 0.35)
    estilo = dict(rev.estilo_de("rotuloDeFoto"), color="gauchoCremaTomy")   # el rótulo marrón no se lee sobre azul oscuro
    ancho_recuadro = rev._ancho_de_texto(etiqueta.upper(), estilo) + 16
    alto_recuadro = estilo["interlineadoPt"] + 6
    x_recuadro = x + (ancho - ancho_recuadro) / 2
    y_recuadro = y + (alto - alto_recuadro) / 2
    rev.rectangulo(lienzo, x_recuadro, y_recuadro, ancho_recuadro, alto_recuadro, relleno=color_de_fondo)
    rev.caja_de_texto(lienzo, etiqueta, x_recuadro, y_recuadro + 3, ancho_recuadro, estilo, alineacion="centro")


def tamano_para_ocupar_ancho(texto: str, estilo: dict, ancho_objetivo: float) -> float:
    """Tamaño de fuente (pt) con el que `texto` mide `ancho_objetivo`, respetando el tracking del estilo."""
    nombre_de_fuente = rev._nombre_de_fuente_en_reportlab(estilo["tipografia"])
    ancho_a_un_punto = pdfmetrics.stringWidth(texto, nombre_de_fuente, 1)
    return (ancho_objetivo - estilo["trackingPt"] * len(texto)) / ancho_a_un_punto


def dibujar_titular_que_cruza_el_par(lienzo, lineas: list, es_hoja_izquierda: bool, y_superior: float,
                                     estilo: dict, ancho_de_la_primera_linea: float, margen_exterior: float = 36) -> None:
    """Titular que cruza las dos hojas del par: en cada hoja se dibuja el titular completo, recortado por la hoja.

    `lineas` es una lista de (texto, sangria_en_pt): la sangría se mide desde el margen exterior izquierdo del par.
    El tamaño de fuente se ajusta para que la primera línea ocupe `ancho_de_la_primera_linea` (de margen a margen).
    En la hoja derecha el texto arranca desplazado 594 pt a la izquierda, así empalma con la izquierda.
    El texto queda como objeto real que sobresale de la hoja (el clip solo oculta lo que cae afuera).
    """
    tamano = tamano_para_ocupar_ancho(lineas[0][0], estilo, ancho_de_la_primera_linea)
    estilo_ajustado = {**estilo, "tamanoPt": tamano}
    desplazamiento = 0 if es_hoja_izquierda else ANCHO_DE_HOJA_PT
    lienzo.saveState()
    recorte = lienzo.beginPath()
    recorte.rect(0, 0, ANCHO_DE_HOJA_PT, ALTO_DE_HOJA_PT)
    lienzo.clipPath(recorte, stroke=0, fill=0)
    for numero_de_linea, (texto, sangria) in enumerate(lineas):
        x_en_el_par = margen_exterior + sangria
        y_de_la_linea = y_superior + numero_de_linea * estilo["interlineadoPt"]
        rev.caja_de_texto(lienzo, texto, x_en_el_par - desplazamiento, y_de_la_linea, 3000, estilo_ajustado,
                          alineacion="izquierda")
    lienzo.restoreState()


def lista_de_indice(lienzo, x: float, y: float, ancho: float, entradas: list) -> float:
    """Dibuja una columna de índice y devuelve la y donde termina.

    Cada entrada es una tupla:
      ("seccion", numero, texto)                    número y nombre de sección en rojo
      ("simple", numero, titulo)                    una línea: número rojo + título
      ("entrada", numero, titulo, autor, bajada)    número, título, 'por Autor' en cursiva y bajada
      ("subtitulo", texto)                          subtítulo en versalitas, sin número
    """
    ancho_del_numero = 24
    separacion_entre_entradas = 5
    y_actual = y
    for entrada in entradas:
        tipo = entrada[0]
        if tipo == "subtitulo":
            y_actual += 4
            y_actual += rev.caja_de_texto(lienzo, entrada[1], x, y_actual, ancho, "subtituloVersalitas") + 3
            continue
        numero, titulo = entrada[1], entrada[2]
        estilo_del_numero = ESTILO_SECCION_DE_INDICE if tipo == "seccion" else "numeroDeIndice"
        rev.caja_de_texto(lienzo, numero, x, y_actual, ancho_del_numero, estilo_del_numero)
        estilo_del_titulo = ESTILO_SECCION_DE_INDICE if tipo == "seccion" else "entradaDeIndice"
        alto = rev.caja_de_texto(lienzo, titulo, x + ancho_del_numero, y_actual, ancho - ancho_del_numero, estilo_del_titulo)
        if tipo == "entrada":
            autor, bajada = entrada[3], entrada[4]
            alto += rev.caja_de_texto(lienzo, "por " + autor, x + ancho_del_numero, y_actual + alto,
                                      ancho - ancho_del_numero, "autorDeEntrada")
            alto += rev.caja_de_texto(lienzo, bajada, x + ancho_del_numero, y_actual + alto,
                                      ancho - ancho_del_numero, ESTILO_TEXTO_A_LA_IZQUIERDA)
        y_actual += alto + separacion_entre_entradas
    return y_actual
