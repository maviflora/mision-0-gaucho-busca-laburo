"""Páginas 4-5: foto a sangre con titular blanco (izquierda) y aviso grande (derecha).
Referencia: docs/revista/referencias/maquetas/paginas04-05_foto_y_aviso_grande.png

Izquierda (4): foto a sangre completa y titular blanco arriba. Derecha (5): titular enorme centrado,
sello circular azul, columna con nombre de producto y caja con subtítulo, foto de producto, 2 columnas
de texto, tabla chica, foto de accesorio y letra legal al pie.
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda1 as aux


def dibujar_pagina_04(lienzo) -> None:
    """Hoja izquierda: una foto a sangre completa (placeholder oscuro) con titular blanco."""
    aux.placeholder_de_foto_oscuro(lienzo, 0, 0, 594, 792, "FOTO A SANGRE")
    rev.caja_de_texto(lienzo, "Titular blanco sobre la foto", 36, 40, 420, aux.ESTILO_TITULAR_BLANCO_SOBRE_FOTO)
    rev.caja_de_texto(lienzo, "Foto: Autor", 36, 770, 200, aux.ESTILO_CREDITO_BLANCO)


def _tabla_de_datos(lienzo, x: float, y: float, ancho: float) -> float:
    """Tabla chica de 5 filas x 3 columnas: marco, filetes y una celda de texto por dato. Devuelve su alto."""
    filas, columnas = 5, 3
    alto_de_fila = 12
    ancho_de_columna = ancho / columnas
    rev.rectangulo(lienzo, x, y, ancho, alto_de_fila * filas + 4, borde="gauchoTaller", grosor_borde=0.6)
    for numero_de_fila in range(filas):
        y_de_la_fila = y + 3 + numero_de_fila * alto_de_fila
        if numero_de_fila > 0:
            rev.regla(lienzo, x, y_de_la_fila - 1.5, x + ancho, y_de_la_fila - 1.5, "filete", 0.3)
        for numero_de_columna in range(columnas):
            texto = ("Rubro", "Dato A", "Dato B")[numero_de_columna] if numero_de_fila == 0 else (
                f"Fila {numero_de_fila}", f"{numero_de_fila * 7}", f"{numero_de_fila * 9}")[numero_de_columna]
            rev.caja_de_texto(lienzo, texto, x + 3 + numero_de_columna * ancho_de_columna, y_de_la_fila,
                              ancho_de_columna - 4, aux.ESTILO_CELDA_DE_TABLA)
    return alto_de_fila * filas + 4


def dibujar_pagina_05(lienzo) -> None:
    """Hoja derecha: aviso grande."""
    rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCremaTomy")
    # Titular enorme en dos líneas y sello circular azul arriba a la derecha.
    rev.caja_de_texto(lienzo, "Titular de aviso, $0000", 48, 44, 400, aux.ESTILO_TITULAR_DE_AVISO)
    rev.circulo(lienzo, 504, 118, 34, relleno="gauchoAzulOmnibot")
    rev.caja_de_texto(lienzo, "Texto del sello circular", 480, 100, 48, aux.ESTILO_TEXTO_DE_SELLO)

    # Columna izquierda: nombre de producto, logo, caja con subtítulo.
    rev.caja_de_texto(lienzo, "Nombre del producto", 48, 246, 180, aux.ESTILO_NOMBRE_DE_PRODUCTO)
    rev.placeholder_de_foto(lienzo, 48, 290, 110, 30, "LOGO")
    rev.rectangulo(lienzo, 48, 338, 180, 54, borde="gauchoTaller", grosor_borde=0.9)
    rev.caja_de_texto(lienzo, "Subtítulo de ejemplo para el aviso", 56, 346, 164, aux.ESTILO_SUBTITULO_DE_AVISO)
    # Foto de producto a la derecha del titular.
    rev.placeholder_de_foto(lienzo, 240, 237, 318, 167, "FOTO DE PRODUCTO")

    # Dos columnas de texto (cuadros separados) y una columna angosta con tabla y foto chica.
    rev.columnas_de_texto(lienzo, [rev.lorem(120), rev.lorem(100), rev.lorem(80)], 48, 424, 384, 2, "cuerpo")
    rev.caja_de_texto(lienzo, "0-800-000-0000", 48, 702, 180, aux.ESTILO_TELEFONO_DE_AVISO)
    rev.regla(lienzo, 444, 424, 558, 424, "gauchoTaller", 0.6)
    alto_de_la_tabla = _tabla_de_datos(lienzo, 444, 430, 114)
    rev.caja_de_texto(lienzo, "Subtítulo en cursiva", 444, 430 + alto_de_la_tabla + 14, 114, aux.ESTILO_DESTACADO_ITALICO)
    rev.placeholder_de_foto(lienzo, 444, 548, 114, 80, "FOTO")
    rev.caja_de_texto(lienzo, "Disponible en los comercios adheridos:", 444, 640, 114, "epigrafe")
    rev.rectangulo(lienzo, 444, 664, 114, 28, borde="gauchoTaller", grosor_borde=0.6)
    rev.caja_de_texto(lienzo, "LOGOS DE COMERCIOS", 444, 673, 114, aux.ESTILO_CELDA_DE_TABLA, alineacion="centro")

    # Letra legal al pie y fecha.
    rev.columnas_de_texto(lienzo, [rev.lorem(95)], 48, 732, 510, 1, "textoLegal")
    aux.pie_de_pagina(lienzo, 5)
