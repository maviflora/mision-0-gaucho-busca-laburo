"""Herramientas comunes para dibujar la revista "Gaucho busca laburo!" en un PDF editable.

Todo lo que dibujan estas funciones está pensado para que Canva (u otro editor) lo importe
como objetos sueltos: texto real con la fuente incrustada (nunca curvas), formas vectoriales
con colores RGB planos, nada rasterizado y sin transparencias. Cada elemento es un dibujo propio.

CÓMO SE USA (ejemplo mínimo)
----------------------------
    from tools.revista import herramientasDeRevista as rev

    lienzo = rev.nuevo_pdf("salida.pdf", "Mi PDF")          # un lienzo reportlab ya configurado
    rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCremaTomy")   # fondo de la página
    rev.caja_de_texto(lienzo, "TITULAR", 48, 60, 400, "titularEnorme")
    rev.columnas_de_texto(lienzo, [rev.lorem(120)], 48, 200, 510, 3, "cuerpo")
    rev.numero_de_pagina_y_pie(lienzo, 3)
    lienzo.showPage()   # termina la página (lo hace quien arma la página, no estas funciones)
    lienzo.save()

COORDENADAS
-----------
Todas las funciones usan puntos (pt) con el origen en la ESQUINA SUPERIOR IZQUIERDA de la hoja:
`x` crece hacia la derecha e `y` crece hacia abajo (como en Canva). La hoja mide 594 x 792 pt.
Un rectángulo, caja o círculo se ubica por su esquina superior izquierda (círculo: por su centro).
Los nombres de colores (`"gauchoRojoOjos"`) y de estilos (`"cuerpo"`) salen de
docs/revista/base/tokens.json; ahí está la lista completa.

API (lo que usan las páginas)
-----------------------------
    cargar_tokens(ruta=None) -> dict                      tokens.json ya leído (se guarda en memoria)
    registrar_fuentes()                                   registra las fuentes en reportlab (lo hace nuevo_pdf)
    nuevo_pdf(ruta, titulo) -> Canvas                     lienzo de 594x792 con las fuentes registradas
    color_rgb(nombre) -> (r, g, b) entre 0 y 1            color de los tokens
    estilo_de(nombre) -> dict                             estilo de texto de los tokens
    columnas_de_la_grilla(n, numero_de_pagina)            [(x, ancho)] de las n columnas, con márgenes espejados
    caja_de_texto(c, texto, x, y, ancho, estilo, alineacion=None) -> alto usado
    caja_con_capitular(c, texto, x, y, ancho, estilo="cuerpoCapitular") -> alto usado
    capitular(c, letra, x, y_linea_base, estilo="capitular") -> ancho que ocupa (con aire)
    columnas_de_texto(c, parrafos, x, y, ancho_total, columnas, estilo, medianil=None, alto_maximo=None)
                                                          -> lista con el alto usado por cada columna
    regla(c, x1, y1, x2, y2, color, grosor)               línea
    rectangulo(c, x, y, ancho, alto, relleno=None, borde=None, grosor_borde=0.75)
    circulo(c, centro_x, centro_y, radio, relleno=None, borde=None, grosor_borde=0.75)
    cintillo_de_seccion(c, texto, x, y, ancho, alto=14)   rectángulo rojo + etiqueta blanca (WHAT'S NEW)
    placeholder_de_foto(c, x, y, ancho, alto, etiqueta="FOTO")
                                                          rectángulo gris-crema + cruz diagonal fina + rótulo
    numero_de_pagina_y_pie(c, numero_de_pagina, texto_pie=...)   pie espejado según página par o impar
    lorem(n_palabras) -> str                              texto de relleno determinístico

REGLAS PARA CANVA (cumplidas por estas funciones)
-------------------------------------------------
1. Un párrafo = un objeto de texto (una sola caja con salto de línea automático).
2. Las columnas son cuadros de texto separados, uno por columna (no un cuadro cortado a mano).
3. Regla, caja, círculo, placeholder = formas propias. El placeholder son 5 objetos: rectángulo,
   las 2 diagonales, el recuadro del rótulo y el texto "FOTO".
4. El texto nunca se convierte a curvas; los nombres de fuente son los PostScript de Google Fonts.
5. Los colores son RGB planos tomados de tokens.json; no se usa transparencia.
6. Las funciones NO llaman a showPage(): quien arma la página lo hace.
7. Los estilos con "mayusculas": true convierten el texto a mayúsculas al dibujar.
"""
import json
import math
from pathlib import Path

