"""Página 1: la tapa de la revista.

La tapa es la imagen docs/revista/portadas/portadaEquipoV5.png (1536 x 2048, proporción 3:4) a sangre completa.
El título, la fecha, el precio y la etiqueta "Discovery y Cultura" ya están pintados
en la imagen, así que no se agrega texto encima (no se duplica). Es la única página con una imagen grande.
"""
from tools.revista import herramientasDeRevista as rev

RUTA_DE_LA_TAPA = rev.RAIZ_DEL_REPO / "docs" / "revista" / "portadas" / "portadaEquipoV5.png"


def dibujar_pagina_01(lienzo) -> None:
    """Dibuja la tapa como UNA imagen suelta de 594 x 792 pt, sin recortes (no llama a showPage)."""
    ancho = rev.cargar_tokens()["pagina"]["anchoPt"]
    alto = rev.cargar_tokens()["pagina"]["altoPt"]
    lienzo.drawImage(str(RUTA_DE_LA_TAPA), 0, 0, width=ancho, height=alto)
