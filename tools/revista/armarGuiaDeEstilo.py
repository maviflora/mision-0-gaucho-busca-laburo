"""Arma docs/revista/pdf/guiaDeEstiloRevista.pdf: la guía de estilo visual y editable de la revista.

Son 3 páginas de 594 x 792 pt: (1) tipografías, (2) paleta de colores, (3) estilos de texto.
Es la "base" que se importa a Canva: todo es texto real con fuentes incrustadas y formas vectoriales sueltas.
Los datos salen de docs/revista/base/tokens.json y el dibujo se hace con herramientasDeRevista.

Uso (desde la raíz del repo):
    .venv-revista\\Scripts\\python tools/revista/armarGuiaDeEstilo.py
"""
import sys
from pathlib import Path

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent.parent
if str(RAIZ_DEL_REPO) not in sys.path:   # permite correrlo como script suelto
    sys.path.insert(0, str(RAIZ_DEL_REPO))

from tools.revista import herramientasDeRevista as rev  # noqa: E402

RUTA_DE_LA_GUIA = RAIZ_DEL_REPO / "docs" / "revista" / "pdf" / "guiaDeEstiloRevista.pdf"
Y_MAXIMO_DEL_CONTENIDO_PT = 752   # más abajo empieza el pie de página
MARGEN_IZQUIERDO_PT = 48
ANCHO_UTIL_PT = 510


def _estilo_con(estilo_base: str, **cambios) -> dict:
    """Copia de un estilo de los tokens con algunos campos cambiados (para los muestrarios)."""
    estilo = dict(rev.estilo_de(estilo_base))
    estilo.update(cambios)
    return estilo


def _titulo_de_la_pagina(lienzo, titulo: str, bajada: str) -> float:
    """Dibuja el título de la página de la guía y devuelve la y donde empieza el contenido."""
    rev.caja_de_texto(lienzo, titulo, MARGEN_IZQUIERDO_PT, 36, ANCHO_UTIL_PT,
                      _estilo_con("titularSerifGorda", tamanoPt=26, interlineadoPt=28))
    rev.regla(lienzo, MARGEN_IZQUIERDO_PT, 70, MARGEN_IZQUIERDO_PT + ANCHO_UTIL_PT, 70, "gauchoRojoOjos", 1.5)
    rev.caja_de_texto(lienzo, bajada, MARGEN_IZQUIERDO_PT, 76, ANCHO_UTIL_PT, _estilo_con("bajada", alineacion="izquierda", tamanoPt=9.5, interlineadoPt=12))
    return 100


def _pagina_de_tipografias(lienzo) -> None:
    """Página 1: cada tipografía con su rol, familia, archivo y un renglón de muestra."""
    y = _titulo_de_la_pagina(
        lienzo, "Tipografías",
        "Familias de Google Fonts (licencia OFL, disponibles en Canva). En Canva elegir la familia y el peso indicados.")
    muestras = {
        "textoRegular": ("Un robot sale del trabajo y busca laburo.", 12),
        "textoNegrita": ("SUBTÍTULO EN VERSALITAS - 03 Índice", 11),
        "textoCursiva": ("by Gaucho, el robot de la oficina", 12),
        "textoNegritaCursiva": ("Énfasis fuerte dentro del cuerpo", 12),
        "cursivaGaramond": ("Contents - Gaucho busca laburo", 22),
        "didona": ("Eight Top Database Experts", 24),
        "sansNegraCondensada": ("WHAT MAKES A BEST SELLER", 28),
        "serifGorda": ("Simply stated, we beat the", 21),
        "rotulo": ("GAUCHO BUSCA LABURO! - DICIEMBRE 2026", 10),
        "rotuloMedio": ("PÁGINA 18 - NÚMERO 5402", 10),
        "rotuloNegrita": ("WHAT'S NEW  -  CONNECTIVITY", 10),
    }
    alto_de_cada_fila = 56
    for tipografia in rev.cargar_tokens()["tipografias"]:
        texto_de_muestra, tamano = muestras[tipografia["clave"]]
        rev.rectangulo(lienzo, MARGEN_IZQUIERDO_PT, y, ANCHO_UTIL_PT, alto_de_cada_fila - 6, relleno="gauchoCremaTomy", borde="filete", grosor_borde=0.4)
        etiqueta = _estilo_con("pieDePagina", mayusculas=False, trackingPt=0.3, tamanoPt=7)
        rev.caja_de_texto(lienzo, f'{tipografia["clave"]}  ({tipografia["rol"]})', MARGEN_IZQUIERDO_PT + 8, y + 5, 165, _estilo_con(etiqueta, color="gauchoRojoOjos"))
        rev.caja_de_texto(lienzo, f'{tipografia["familiaGoogleFonts"]} - peso {tipografia["peso"]} - {tipografia["estilo"]}',
                          MARGEN_IZQUIERDO_PT + 8, y + 33, 165, etiqueta)
        estilo_de_muestra = _estilo_con("cuerpo", tipografia=tipografia["clave"], tamanoPt=tamano,
                                        interlineadoPt=tamano * 1.2, alineacion="izquierda",
                                        trackingPt=-0.5 if tipografia["clave"] == "didona" else 0)
        rev.caja_de_texto(lienzo, texto_de_muestra, MARGEN_IZQUIERDO_PT + 186, y + (alto_de_cada_fila - 6 - tamano * 1.2) / 2,
                          ANCHO_UTIL_PT - 194, estilo_de_muestra)
        y += alto_de_cada_fila
    assert y <= Y_MAXIMO_DEL_CONTENIDO_PT + 6, f"La página de tipografías se pasa del margen: y={y}"


