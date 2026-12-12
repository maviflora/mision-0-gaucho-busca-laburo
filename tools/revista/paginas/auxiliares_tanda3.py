"""Herramientas y estilos propios de la TANDA 3 (pares 14-15, 16-17, 18-19 y contratapa).

Lo general vive en `tools/revista/herramientasDeRevista.py`; acá solo está lo que necesitan estas páginas:

- estilos de texto extra (siempre armados con colores y tipografías de tokens.json),
- el titular que cruza las dos hojas de un par (se dibuja en cada hoja la porción que le toca),
- listas con viñetas o estrellas dibujadas como formas vectoriales,
- medidas de texto (cuántas palabras llenan un alto, qué tamaño hace entrar un texto en un ancho).

Las coordenadas son las de herramientasDeRevista: origen arriba a la izquierda, en pt.
"""
import math

from tools.revista import herramientasDeRevista as rev

ANCHO_DE_HOJA_PT = 594
ALTO_DE_HOJA_PT = 792
ANCHO_DEL_PAR_PT = ANCHO_DE_HOJA_PT * 2
TEXTO_DEL_PIE_CON_FECHA = "Gaucho busca laburo! · AGOSTO 1984"


# ---------------------------------------------------------------------------
# Estilos extra
# ---------------------------------------------------------------------------

def estilo_extra(estilo_base, **cambios) -> dict:
    """Copia un estilo (de tokens.json o de esta tanda) y le cambia lo que se pida (tamaño, color, etc.)."""
    return {**resolver_estilo(estilo_base), **cambios}


def resolver_estilo(estilo) -> dict:
    """Estilo por nombre: primero los extra de esta tanda y si no están, los de tokens.json."""
    if isinstance(estilo, str) and estilo in globals().get("ESTILOS_DE_LA_TANDA", {}):
        return ESTILOS_DE_LA_TANDA[estilo]
    return rev.estilo_de(estilo)


ESTILOS_DE_LA_TANDA = {
    # Rótulo de sección arriba de la página (versalitas espaciadas, centrado).
    "rotuloDeSeccion": estilo_extra("subtituloVersalitas", tamanoPt=7.5, interlineadoPt=9, trackingPt=3,
                                    alineacion="centro"),
    # Título de una nota en columna (serif de texto un poco más grande que el cuerpo).
    "tituloDeNota": estilo_extra("subtituloDeNota", tamanoPt=10.5, interlineadoPt=12),
    # Cargo y organización bajo el nombre del autor de una cita.
    "cargoDeCita": estilo_extra("cuerpo", tipografia="textoRegular", tamanoPt=6.5, interlineadoPt=8,
                                alineacion="centro"),
    # Nombre del autor de la cita (algo más grande que el estilo base).
    "nombreDeCita": estilo_extra("autorDeCita", tamanoPt=7.5, interlineadoPt=9),
    # Texto centrado de pie de aviso (14-15).
    "textoDeAvisoCentrado": estilo_extra("cuerpo", tamanoPt=10, interlineadoPt=12.5, alineacion="centro"),
    # Texto de aviso alineado a la izquierda (14-15, derecha).
    "textoDeAviso": estilo_extra("cuerpo", tamanoPt=10, interlineadoPt=12.5, alineacion="izquierda"),
    # Titular de aviso en sans negra condensada.
    "titularDeAviso": estilo_extra("titularEnorme", tamanoPt=34, interlineadoPt=36, trackingPt=0,
                                   alineacion="izquierda"),
    # Bloque de aviso: encabezado de lista en sans negra (el color se cambia por bloque).
    "encabezadoDeLista": estilo_extra("titularEnorme", tamanoPt=15, interlineadoPt=17, trackingPt=0.4,
                                      alineacion="izquierda"),
    # Subtítulo del aviso de la contratapa-columna (18).
    "subtituloDeAviso": estilo_extra("titularEnorme", tamanoPt=13, interlineadoPt=15, trackingPt=0.3,
                                     alineacion="izquierda"),
    # Texto de lista de aviso (versalitas en negrita con las estrellas).
    "itemDeLista": estilo_extra("cuerpo", tamanoPt=8.5, interlineadoPt=10.5, alineacion="izquierda"),
    "itemDeListaNegrita": estilo_extra("subtituloVersalitas", tamanoPt=8.5, interlineadoPt=10.5, trackingPt=0.3),
    # Letras chicas y gruesas (negro taller: sobre el rojo de la marca da 5.2) dentro de un sello de color.
    "textoDeSello": estilo_extra("subtituloVersalitas", tamanoPt=6.5, interlineadoPt=7.5, color="gauchoTaller",
                                 alineacion="centro", trackingPt=0.4),
    # Título espaciado en la franja negra de un aviso (17).
    "titularEspaciado": estilo_extra("etiquetaSeccion", color="gauchoCremaTomy", tamanoPt=13, interlineadoPt=16, trackingPt=7),
    # Teléfono grande del aviso.
    "telefonoDeAviso": estilo_extra("titularEnorme", tamanoPt=26, interlineadoPt=28, trackingPt=0.4,
                                    color="gauchoMarronSombrero", alineacion="centro"),
    # Mástil de la contratapa (mismo espíritu que el de la tapa: serif gorda, crema sobre fondo oscuro).
    "mastilDeContratapa": estilo_extra("titularSerifGorda", tamanoPt=46, interlineadoPt=50, trackingPt=0,
                                       color="gauchoCremaTomy", alineacion="centro"),
    "rotuloDeContratapa": estilo_extra("pieDePagina", tamanoPt=8, interlineadoPt=10, trackingPt=3,
                                       color="gauchoCremaSucio", alineacion="centro"),
}


