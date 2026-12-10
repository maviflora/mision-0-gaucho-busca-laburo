"""Genera las fotos y videos livianos del carrusel "Chusmeate quién soy" (spec: specs/chusmeaQuienSoy.md).

Uso (desde la raíz del repo):  python scripts/generarMediosDeLaHistoria.py
Requiere Pillow (pip install pillow) y ffmpeg en el PATH. NO modifica, mueve ni borra los originales:
solo escribe las copias (assets/Gaucho/fotitos/historia/ y assets/Gaucho/videosDeLaWeb/historia_*).
Los laburos (Hackware, React BA, LABITCONF, Wallbit) no van en este carrusel.
"""
import os
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageOps

RAIZ_DEL_REPO = Path(__file__).resolve().parent.parent
ASSETS_DE_GAUCHO = RAIZ_DEL_REPO / "assets" / "Gaucho"
ARCHIVO_DE_EVENTOS = ASSETS_DE_GAUCHO / "archivoDeEventos"
VIDEOS_ORIGINALES = ASSETS_DE_GAUCHO / "videitos"
CARPETA_DE_FOTOS = ASSETS_DE_GAUCHO / "fotitos" / "historia"
CARPETA_DE_VIDEOS = ASSETS_DE_GAUCHO / "videosDeLaWeb"

LADO_MAYOR_DE_LAS_COPIAS = 1400  # px
PESO_MAXIMO_DE_UNA_FOTO = 350 * 1024  # bytes
DOCUMENTAL = VIDEOS_ORIGINALES / "gaucho_youtube_el_robot_de_los_80s_que_cobro_vida.mp4"

# nombre de la copia -> foto original del archivo de eventos
FOTOS_DEL_ARCHIVO = {
    "gaucho_desarmado_en_la_restauracion": "restauracion-y-origen/2026-07-31_restauracion-y-origen_00.jpg",
    "gaucho_en_el_sla_live": "sla-live/2026-08-14_sla-live_06.jpg",
    "gaucho_con_la_camiseta_con_su_nombre": "meetup-opencode/2026-09-28_meetup-opencode_41.jpg",
}
# Foto del documental: un cuadro del video (primer plano de los ojos con la camarita), en segundos.
SEGUNDO_DE_LA_FOTO_DEL_DOCUMENTAL = 736

# Videos nuevos: nombre de la copia, original, segundo del póster y (si hay que recomprimir) calidad.
VIDEOS_NUEVOS = [
    {
        "nombre": "historia_precuela_el_origen",
        "original": "gaucho_precuela_el_origen_x.mp4",
        "segundo_del_poster": 21,  # Gaucho con sombrero, "the oficial prequel"
        "kbps_de_video": None,  # ya es H.264 y liviano: se copia tal cual, solo se reordena para web
    },
    {
        "nombre": "historia_el_origen",
        "original": "gaucho_el_origen_historia_oficial_x.mp4",
        "segundo_del_poster": 118,  # Gaucho de frente, saliendo del portal violeta
        "kbps_de_video": 310,  # 4:40 a 310 + 80 kbps de audio queda en ~13,5 MB (tope: 15 MB)
    },
]


def ejecutar_ffmpeg(*argumentos: str) -> None:
    """Corre ffmpeg pisando la salida y mostrando solo los errores."""
    subprocess.run(["ffmpeg", "-v", "error", "-y", *argumentos], check=True)


def guardar_foto_liviana(imagen: Image.Image, nombre: str) -> Path:
    """Achica la imagen y la guarda como WebP, bajando la calidad hasta que entre en el peso máximo."""
    copia = ImageOps.exif_transpose(imagen).convert("RGB")
    copia.thumbnail((LADO_MAYOR_DE_LAS_COPIAS, LADO_MAYOR_DE_LAS_COPIAS), Image.LANCZOS)  # nunca agranda
    CARPETA_DE_FOTOS.mkdir(parents=True, exist_ok=True)
    ruta_de_la_copia = CARPETA_DE_FOTOS / f"{nombre}_web.webp"
    for calidad in range(84, 40, -6):
        copia.save(ruta_de_la_copia, "WEBP", quality=calidad, method=6)
        if ruta_de_la_copia.stat().st_size < PESO_MAXIMO_DE_UNA_FOTO:
            break
    return ruta_de_la_copia


def generar_foto_del_documental() -> Path:
    """Saca un cuadro del documental y lo guarda como foto liviana."""
    with tempfile.TemporaryDirectory() as carpeta_temporal:
        cuadro = Path(carpeta_temporal) / "cuadro.png"
        ejecutar_ffmpeg("-ss", str(SEGUNDO_DE_LA_FOTO_DEL_DOCUMENTAL), "-i", str(DOCUMENTAL), "-frames:v", "1", str(cuadro))
        with Image.open(cuadro) as imagen:
            return guardar_foto_liviana(imagen, "gaucho_documental_el_robot_que_cobro_vida")


def recomprimir_en_dos_pasadas(original: Path, copia: Path, kbps_de_video: int, ancho: int = 854) -> None:
    """H.264 liviano con peso previsible (dos pasadas) y faststart."""
    with tempfile.TemporaryDirectory() as carpeta_temporal:
        registro = str(Path(carpeta_temporal) / "pasada")
        video = ["-vf", f"scale={ancho}:-2", "-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p",
                 "-b:v", f"{kbps_de_video}k", "-passlogfile", registro]
        ejecutar_ffmpeg("-i", str(original), *video, "-pass", "1", "-an", "-f", "null", os.devnull)
        ejecutar_ffmpeg("-i", str(original), *video, "-pass", "2", "-c:a", "aac", "-b:a", "80k",
                        "-movflags", "+faststart", str(copia))


def generar_video(datos: dict) -> list[Path]:
    """Genera la copia web de un video y su póster."""
    original = VIDEOS_ORIGINALES / datos["original"]
    copia = CARPETA_DE_VIDEOS / f"{datos['nombre']}.mp4"
    poster = CARPETA_DE_VIDEOS / f"{datos['nombre']}.jpg"
    if datos["kbps_de_video"] is None:
        ejecutar_ffmpeg("-i", str(original), "-c", "copy", "-movflags", "+faststart", str(copia))
    else:
        recomprimir_en_dos_pasadas(original, copia, datos["kbps_de_video"], datos.get("ancho", 854))
    # El póster sale del original (mejor calidad que la copia).
    ejecutar_ffmpeg("-ss", str(datos["segundo_del_poster"]), "-i", str(original), "-frames:v", "1",
                    "-vf", "scale=960:-2", "-q:v", "4", "-update", "1", str(poster))
    return [copia, poster]


if __name__ == "__main__":
    generadas = []
    for nombre, original in FOTOS_DEL_ARCHIVO.items():
        with Image.open(ARCHIVO_DE_EVENTOS / original) as imagen:
            generadas.append(guardar_foto_liviana(imagen, nombre))
    generadas.append(generar_foto_del_documental())
    for datos_del_video in VIDEOS_NUEVOS:
        generadas.extend(generar_video(datos_del_video))
    for ruta in generadas:
        print(f"{ruta.relative_to(RAIZ_DEL_REPO).as_posix()}: {ruta.stat().st_size // 1024} KB")
