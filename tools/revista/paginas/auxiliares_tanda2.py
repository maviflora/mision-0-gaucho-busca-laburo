"""Herramientas y estilos propios de la tanda 2 (pares 8-9, 10-11 y 12-13).

Complementan a `tools/revista/herramientasDeRevista.py` sin tocarlo. Los estilos nuevos usan
solo colores y tipografías de `tokens.json`. Convención de coordenadas: igual que las
herramientas (origen arriba a la izquierda, `y` crece hacia abajo, todo en pt).
"""
from tools.revista import herramientasDeRevista as rev

ANCHO_DE_HOJA_PT = 594
ALTO_DE_HOJA_PT = 792
# Texto del pie de página de todo el número (fecha de la revista).
TEXTO_DEL_PIE = "Gaucho busca laburo! · Agosto 1984"
# Las dos líneas del titular enorme que cruza el par 10-11 (la grilla va debajo).
LINEAS_DEL_TITULAR_SUPERIOR = ["TITULAR ENORME QUE CRUZA", "EL PAR COMPLETO?"]
# Titular de cierre del par 10-11 (también cruza el borde).
LINEAS_DEL_TITULAR_DE_CIERRE = ["TITULAR DE CIERRE."]


def estilo_nuevo(estilo_base: str, **cambios) -> dict:
    """Copia un estilo de tokens.json cambiando algunos campos (tamaño, color, alineación...)."""
    return {**rev.estilo_de(estilo_base), **cambios}


# ---------------------------------------------------------------------------
# Estilos extra (derivados de los de tokens.json)
# ---------------------------------------------------------------------------

# Titular sans negra condensada que cruza el par 10-11: grande, alineado a la izquierda
# porque quien lo dibuja calcula la posición para centrarlo en el par completo.
ESTILO_TITULAR_CRUZADO = estilo_nuevo("titularEnorme", tamanoPt=78, interlineadoPt=80, alineacion="izquierda")
# Titular de cierre del par 10-11, un poco más chico que el de arriba.
ESTILO_TITULAR_DE_CIERRE = estilo_nuevo("titularEnorme", tamanoPt=66, interlineadoPt=62, alineacion="izquierda")
# Titular del aviso de la página 13, centrado en la hoja.
ESTILO_TITULAR_DE_AVISO = estilo_nuevo("titularEnorme", tamanoPt=48, interlineadoPt=46, alineacion="centro")
# Titular bordo del aviso verde (página 8), serif gorda.
ESTILO_TITULAR_BORDO = estilo_nuevo("titularSerifGorda", tamanoPt=46, interlineadoPt=50, color="gauchoMarronSombrero")
# Nombre de producto del aviso: versalitas rojo bordo, centrado.
ESTILO_MODELO_DE_AVISO = estilo_nuevo("subtituloVersalitas", tamanoPt=11, interlineadoPt=13, color="gauchoMarronSombrero",
                                      alineacion="centro", trackingPt=0.4)
# Subtítulo en negrita de un aviso (la frase destacada bajo el titular), centrado.
ESTILO_SUBTITULO_DE_AVISO = estilo_nuevo("subtituloVersalitas", tamanoPt=10, interlineadoPt=12, trackingPt=0.3,
                                         alineacion="centro")
# Teléfono o cifra grande en rojo bordo (pie del aviso verde).
ESTILO_TELEFONO_DE_AVISO = estilo_nuevo("precioDeAviso", tamanoPt=14, interlineadoPt=16, color="gauchoMarronSombrero",
                                        alineacion="centro")
# Precio dentro de la caja lateral del aviso (más chico que `precioDeAviso`).
ESTILO_PRECIO_CHICO = estilo_nuevo("cuerpo", tamanoPt=9.5, interlineadoPt=11.5, alineacion="centro")
# Rótulo de aviso con letras muy espaciadas (por ejemplo la franja superior del aviso verde).
ESTILO_ROTULO_DE_AVISO = estilo_nuevo("pieDePagina", tamanoPt=8, interlineadoPt=10, trackingPt=4, alineacion="centro")
# Texto de aviso centrado y chico (letra de las condiciones).
ESTILO_TEXTO_CENTRADO_CHICO = estilo_nuevo("textoLegal", tamanoPt=6.5, interlineadoPt=8, alineacion="centro")
# Subtítulo de columna centrado en negrita (para cabeceras de cajas).
ESTILO_CABECERA_DE_CAJA = estilo_nuevo("subtituloVersalitas", tamanoPt=7.5, interlineadoPt=9.5, alineacion="centro")
# Subtítulo de la nota principal (negrita, más grande que el cuerpo).
ESTILO_TITULAR_DE_NOTA = estilo_nuevo("subtituloVersalitas", tamanoPt=12.5, interlineadoPt=15, trackingPt=0,
                                      mayusculas=False)