from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as reportlab_canvas

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent.parent
RUTA_DE_TOKENS = RAIZ_DEL_REPO / "docs" / "revista" / "base" / "tokens.json"
CARPETA_DE_FUENTES = RAIZ_DEL_REPO / "docs" / "revista" / "base" / "fuentes"

# Distancia (en pt) entre el texto de una línea y la capitular que lo acompaña.
AIRE_JUNTO_A_LA_CAPITULAR_PT = 3
# Fracción del tamaño de fuente que sube la letra desde la línea base hasta la altura de mayúscula (aprox.).
ALTURA_DE_LA_LETRA_SOBRE_LA_LINEA_BASE = 0.8

_tokens_en_memoria = {}


# ---------------------------------------------------------------------------
# Tokens, colores, estilos y fuentes
# ---------------------------------------------------------------------------

def cargar_tokens(ruta=None) -> dict:
    """Lee tokens.json. Con la ruta por defecto lo guarda en memoria para no leerlo cada vez."""
    ruta_del_archivo = Path(ruta) if ruta else RUTA_DE_TOKENS
    if ruta_del_archivo not in _tokens_en_memoria:
        _tokens_en_memoria[ruta_del_archivo] = json.loads(ruta_del_archivo.read_text(encoding="utf-8"))
    return _tokens_en_memoria[ruta_del_archivo]


def color_rgb(nombre_de_color: str) -> tuple:
    """Devuelve el color como (r, g, b) con cada canal entre 0 y 1, que es lo que pide reportlab."""
    for color in cargar_tokens()["colores"]:
        if color["nombre"] == nombre_de_color:
            return tuple(canal / 255 for canal in color["rgb"])
    raise KeyError(f"No existe el color '{nombre_de_color}' en tokens.json")


def estilo_de(nombre_de_estilo) -> dict:
    """Devuelve el estilo de texto por nombre (o el mismo diccionario si ya se pasó uno armado)."""
    if isinstance(nombre_de_estilo, dict):
        return nombre_de_estilo
    estilos = cargar_tokens()["estilosDeTexto"]
    if nombre_de_estilo not in estilos:
        raise KeyError(f"No existe el estilo '{nombre_de_estilo}'. Hay: {', '.join(estilos)}")
    return estilos[nombre_de_estilo]


def _tipografia_de(clave_de_tipografia: str) -> dict:
    for tipografia in cargar_tokens()["tipografias"]:
        if tipografia["clave"] == clave_de_tipografia:
            return tipografia
    raise KeyError(f"No existe la tipografía '{clave_de_tipografia}' en tokens.json")


def ruta_de_fuente(clave_de_tipografia: str) -> Path:
    """Ruta del archivo .ttf de una tipografía (por su clave de tokens.json)."""
    return CARPETA_DE_FUENTES / _tipografia_de(clave_de_tipografia)["archivo"]


def _nombre_de_fuente_en_reportlab(clave_de_tipografia: str) -> str:
    """Nombre con el que se registra la fuente en reportlab: el PostScript de Google Fonts."""
    return _tipografia_de(clave_de_tipografia)["nombrePostScript"]


def registrar_fuentes() -> None:
    """Registra en reportlab todas las fuentes de tokens.json (se puede llamar muchas veces)."""
    ya_registradas = pdfmetrics.getRegisteredFontNames()
    for tipografia in cargar_tokens()["tipografias"]:
        nombre = tipografia["nombrePostScript"]
        if nombre not in ya_registradas:
            pdfmetrics.registerFont(TTFont(nombre, str(ruta_de_fuente(tipografia["clave"]))))


def nuevo_pdf(ruta_del_pdf, titulo: str):
    """Crea un lienzo de reportlab de 594x792 pt con las fuentes registradas.

    Se arranca con una fuente incrustada (no la Helvetica estándar de reportlab) para que ninguna
    página declare una fuente sin incrustar. `invariant=1` hace que el PDF salga igual cada vez.
    """
    registrar_fuentes()
    pagina = cargar_tokens()["pagina"]
    lienzo = reportlab_canvas.Canvas(
        str(ruta_del_pdf),
        pagesize=(pagina["anchoPt"], pagina["altoPt"]),
        initialFontName=_nombre_de_fuente_en_reportlab("textoRegular"),
        initialFontSize=8.5,
        invariant=1,
    )
    lienzo.setTitle(titulo)
    lienzo.setAuthor("Gaucho busca laburo!")
    return lienzo