def estilo_de_la_tanda(nombre: str, **cambios) -> dict:
    """Estilo extra de la tanda por nombre, con cambios opcionales (por ejemplo `color="gauchoAzulOmnibot"`)."""
    return {**ESTILOS_DE_LA_TANDA[nombre], **cambios}


# ---------------------------------------------------------------------------
# Medidas de texto
# ---------------------------------------------------------------------------

def alto_de_un_parrafo(texto: str, ancho: float, estilo) -> float:
    """Alto que ocupa un párrafo en un ancho dado, sin dibujarlo."""
    estilo = resolver_estilo(estilo)
    return len(rev._dividir_en_lineas(texto, estilo, lambda _numero: ancho)) * estilo["interlineadoPt"]


def palabras_que_llenan(alto: float, ancho: float, estilo="cuerpo", lineas_de_menos: int = 0) -> int:
    """Cantidad de palabras de lorem que llenan `alto` pt en una columna de `ancho` pt (sin pasarse)."""
    estilo = resolver_estilo(estilo)
    lineas_disponibles = int(alto // estilo["interlineadoPt"]) - lineas_de_menos
    palabras = 1
    while alto_de_un_parrafo(rev.lorem(palabras + 1), ancho, estilo) <= lineas_disponibles * estilo["interlineadoPt"]:
        palabras += 1
    return palabras


def tamano_que_hace_entrar(texto: str, ancho_objetivo: float, estilo_base: str, tracking_por_tamano: float) -> float:
    """Mayor tamaño de fuente (pt, de a 0,5) con el que `texto` no pasa de `ancho_objetivo`; el tracking crece con el tamaño."""
    estilo = rev.estilo_de(estilo_base)
    tamano = 10.0
    while True:
        prueba = {**estilo, "tamanoPt": tamano, "trackingPt": tracking_por_tamano * tamano}
        if rev._ancho_de_texto(texto, prueba) > ancho_objetivo:
            return tamano - 0.5
        tamano += 0.5


# ---------------------------------------------------------------------------
# Titular que cruza el par
# ---------------------------------------------------------------------------

def titular_que_cruza_el_par(lienzo, numero_de_hoja: int, lineas: list, y: float, estilo: dict) -> None:
    """Dibuja en UNA hoja la porción que le toca de un titular centrado sobre las dos hojas del par.

    Cada línea es un texto real que sobresale de la hoja; el borde de la hoja lo recorta (clip). La hoja
    izquierda (par) dibuja la línea desde x = 0 y la derecha (impar) desde x = -594 (mismo texto, desplazado).
    """
    desplazamiento_x = 0 if numero_de_hoja % 2 == 0 else -ANCHO_DE_HOJA_PT
    lienzo.saveState()
    recorte = lienzo.beginPath()
    recorte.rect(0, 0, ANCHO_DE_HOJA_PT, ALTO_DE_HOJA_PT)
    lienzo.clipPath(recorte, stroke=0, fill=0)
    for numero_de_linea, linea in enumerate(lineas):
        rev.caja_de_texto(lienzo, linea, desplazamiento_x, y + numero_de_linea * estilo["interlineadoPt"],
                          ANCHO_DEL_PAR_PT, estilo, alineacion="centro")
    lienzo.restoreState()


# ---------------------------------------------------------------------------
# Viñetas y estrellas (formas vectoriales)
# ---------------------------------------------------------------------------

def estrella(lienzo, centro_x: float, centro_y: float, radio: float, relleno: str = "gauchoRojoOjos") -> None:
    """Estrella de 5 puntas como forma vectorial de un solo color (centro_y hacia abajo, como la API)."""
    y_reportlab = ALTO_DE_HOJA_PT - centro_y
    camino = lienzo.beginPath()
    for punta in range(10):
        radio_de_la_punta = radio if punta % 2 == 0 else radio * 0.42
        angulo = math.pi / 2 + punta * math.pi / 5
        x_punta = centro_x + radio_de_la_punta * math.cos(angulo)
        y_punta = y_reportlab + radio_de_la_punta * math.sin(angulo)
        if punta == 0:
            camino.moveTo(x_punta, y_punta)
        else:
            camino.lineTo(x_punta, y_punta)
    camino.close()
    lienzo.setFillColorRGB(*rev.color_rgb(relleno))
    lienzo.drawPath(camino, stroke=0, fill=1)


def lista_con_vinetas(lienzo, items: list, x: float, y: float, ancho: float, estilo, forma: str = "punto",
                      color_de_la_vineta: str = "gauchoAzulOmnibot", separacion: float = 3) -> float:
    """Lista vertical: cada item es una viñeta (forma propia) más un cuadro de texto. Devuelve la y donde termina."""
    estilo = resolver_estilo(estilo)
    sangria = 12
    for item in items:
        centro_y = y + estilo["interlineadoPt"] / 2
        if forma == "estrella":
            estrella(lienzo, x + 4, centro_y, 4.2, color_de_la_vineta)
        else:
            rev.circulo(lienzo, x + 4, centro_y, 1.9, relleno=color_de_la_vineta)
        y += rev.caja_de_texto(lienzo, item, x + sangria, y, ancho - sangria, estilo) + separacion
    return y


# ---------------------------------------------------------------------------
# Nota en columna (reglita roja + título + cuerpo con capitular)
# ---------------------------------------------------------------------------

def nota_en_columna(lienzo, titulo: str, y_final: float, x: float, y: float, ancho: float,
                    con_capitular: bool = True) -> float:
    """Dibuja una nota que llega hasta `y_final`: regla roja corta, título y cuerpo (con capitular).

    La cantidad de palabras del cuerpo se calcula para llenar el alto que queda. Devuelve la y donde termina.
    """
    rev.regla(lienzo, x, y, x + 36, y, "gauchoRojoOjos", 2)
    y += 8
    y += rev.caja_de_texto(lienzo, titulo, x, y, ancho, ESTILOS_DE_LA_TANDA["tituloDeNota"]) + 4
    texto = rev.lorem(palabras_que_llenan(y_final - y, ancho, "cuerpo", lineas_de_menos=1))
    if con_capitular:
        y += rev.caja_con_capitular(lienzo, texto, x, y, ancho)
    else:
        y += rev.caja_de_texto(lienzo, texto, x, y, ancho, "cuerpo")
    return y
