"""Página 20: contratapa (hoja izquierda que cierra la revista). No tiene referencia.

Fondo de color de la paleta Gaucho (azul Omnibot), un sello chico, el rótulo del tema y el mástil
"Gaucho busca laburo!" como texto real (el mismo título que la tapa, sin imágenes).
"""
from tools.revista import herramientasDeRevista as rev
from tools.revista.paginas import auxiliares_tanda3 as aux

CENTRO_X_PT = aux.ANCHO_DE_HOJA_PT / 2
ANCHO_DEL_MASTIL_PT = 500
Y_DEL_MASTIL_PT = 300
RADIO_DEL_SELLO_PT = 34
CENTRO_Y_DEL_SELLO_PT = 190


def dibujar_pagina_20(lienzo) -> None:
    """Dibuja la contratapa: fondo azul, sello solar, mástil, rótulo del tema y fecha."""
    rev.rectangulo(lienzo, 0, 0, aux.ANCHO_DE_HOJA_PT, aux.ALTO_DE_HOJA_PT, relleno="gauchoAzulOmnibot")

    # Sello chico: círculo solar con un aro de crema y un rótulo adentro.
    rev.circulo(lienzo, CENTRO_X_PT, CENTRO_Y_DEL_SELLO_PT, RADIO_DEL_SELLO_PT + 5, borde="gauchoCremaTomy",
                grosor_borde=1)
    rev.circulo(lienzo, CENTRO_X_PT, CENTRO_Y_DEL_SELLO_PT, RADIO_DEL_SELLO_PT, relleno="gauchoSol")
    rev.caja_de_texto(lienzo, "SELLO DE EJEMPLO", CENTRO_X_PT - 24, CENTRO_Y_DEL_SELLO_PT - 8, 48,
                      aux.estilo_de_la_tanda("textoDeSello", color="gauchoTaller"))

    # Mástil: el título de la tapa, en serif gorda crema sobre azul, entre dos reglas.
    rev.regla(lienzo, 48, Y_DEL_MASTIL_PT - 18, aux.ANCHO_DE_HOJA_PT - 48, Y_DEL_MASTIL_PT - 18, "gauchoRojoOjos", 2)
    rev.caja_de_texto(lienzo, "Gaucho busca laburo!", (aux.ANCHO_DE_HOJA_PT - ANCHO_DEL_MASTIL_PT) / 2,
                      Y_DEL_MASTIL_PT, ANCHO_DEL_MASTIL_PT, _estilo_del_mastil())
    rev.regla(lienzo, 48, Y_DEL_MASTIL_PT + 70, aux.ANCHO_DE_HOJA_PT - 48, Y_DEL_MASTIL_PT + 70, "gauchoRojoOjos", 2)

    # Rótulo del tema y fecha.
    rev.caja_de_texto(lienzo, "Búsqueda laboral", 48, Y_DEL_MASTIL_PT + 90, aux.ANCHO_DE_HOJA_PT - 96,
                      aux.ESTILOS_DE_LA_TANDA["rotuloDeContratapa"])
    rev.caja_de_texto(lienzo, "AGOSTO 1984", 48, 700, aux.ANCHO_DE_HOJA_PT - 96,
                      aux.ESTILOS_DE_LA_TANDA["rotuloDeContratapa"])


def _estilo_del_mastil() -> dict:
    """Serif gorda crema; el tamaño hace entrar el título en una sola línea de ANCHO_DEL_MASTIL_PT."""
    tamano = aux.tamano_que_hace_entrar("Gaucho busca laburo!", ANCHO_DEL_MASTIL_PT - 10, "titularSerifGorda", 0)
    return aux.estilo_de_la_tanda("mastilDeContratapa", tamanoPt=tamano, interlineadoPt=round(tamano * 1.2))