def columnas_de_la_grilla(cantidad_de_columnas: int, numero_de_pagina: int) -> list:
    """Posición [(x, ancho), ...] de las columnas de la grilla, con márgenes espejados.

    En las hojas impares (derechas) el margen interior está a la izquierda; en las pares, el exterior.
    """
    tokens = cargar_tokens()
    margenes = tokens["pagina"]["margenes"]
    medianil = tokens["grilla"]["medianilPt"]
    margen_izquierdo = margenes["interiorPt"] if numero_de_pagina % 2 == 1 else margenes["exteriorPt"]
    ancho_util = tokens["pagina"]["anchoPt"] - margenes["interiorPt"] - margenes["exteriorPt"]
    ancho_de_columna = (ancho_util - medianil * (cantidad_de_columnas - 1)) / cantidad_de_columnas
    return [(margen_izquierdo + indice * (ancho_de_columna + medianil), ancho_de_columna)
            for indice in range(cantidad_de_columnas)]


# ---------------------------------------------------------------------------
# Texto
# ---------------------------------------------------------------------------

def _alto_de_hoja() -> float:
    return cargar_tokens()["pagina"]["altoPt"]


def _ancho_de_texto(texto: str, estilo: dict) -> float:
    """Ancho en pt de un texto con la fuente, el tamaño y el tracking del estilo."""
    nombre_de_fuente = _nombre_de_fuente_en_reportlab(estilo["tipografia"])
    return pdfmetrics.stringWidth(texto, nombre_de_fuente, estilo["tamanoPt"]) + estilo["trackingPt"] * len(texto)


def _dividir_en_lineas(texto: str, estilo: dict, ancho_de_cada_linea) -> list:
    """Parte el texto en líneas que entren en el ancho. `ancho_de_cada_linea(numero)` da el ancho de la línea."""
    if estilo.get("mayusculas"):
        texto = texto.upper()
    lineas, linea_actual = [], ""
    for palabra in texto.split():
        candidata = f"{linea_actual} {palabra}" if linea_actual else palabra
        cabe = _ancho_de_texto(candidata, estilo) <= ancho_de_cada_linea(len(lineas))
        if cabe or not linea_actual:   # una palabra más larga que la línea va sola, no se corta
            linea_actual = candidata
        else:
            lineas.append(linea_actual)
            linea_actual = palabra
    if linea_actual:
        lineas.append(linea_actual)
    return lineas


def _linea_base_de_la_linea(y_superior: float, numero_de_linea: int, estilo: dict) -> float:
    """Distancia desde arriba de la hoja hasta la línea base de la línea `numero_de_linea` (0 = primera)."""
    sobrante_de_interlineado = (estilo["interlineadoPt"] - estilo["tamanoPt"]) / 2
    return (y_superior + sobrante_de_interlineado
            + estilo["tamanoPt"] * ALTURA_DE_LA_LETRA_SOBRE_LA_LINEA_BASE
            + numero_de_linea * estilo["interlineadoPt"])


def _dibujar_lineas(lienzo, lineas: list, x: float, y_superior: float, ancho: float, estilo: dict,
                    sangrias_por_linea=None, justificar_la_ultima=False, alineacion=None) -> None:
    """Dibuja las líneas como UN solo objeto de texto (un párrafo = un cuadro de texto)."""
    if not lineas:
        return
    alineacion = alineacion or estilo["alineacion"]
    objeto_de_texto = lienzo.beginText()
    objeto_de_texto.setFont(_nombre_de_fuente_en_reportlab(estilo["tipografia"]), estilo["tamanoPt"])
    objeto_de_texto.setFillColorRGB(*color_rgb(estilo["color"]))
    objeto_de_texto.setCharSpace(estilo["trackingPt"])
    for numero, linea in enumerate(lineas):
        sangria = sangrias_por_linea(numero) if sangrias_por_linea else 0
        ancho_disponible = ancho - sangria
        ancho_de_la_linea = _ancho_de_texto(linea, estilo)
        espacio_entre_palabras = 0
        x_de_la_linea = x + sangria
        es_la_ultima = numero == len(lineas) - 1
        if alineacion == "centro":
            x_de_la_linea += (ancho_disponible - ancho_de_la_linea) / 2
        elif alineacion == "derecha":
            x_de_la_linea += ancho_disponible - ancho_de_la_linea
        elif alineacion == "justificado" and (not es_la_ultima or justificar_la_ultima):
            cantidad_de_espacios = linea.count(" ")
            if cantidad_de_espacios:
                espacio_entre_palabras = (ancho_disponible - ancho_de_la_linea) / cantidad_de_espacios
        objeto_de_texto.setWordSpace(espacio_entre_palabras)
        objeto_de_texto.setTextOrigin(x_de_la_linea, _alto_de_hoja() - _linea_base_de_la_linea(y_superior, numero, estilo))
        objeto_de_texto.textOut(linea)
    lienzo.drawText(objeto_de_texto)