# Título de recuadro amarillo (negrita).
ESTILO_TITULO_DE_RECUADRO = estilo_nuevo("subtituloVersalitas", tamanoPt=12.5, interlineadoPt=15, trackingPt=0,
                                         mayusculas=False)
# Cuerpo un poco más grande que `cuerpo` (columnas de aviso y pie de la grilla).
ESTILO_CUERPO_GRANDE = estilo_nuevo("cuerpo", tamanoPt=9.5, interlineadoPt=12, alineacion="izquierda")
# Cuerpo a bandera (sin justificar) para columnas angostas de aviso.
ESTILO_CUERPO_A_BANDERA = estilo_nuevo("cuerpo", alineacion="izquierda")
# Capitular negra (la del aviso de la página 13).
ESTILO_CAPITULAR_NEGRA = estilo_nuevo("capitular", color="gauchoTaller", tamanoPt=36)
# Texto destacado del evento entre dos logos (sans negra condensada chica, centrada).
ESTILO_TEXTO_DEL_EVENTO = estilo_nuevo("titularEnorme", tamanoPt=16, interlineadoPt=18, alineacion="centro")
# Epígrafe que cierra una columna ("continúa"), alineado a la derecha.
ESTILO_CONTINUA = estilo_nuevo("epigrafe", alineacion="derecha")
# Línea de nota al pie de un aviso (centrada, chica).
ESTILO_NOTA_DE_AVISO = estilo_nuevo("epigrafe", alineacion="centro")


# ---------------------------------------------------------------------------
# Texto de relleno que llena un hueco
# ---------------------------------------------------------------------------

def lorem_con_palabras(cantidad_de_palabras: int) -> str:
    """Atajo de `rev.lorem` (la misma cantidad de palabras siempre da el mismo texto)."""
    return rev.lorem(cantidad_de_palabras)


