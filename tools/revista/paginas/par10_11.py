"""Par 10-11 de la revista. Referencia: docs/revista/referencias/maquetas/paginas10-11_titular_negro_y_grilla.png

Aviso de doble página: titular de sans negra condensada (Anton) en dos líneas que cruza las dos hojas,
grilla de 8 imágenes (2 filas x 4 columnas, 2 por fila en cada hoja) con epígrafe, titular de cierre que
también cruza el par y, al pie, texto en columnas (hoja izquierda) y texto con dos logos (hoja derecha).

Cada función dibuja UNA hoja de 594 x 792 pt y no llama a showPage(). Todo es lorem ipsum y rótulos neutros.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda2 as aux

# Posición vertical del titular de arriba, de las dos filas de fotos y del titular de cierre.
Y_DEL_TITULAR_SUPERIOR = 16
Y_DE_LAS_FILAS = (176, 376)
Y_DEL_TITULAR_DE_CIERRE = 572
Y_DEL_TEXTO_DEL_PIE = 648
ALTO_DEL_TEXTO_DEL_PIE = 84
ANCHO_DE_FOTO, ALTO_DE_FOTO = 222, 150
DISTANCIA_DEL_EPIGRAFE_A_LA_FOTO = 6
# Posición x de las dos columnas de cada hoja: el margen interior (hacia el lomo) es más grande que el exterior.
X_DE_LAS_COLUMNAS = {10: (48, 294), 11: (78, 324)}


def dibujar_pagina_10(lienzo) -> None:
    """Hoja izquierda: mitad izquierda del titular, 4 imágenes y dos columnas de texto."""
    _dibujar_hoja(lienzo, 10)
    x_primera, x_segunda = X_DE_LAS_COLUMNAS[10]
    _texto_del_pie(lienzo, x_primera)
    _texto_del_pie(lienzo, x_segunda)


def dibujar_pagina_11(lienzo) -> None:
    """Hoja derecha: mitad derecha del titular, 4 imágenes, una columna de texto y dos logos."""
    _dibujar_hoja(lienzo, 11)
    x_primera, x_segunda = X_DE_LAS_COLUMNAS[11]
    _texto_del_pie(lienzo, x_primera)
    ancho_de_logo = 105
    rev.placeholder_de_foto(lienzo, x_segunda, Y_DEL_TEXTO_DEL_PIE, ancho_de_logo, 56, "LOGO")
    rev.placeholder_de_foto(lienzo, x_segunda + ancho_de_logo + 12, Y_DEL_TEXTO_DEL_PIE, ancho_de_logo, 56, "LOGO")


def _dibujar_hoja(lienzo, numero_de_pagina: int) -> None:
    """Lo que tienen en común las dos hojas: papel, titulares que cruzan, grilla de fotos y pie."""
    aux.fondo_de_papel(lienzo)
    aux.titular_que_cruza_el_par(lienzo, aux.LINEAS_DEL_TITULAR_SUPERIOR, numero_de_pagina,
                                 Y_DEL_TITULAR_SUPERIOR, aux.ESTILO_TITULAR_CRUZADO)
    for y_de_la_fila in Y_DE_LAS_FILAS:
        for x_de_la_columna in X_DE_LAS_COLUMNAS[numero_de_pagina]:
            _foto_con_epigrafe(lienzo, x_de_la_columna, y_de_la_fila)
    aux.titular_que_cruza_el_par(lienzo, aux.LINEAS_DEL_TITULAR_DE_CIERRE, numero_de_pagina,
                                 Y_DEL_TITULAR_DE_CIERRE, aux.ESTILO_TITULAR_DE_CIERRE)
    aux.pie_de_la_revista(lienzo, numero_de_pagina)


def _foto_con_epigrafe(lienzo, x: float, y: float) -> None:
    """Un espacio de foto con su epígrafe en cursiva debajo (dos objetos: foto y texto)."""
    rev.placeholder_de_foto(lienzo, x, y, ANCHO_DE_FOTO, ALTO_DE_FOTO)
    rev.caja_de_texto(lienzo, "Epígrafe de la foto. " + aux.lorem_con_palabras(14), x,
                      y + ALTO_DE_FOTO + DISTANCIA_DEL_EPIGRAFE_A_LA_FOTO, ANCHO_DE_FOTO, "epigrafe")


def _texto_del_pie(lienzo, x: float) -> None:
    """Una columna de texto de cuerpo grande al pie, tan larga como entre."""
    texto = aux.lorem_que_llena(ANCHO_DE_FOTO, ALTO_DEL_TEXTO_DEL_PIE, aux.ESTILO_CUERPO_GRANDE)
    rev.caja_de_texto(lienzo, texto, x, Y_DEL_TEXTO_DEL_PIE, ANCHO_DE_FOTO, aux.ESTILO_CUERPO_GRANDE)
