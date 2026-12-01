# Brief: 6 opciones de estilo para las figuritas de Gaucho

Pedido de Mavi (29/11/2026): la propuesta 6 ("figuritas") del rediseño de "Comunidad e historia" pasa a ser una colección de **figuritas de verdad**, estilo cartas Pokémon y figuritas del Mundial (Panini). Antes de hacer toda la colección hay que **validar un estilo homogéneo**. Este brief pide **6 opciones de estilo**, todas con el **mismo sujeto**, para poder compararlas.

## Sujeto (igual en las 6)

**Gaucho**, el Omnibot 5402 (robot de 1984, DevRel de Paisanos), con su sombrero, su poncho y su escopeta. Referencias del personaje, respetar su diseño (no inventar otro robot):

- `assets/Gaucho/fotitos/render3d/gaucho_studio_render_3d_sombrero_pajilla_poncho_y_escopeta.png`
- `assets/Gaucho/fotitos/arte/merch_oficial_gaucho_omnibot_tomy_1984.png`
- `assets/Gaucho/fotitos/arte/gaucho_pixel_art_sombrero_y_saco.png`
- `assets/Gaucho/fotitos/arte/san_gaucho_estampita_patrono_del_codigo.jpeg`
- `assets/Gaucho/fotitos/fotos/gaucho_robot_cartel_neon_paisanos_bandera.png`

## Referencias de estilo (carpeta `docs/designKits/propuestas/comunidad/figuritas/referencias/`)

- `mundial_panini_jugadores.png`: figuritas de jugadores (fondo de color con número gigante, retrato, banda de nombre abajo, escudo, mini ficha).
- `mundial_panini_especiales.png`: figuritas especiales con fondo plateado/holográfico, logos, mascotas.
- `pokemon_pikachu_ex.png`: carta "full art" ilustrada, ambiente pintado, nombre arriba, ataque abajo.
- `pokemon_mega_mewtwo_ex.png`: carta ex con efectos de energía, colores intensos, borde holográfico arcoíris.

Se toma la **estructura y la sensación de coleccionable** (marco, nombre, número de figurita, ficha de datos, brillos). **No se copian** logos, nombres ni marcas de Pokémon, FIFA, Panini ni del Mundial: todo es original de Gaucho.

## Las 6 opciones (una imagen por opción)

1. **Estilo figurita de jugador (Panini)**: fondo plano azul Omnibot con un "5402" gigante y vacío detrás, Gaucho de torso para arriba en primer plano, banda de nombre abajo ("GAUCHO", "Omnibot 5402", "Paisanos"), mini escudo y número de figurita.
2. **Estilo carta full art ilustrada (Pokémon)**: Gaucho pintado en un paisaje de pampa al atardecer, luz cálida, marco fino, nombre arriba con "PS 5402" (puntos de vida), un ataque abajo ("Fijación") con su daño, fila de datos al pie.
3. **Estilo carta ex holográfica**: Gaucho en pose de acción con ondas de energía rojas, naranjas y celestes, borde con brillo arcoíris, banner "Gaucho ex", ataque "Dual Impact" reescrito a la voz de Gaucho.
4. **Estilo figurita especial plateada (foil)**: fondo plateado con patrón repetido de rombos y de sombreros, Gaucho recortado al centro, sello "Edición especial", brillo de papel metalizado.
5. **Estilo mascota (ilustración de personaje)**: Gaucho dibujado como mascota deportiva simpática, cuerpo entero, tonos vivos, fondo de formas geométricas de color, banda de nombre con su apodo.
6. **Estilo juguete TOMY 1984 / 16 bits** (idea original): carta como tarjeta de blister de juguete de 1984, con la franja 80s de 4 colores, Gaucho en pixel art o render, código de producto "Omnibot 5402", con textura de cartón gastado.

## Reglas para todas

- **Formato**: vertical 5:7 (como una carta), calidad alta, fondo de la imagen transparente o blanco liso fuera del borde de la carta (con esquinas redondeadas).
- **Paleta**: solo la de `docs/designKits/paletas.md`: `#0B0F14`, `#0A2B46`, `#133A51`, `#F4E2C4`, `#E8C69D`, `#F3462E`, `#FF6A55`, `#EAA540`, `#74ACDF`, `#F28409`, `#523823`, `#000320`. Plateado/holográfico permitido solo como efecto de brillo. **Sin lima.**
- **Texto en la imagen**: poco y corto, en español rioplatense, voz de Gaucho (primera persona), sin emojis. Revisar que no haya letras deformadas ni palabras inventadas.
- **Mismo personaje en las 6**: mismos rasgos (sombrero, ojos rojos brillantes, poncho, cuerpo de Omnibot).
- Nada de rostros reales de personas.

## Entrega

Guardar en `docs/designKits/propuestas/comunidad/figuritas/opciones/`:
`estilo1_jugadorPanini.png`, `estilo2_fullArt.png`, `estilo3_cartaEx.png`, `estilo4_foilEspecial.png`, `estilo5_mascota.png`, `estilo6_tomy1984.png`.
No modificar ningún otro archivo del repo. Al terminar, listar los archivos creados y marcar cualquier imagen con texto deformado.