def caja_de_texto(lienzo, texto: str, x: float, y: float, ancho: float, estilo="cuerpo", alineacion=None) -> float:
    """Dibuja un párrafo como un cuadro de texto de ancho fijo con salto de línea automático.

    (x, y) es la esquina superior izquierda. `alineacion` (izquierda/centro/derecha/justificado)
    pisa la del estilo. Devuelve el alto usado (cantidad de líneas * interlineado).
    """
    estilo = estilo_de(estilo)
    lineas = _dividir_en_lineas(texto, estilo, lambda _numero: ancho)
    _dibujar_lineas(lienzo, lineas, x, y, ancho, estilo, alineacion=alineacion)
    return len(lineas) * estilo["interlineadoPt"]


def capitular(lienzo, letra: str, x: float, y_linea_base: float, estilo="capitular") -> float:
    """Dibuja la letra capitular (un objeto de texto) apoyada en `y_linea_base`.

    Devuelve el ancho que ocupa más el aire, para sangrar las líneas del párrafo que la acompañan.
    """
    estilo = estilo_de(estilo)
    objeto_de_texto = lienzo.beginText()
    objeto_de_texto.setFont(_nombre_de_fuente_en_reportlab(estilo["tipografia"]), estilo["tamanoPt"])
    objeto_de_texto.setFillColorRGB(*color_rgb(estilo["color"]))
    objeto_de_texto.setTextOrigin(x, _alto_de_hoja() - y_linea_base)
    objeto_de_texto.textOut(letra)
    lienzo.drawText(objeto_de_texto)
    return _ancho_de_texto(letra, estilo) + AIRE_JUNTO_A_LA_CAPITULAR_PT


def caja_con_capitular(lienzo, texto: str, x: float, y: float, ancho: float,
                       estilo="cuerpoCapitular", estilo_de_la_capitular="capitular", lineas_de_la_capitular=None) -> float:
    """Párrafo cuya primera letra es una capitular que ocupa varias líneas (3 por defecto, según el estilo).

    Son dos objetos: la letra y el resto del párrafo (cuyas primeras líneas se sangran para dejarle lugar).
    Devuelve el alto usado por el párrafo.
    """
    estilo = estilo_de(estilo)
    lineas_ocupadas = lineas_de_la_capitular or estilo.get("capitularLineas", 3)
    primera_letra, resto_del_texto = texto[0], texto[1:].lstrip()
    # La capitular se apoya en la línea base de la última línea que ocupa.
    ancho_de_la_capitular = capitular(
        lienzo, primera_letra.upper(), x, _linea_base_de_la_linea(y, lineas_ocupadas - 1, estilo), estilo_de_la_capitular)
    sangria = lambda numero_de_linea: ancho_de_la_capitular if numero_de_linea < lineas_ocupadas else 0
    lineas = _dividir_en_lineas(resto_del_texto, estilo, lambda numero: ancho - sangria(numero))
    _dibujar_lineas(lienzo, lineas, x, y, ancho, estilo, sangrias_por_linea=sangria)
    return max(len(lineas), lineas_ocupadas) * estilo["interlineadoPt"]