def lorem_que_llena(ancho: float, alto: float, estilo="cuerpo", lineas_de_menos: int = 0) -> str:
    """El lorem más largo que entra en un cuadro de `ancho` x `alto` pt con ese estilo.

    `lineas_de_menos` deja líneas libres (por ejemplo 1 si el párrafo lleva capitular y sangrías).
    """
    estilo = rev.estilo_de(estilo)
    lineas_que_entran = int(alto // estilo["interlineadoPt"]) - lineas_de_menos
    mejor_texto = ""
    for cantidad_de_palabras in range(1, 2000):
        texto = lorem_con_palabras(cantidad_de_palabras)
        lineas = rev._dividir_en_lineas(texto, estilo, lambda _numero: ancho)
        if len(lineas) > lineas_que_entran:
            break
        mejor_texto = texto
    return mejor_texto


# ---------------------------------------------------------------------------
# Titular que cruza el par
# ---------------------------------------------------------------------------

def titular_que_cruza_el_par(lienzo, lineas: list, numero_de_pagina: int, y_superior: float, estilo) -> None:
    """Dibuja la porción de la hoja de un titular centrado en el par completo (1188 pt de ancho).

    Cada línea es un texto real y completo, desplazado según la hoja (izquierda = par, derecha = impar) y
    recortado al borde de la hoja: en la izquierda se corta en el borde derecho y en la derecha arranca
    en el borde izquierdo. En el editor el texto sobresale de la hoja, y está bien.
    """
    estilo = rev.estilo_de(estilo)
    ancho_del_par = ANCHO_DE_HOJA_PT * 2
    desplazamiento_de_la_hoja = 0 if numero_de_pagina % 2 == 0 else ANCHO_DE_HOJA_PT
    for numero_de_linea, linea in enumerate(lineas):
        ancho_de_la_linea = rev._ancho_de_texto(linea.upper() if estilo.get("mayusculas") else linea, estilo)
        x_en_el_par = (ancho_del_par - ancho_de_la_linea) / 2
        x_en_la_hoja = x_en_el_par - desplazamiento_de_la_hoja
        if x_en_la_hoja + ancho_de_la_linea <= 0 or x_en_la_hoja >= ANCHO_DE_HOJA_PT:
            continue   # esta línea no toca esta hoja
        lienzo.saveState()
        recorte = lienzo.beginPath()
        recorte.rect(0, 0, ANCHO_DE_HOJA_PT, ALTO_DE_HOJA_PT)
        lienzo.clipPath(recorte, stroke=0, fill=0)
        rev.caja_de_texto(lienzo, linea, x_en_la_hoja, y_superior + numero_de_linea * estilo["interlineadoPt"],
                          ancho_de_la_linea + 4, estilo, alineacion="izquierda")
        lienzo.restoreState()


# ---------------------------------------------------------------------------
# Formas y cajas
# ---------------------------------------------------------------------------

def triangulo(lienzo, punto_1: tuple, punto_2: tuple, punto_3: tuple, relleno: str) -> None:
    """Triángulo de color plano, con los vértices dados como (x, y) desde arriba a la izquierda."""
    lienzo.setFillColorRGB(*rev.color_rgb(relleno))
    camino = lienzo.beginPath()
    camino.moveTo(punto_1[0], ALTO_DE_HOJA_PT - punto_1[1])
    camino.lineTo(punto_2[0], ALTO_DE_HOJA_PT - punto_2[1])
    camino.lineTo(punto_3[0], ALTO_DE_HOJA_PT - punto_3[1])
    camino.close()
    lienzo.drawPath(camino, stroke=0, fill=1)


def regla_corta_roja(lienzo, x: float, y: float, ancho: float = 50, grosor: float = 3, color="gauchoRojoOjos") -> None:
    """La regla roja corta que va sobre el subtítulo de una nota (una forma propia)."""
    rev.regla(lienzo, x, y, x + ancho, y, color, grosor)


def columna_de_parrafos(lienzo, cantidades_de_palabras: list, x: float, y: float, ancho: float, estilo="cuerpo",
                        con_capitular=False, estilo_de_la_capitular="capitular", aire_entre_parrafos: float = 5) -> float:
    """Apila párrafos de lorem (uno por cuadro de texto) y devuelve la `y` donde termina el último.

    Si `con_capitular`, el primero abre con capitular. Cada elemento de la lista es la cantidad de palabras.
    """
    y_actual = y
    for indice, cantidad in enumerate(cantidades_de_palabras):
        texto = lorem_con_palabras(cantidad)
        if indice == 0 and con_capitular:
            y_actual += rev.caja_con_capitular(lienzo, texto, x, y_actual, ancho, estilo,
                                               estilo_de_la_capitular=estilo_de_la_capitular)
        else:
            y_actual += rev.caja_de_texto(lienzo, texto, x, y_actual, ancho, estilo)
        y_actual += aire_entre_parrafos
    return y_actual - aire_entre_parrafos


def pie_de_la_revista(lienzo, numero_de_pagina: int) -> None:
    """Pie con el número de página y la fecha del número (todas las hojas lo llevan)."""
    rev.numero_de_pagina_y_pie(lienzo, numero_de_pagina, TEXTO_DEL_PIE)


def fondo_de_papel(lienzo) -> None:
    """Rectángulo de papel que cubre la hoja (el fondo es una forma propia, fácil de borrar o cambiar)."""
    rev.rectangulo(lienzo, 0, 0, ANCHO_DE_HOJA_PT, ALTO_DE_HOJA_PT, relleno="gauchoCremaTomy")


def parrafos_por_lineas(lienzo, lineas_por_parrafo: list, x: float, y: float, ancho: float,
                        con_capitular: bool = False, estilo_de_la_capitular="capitular",
                        aire_entre_parrafos: float = 5) -> float:
    """Apila párrafos de lorem que ocupan (como máximo) esa cantidad de líneas de cuerpo cada uno.

    Sirve para que las columnas terminen en un alto previsible. Si `con_capitular`, el primer párrafo abre
    con capitular. Devuelve la `y` donde termina el último párrafo.
    """
    interlineado = rev.estilo_de("cuerpo")["interlineadoPt"]
    y_actual = y
    for indice, cantidad_de_lineas in enumerate(lineas_por_parrafo):
        alto = cantidad_de_lineas * interlineado
        if indice == 0 and con_capitular:
            texto = lorem_que_llena(ancho, alto, "cuerpoCapitular", lineas_de_menos=1)
            rev.caja_con_capitular(lienzo, texto, x, y_actual, ancho, estilo_de_la_capitular=estilo_de_la_capitular)
        else:
            texto = lorem_que_llena(ancho, alto, "cuerpo")
            rev.caja_de_texto(lienzo, texto, x, y_actual, ancho, "cuerpo")
        y_actual += alto + aire_entre_parrafos
    return y_actual - aire_entre_parrafos