def _pagina_de_colores(lienzo) -> None:
    """Página 2: cuadros de color con nombre, hex, rgb, origen y uso."""
    y_inicial = _titulo_de_la_pagina(
        lienzo, "Paleta de colores",
        "Solo la paleta de la marca: los 11 'gaucho' son los tokens de la web (src/styles/global.css) y los 3 últimos son mezclas calculadas de ellos.")
    colores = rev.cargar_tokens()["colores"]
    alto_de_cada_celda = 78
    for indice, color in enumerate(colores):
        x = MARGEN_IZQUIERDO_PT + (indice % 3) * (162 + 12)
        y = y_inicial + (indice // 3) * alto_de_cada_celda
        rev.rectangulo(lienzo, x, y, 46, 62, relleno=color["nombre"], borde="filete", grosor_borde=0.5)
        rev.caja_de_texto(lienzo, color["nombre"], x + 52, y, 110, _estilo_con("pieDePagina", mayusculas=False, trackingPt=0, tamanoPt=7.5, interlineadoPt=9, tipografia="rotuloNegrita"))
        rev.caja_de_texto(lienzo, f'{color["hex"]}  rgb {color["rgb"][0]} {color["rgb"][1]} {color["rgb"][2]}', x + 52, y + 11, 110,
                          _estilo_con("pieDePagina", mayusculas=False, trackingPt=0, tamanoPt=6.5, interlineadoPt=8))
        rev.caja_de_texto(lienzo, color["uso"], x + 52, y + 22, 110, _estilo_con("textoLegal", tamanoPt=6, interlineadoPt=7.2, alineacion="izquierda"))
    filas = (len(colores) + 2) // 3
    assert y_inicial + filas * alto_de_cada_celda <= Y_MAXIMO_DEL_CONTENIDO_PT + 8, "La paleta se pasa del margen"


def _pagina_de_estilos(lienzo) -> None:
    """Página 3: los estilos de texto con nombre, cada uno con un ejemplo en su propia tipografía."""
    y_inicial = _titulo_de_la_pagina(
        lienzo, "Estilos de texto",
        "Cada estilo: nombre - tipografía - tamaño/interlineado en pt. El ejemplo está dibujado con ese estilo.")
    estilos = rev.cargar_tokens()["estilosDeTexto"]
    ejemplos = {
        "cuerpo": rev.lorem(22), "cuerpoCapitular": "Primer párrafo de una nota con capitular.",
        "capitular": "G", "epigrafe": "Pie de foto en cursiva: lo que se ve en la imagen.",
        "bajada": "Bajada en cursiva bajo el título de la sección", "etiquetaSeccion": "What's new",
        "tituloDeSeccion": "Microbytes", "titularIndice": "Contents", "titularEnorme": "Best seller",
        "titularDidona": "Eight Top", "titularSerifGorda": "Simply stated", "subtituloVersalitas": "Micro channel makes it look easy",
        "subtituloDeNota": "Remote-Control VGA Displays", "citaEnCaja": "Version 1.1 should dominate the market.",
        "autorDeCita": "Nombre Apellido, Cargo", "entradaDeIndice": "Computing at Chaos Manor",
        "autorDeEntrada": "by Jerry Pournelle", "numeroDeIndice": "218  Introduction", "pieDePagina": "Gaucho busca laburo! - Diciembre 2026",
        "numeroDePagina": "18", "textoLegal": rev.lorem(16), "rotuloDeFoto": "Foto", "precioDeAviso": "$5295",
    }
    # Los estilos grandes van a todo el ancho; los chicos, en dos columnas.
    grandes = ["titularIndice", "titularEnorme", "titularDidona", "titularSerifGorda", "tituloDeSeccion"]
    chicos = [nombre for nombre in estilos if nombre not in grandes]
    etiqueta = _estilo_con("pieDePagina", mayusculas=False, trackingPt=0, tamanoPt=6, interlineadoPt=7, color="gauchoMarronSombrero")

    def descripcion_de(nombre: str) -> str:
        estilo = estilos[nombre]
        return f'{nombre}  |  {estilo["tipografia"]} {estilo["tamanoPt"]}/{estilo["interlineadoPt"]} pt'

    y = y_inicial
    for nombre in grandes:
        rev.caja_de_texto(lienzo, descripcion_de(nombre), MARGEN_IZQUIERDO_PT, y, ANCHO_UTIL_PT, etiqueta)
        # Los titulares tienen mayúsculas y trazos que sobresalen de su línea: se les da aire arriba y abajo.
        alto = rev.caja_de_texto(lienzo, ejemplos[nombre], MARGEN_IZQUIERDO_PT, y + 14, ANCHO_UTIL_PT, _estilo_con(nombre, alineacion="izquierda"))
        y += 14 + alto + 6
    y_de_los_chicos = y + 4
    y_por_columna = [y_de_los_chicos, y_de_los_chicos]
    for indice, nombre in enumerate(chicos):
        columna = indice % 2
        x = MARGEN_IZQUIERDO_PT + columna * (249 + 12)
        yc = y_por_columna[columna]
        rev.caja_de_texto(lienzo, descripcion_de(nombre), x, yc, 249, etiqueta)
        estilo_de_ejemplo = _estilo_con(nombre, alineacion="izquierda")
        if nombre in ("etiquetaSeccion",):
            rev.rectangulo(lienzo, x, yc + 8, 249, 14, relleno="gauchoRojoOjos")
            rev.caja_de_texto(lienzo, ejemplos[nombre], x, yc + 8 + (14 - 9) / 2, 249, estilo_de_ejemplo, alineacion="centro")
            alto = 14
        elif nombre == "citaEnCaja":
            rev.rectangulo(lienzo, x, yc + 8, 249, 36, relleno="gauchoTaller")
            alto = rev.caja_de_texto(lienzo, ejemplos[nombre], x + 8, yc + 12, 233, estilo_de_ejemplo)
            alto = 36
        elif nombre == "capitular":
            # La capitular se ve en el ejemplo de cuerpoCapitular (la letra suelta ocuparía 40 pt de alto).
            alto = rev.caja_de_texto(lienzo, "(se ve en cuerpoCapitular)", x, yc + 8, 249, _estilo_con("epigrafe"))
        elif nombre == "cuerpoCapitular":
            alto = rev.caja_con_capitular(lienzo, rev.lorem(30), x, yc + 8, 249, "cuerpoCapitular")
        else:
            alto = rev.caja_de_texto(lienzo, ejemplos[nombre], x, yc + 8, 249, estilo_de_ejemplo)
        y_por_columna[columna] = yc + 8 + alto + 7
    assert max(y_por_columna) <= Y_MAXIMO_DEL_CONTENIDO_PT + 8, f"Los estilos se pasan del margen: y={max(y_por_columna)}"


def armar_guia_de_estilo(ruta_del_pdf=None) -> Path:
    """Genera el PDF de la guía de estilo (3 páginas) y devuelve su ruta."""
    ruta_del_pdf = Path(ruta_del_pdf) if ruta_del_pdf else RUTA_DE_LA_GUIA
    ruta_del_pdf.parent.mkdir(parents=True, exist_ok=True)
    lienzo = rev.nuevo_pdf(ruta_del_pdf, "Guía de estilo - Gaucho busca laburo!")
    for numero_de_pagina, dibujar in enumerate((_pagina_de_tipografias, _pagina_de_colores, _pagina_de_estilos), start=1):
        rev.rectangulo(lienzo, 0, 0, 594, 792, relleno="gauchoCremaTomy")   # fondo de la hoja, una forma propia
        dibujar(lienzo)
        rev.numero_de_pagina_y_pie(lienzo, numero_de_pagina, "Guía de estilo")
        lienzo.showPage()
    lienzo.save()
    return ruta_del_pdf


if __name__ == "__main__":
    print(armar_guia_de_estilo())