def columnas_de_texto(lienzo, parrafos: list, x: float, y: float, ancho_total: float, columnas: int,
                      estilo="cuerpo", medianil=None, alto_maximo=None, separacion_entre_parrafos=None) -> list:
    """Reparte varios párrafos en `columnas` cuadros de texto independientes (uno por columna y por párrafo).

    Si no se da `alto_maximo`, las columnas quedan parejas (cada una con aproximadamente el mismo alto).
    Si un párrafo no entra entero en una columna, sigue en la siguiente como otro cuadro de texto.
    Devuelve el alto usado por cada columna (para que quien arma la página sepa dónde terminó).
    """
    estilo = estilo_de(estilo)
    interlineado = estilo["interlineadoPt"]
    medianil = cargar_tokens()["grilla"]["medianilPt"] if medianil is None else medianil
    separacion = interlineado / 2 if separacion_entre_parrafos is None else separacion_entre_parrafos
    ancho_de_columna = (ancho_total - medianil * (columnas - 1)) / columnas

    lineas_por_parrafo = [_dividir_en_lineas(parrafo, estilo, lambda _numero: ancho_de_columna) for parrafo in parrafos]
    alto_total = sum(len(lineas) * interlineado for lineas in lineas_por_parrafo) + separacion * (len(parrafos) - 1)
    alto_objetivo = alto_maximo or math.ceil(alto_total / columnas / interlineado) * interlineado

    altos_usados = [0.0] * columnas
    columna_actual = 0
    for indice_de_parrafo, lineas in enumerate(lineas_por_parrafo):
        restantes = list(lineas)
        es_el_inicio_del_parrafo = True
        while restantes:
            es_la_ultima_columna = columna_actual == columnas - 1
            # El espacio entre párrafos solo se agrega si el párrafo no abre la columna.
            espacio_previo = separacion if (es_el_inicio_del_parrafo and indice_de_parrafo > 0
                                            and altos_usados[columna_actual] > 0) else 0
            lugar_en_lineas = int((alto_objetivo - altos_usados[columna_actual] - espacio_previo) // interlineado + 1e-9)
            if lugar_en_lineas < 1 and not es_la_ultima_columna:
                columna_actual += 1          # no entra ni una línea: el tramo se dibuja en la columna siguiente
                continue
            cantidad = len(restantes) if es_la_ultima_columna else min(len(restantes), max(lugar_en_lineas, 1))
            tramo, restantes = restantes[:cantidad], restantes[cantidad:]
            altos_usados[columna_actual] += espacio_previo
            x_de_la_columna = x + columna_actual * (ancho_de_columna + medianil)
            _dibujar_lineas(lienzo, tramo, x_de_la_columna, y + altos_usados[columna_actual], ancho_de_columna,
                            estilo, justificar_la_ultima=bool(restantes))
            altos_usados[columna_actual] += len(tramo) * interlineado
            es_el_inicio_del_parrafo = False
            if restantes:
                columna_actual += 1
    return altos_usados


# ---------------------------------------------------------------------------
# Formas
# ---------------------------------------------------------------------------

def regla(lienzo, x1: float, y1: float, x2: float, y2: float, color="gauchoTaller", grosor=0.75) -> None:
    """Una línea recta (regla) de (x1, y1) a (x2, y2)."""
    lienzo.setStrokeColorRGB(*color_rgb(color))
    lienzo.setLineWidth(grosor)
    lienzo.line(x1, _alto_de_hoja() - y1, x2, _alto_de_hoja() - y2)


def rectangulo(lienzo, x: float, y: float, ancho: float, alto: float,
               relleno=None, borde=None, grosor_borde=0.75) -> None:
    """Un rectángulo con relleno y/o borde (nombres de color); (x, y) es la esquina superior izquierda."""
    if relleno is None and borde is None:
        return
    if relleno is not None:
        lienzo.setFillColorRGB(*color_rgb(relleno))
    if borde is not None:
        lienzo.setStrokeColorRGB(*color_rgb(borde))
        lienzo.setLineWidth(grosor_borde)
    lienzo.rect(x, _alto_de_hoja() - y - alto, ancho, alto, stroke=int(borde is not None), fill=int(relleno is not None))


def circulo(lienzo, centro_x: float, centro_y: float, radio: float,
            relleno=None, borde=None, grosor_borde=0.75) -> None:
    """Un círculo con relleno y/o borde, ubicado por su centro."""
    if relleno is None and borde is None:
        return
    if relleno is not None:
        lienzo.setFillColorRGB(*color_rgb(relleno))
    if borde is not None:
        lienzo.setStrokeColorRGB(*color_rgb(borde))
        lienzo.setLineWidth(grosor_borde)
    lienzo.circle(centro_x, _alto_de_hoja() - centro_y, radio, stroke=int(borde is not None), fill=int(relleno is not None))


def cintillo_de_seccion(lienzo, texto: str, x: float, y: float, ancho: float, alto: float = 14,
                        color_del_cintillo="gauchoRojoOjos", estilo="etiquetaSeccion") -> None:
    """Cintillo de color con una etiqueta centrada (por ejemplo el 'WHAT'S NEW' rojo de las referencias)."""
    rectangulo(lienzo, x, y, ancho, alto, relleno=color_del_cintillo)
    estilo = estilo_de(estilo)
    y_del_texto = y + (alto - estilo["interlineadoPt"]) / 2
    caja_de_texto(lienzo, texto, x, y_del_texto, ancho, estilo, alineacion="centro")


def placeholder_de_foto(lienzo, x: float, y: float, ancho: float, alto: float, etiqueta: str = "FOTO") -> None:
    """Espacio de foto para reemplazar en Canva: rectángulo gris-crema, cruz diagonal fina y rótulo.

    Son formas separadas (rectángulo, dos diagonales, recuadro del rótulo y el texto).
    """
    rectangulo(lienzo, x, y, ancho, alto, relleno="fotoPlaceholder", borde="filete", grosor_borde=0.5)
    regla(lienzo, x, y, x + ancho, y + alto, "filete", 0.35)
    regla(lienzo, x + ancho, y, x, y + alto, "filete", 0.35)
    estilo = estilo_de("rotuloDeFoto")
    ancho_del_recuadro = _ancho_de_texto(etiqueta.upper(), estilo) + 16
    alto_del_recuadro = estilo["interlineadoPt"] + 6
    x_del_recuadro = x + (ancho - ancho_del_recuadro) / 2
    y_del_recuadro = y + (alto - alto_del_recuadro) / 2
    rectangulo(lienzo, x_del_recuadro, y_del_recuadro, ancho_del_recuadro, alto_del_recuadro, relleno="fotoPlaceholder")
    caja_de_texto(lienzo, etiqueta, x_del_recuadro, y_del_recuadro + 3, ancho_del_recuadro, estilo, alineacion="centro")


def numero_de_pagina_y_pie(lienzo, numero_de_pagina: int, texto_pie: str = "Gaucho busca laburo! · Diciembre 2026") -> None:
    """Pie de página espejado: en las hojas pares (izquierda) va `N · texto` pegado al margen exterior
    izquierdo; en las impares (derecha) va `texto · N` pegado al margen exterior derecho.

    El número y el texto son dos objetos de texto separados.
    """
    tokens = cargar_tokens()
    margenes = tokens["pagina"]["margenes"]
    estilo_del_numero = estilo_de("numeroDePagina")
    estilo_del_pie = estilo_de("pieDePagina")
    ancho_del_numero = _ancho_de_texto(str(numero_de_pagina), estilo_del_numero)
    ancho_del_texto = _ancho_de_texto(texto_pie.upper(), estilo_del_pie)
    y_del_pie = tokens["pagina"]["altoPt"] - margenes["inferiorPt"] + 22
    separacion_entre_numero_y_texto = 8
    if numero_de_pagina % 2 == 0:
        x_del_numero = margenes["exteriorPt"]
        x_del_texto = x_del_numero + ancho_del_numero + separacion_entre_numero_y_texto
    else:
        borde_derecho = tokens["pagina"]["anchoPt"] - margenes["exteriorPt"]
        x_del_numero = borde_derecho - ancho_del_numero
        x_del_texto = x_del_numero - separacion_entre_numero_y_texto - ancho_del_texto
    caja_de_texto(lienzo, str(numero_de_pagina), x_del_numero, y_del_pie, ancho_del_numero + 2, estilo_del_numero)
    caja_de_texto(lienzo, texto_pie, x_del_texto, y_del_pie, ancho_del_texto + 2, estilo_del_pie)


# ---------------------------------------------------------------------------
# Texto de relleno
# ---------------------------------------------------------------------------

_PALABRAS_DE_RELLENO = (
    "Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore "
    "magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo "
    "consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint "
    "occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum gaucho robot "
    "currículum entrevista búsqueda oficina mañana según además también"
).split()
_PALABRAS_POR_ORACION = 11


def lorem(cantidad_de_palabras: int) -> str:
    """Texto de relleno determinístico (siempre el mismo) con exactamente esa cantidad de palabras.

    Mezcla latín y español, con punto cada 11 palabras (y mayúscula después) para que parezca texto real.
    """
    palabras = []
    for indice in range(cantidad_de_palabras):
        palabra = _PALABRAS_DE_RELLENO[indice % len(_PALABRAS_DE_RELLENO)]
        if indice % _PALABRAS_POR_ORACION == 0 and indice > 0:
            palabra = palabra.capitalize()
        es_fin_de_oracion = (indice + 1) % _PALABRAS_POR_ORACION == 0 or indice == cantidad_de_palabras - 1
        palabras.append(palabra + "." if es_fin_de_oracion else palabra)
    return " ".join(palabras)
