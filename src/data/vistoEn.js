// Datos de la sección "Me vieron en" (cinta infinita y línea de links).

// Los 6 nombres que pasan por la cinta, en orden.
export const nombresDeLaCinta = ['Paisanos', 'SLA', 'LABITCONF', 'Wallbit', 'Hackware', 'La Ofi'];

// Cuántas veces se repiten los 6 nombres dentro de CADA mitad de la cinta.
// La animación corre el 50 %: si una mitad es más corta que la pantalla, queda un hueco a la derecha.
// 4 vueltas (~3900 px) cubren pantallas de hasta ese ancho. Spec: specs/webGaucho.md ("Cinta infinita").
export const vueltasPorMitadDeLaCinta = 4;

// Línea de abajo: los nombres que tienen link y los que no (url: null).
export const linksDeLaLineaVistoEn = [
  { nombre: 'Paisanos', url: 'https://www.paisanos.io/' },
  { nombre: 'SLA', url: null },
  { nombre: 'LABITCONF', url: 'https://www.labitconf.com/' },
  { nombre: 'Wallbit', url: null },
  { nombre: 'Hackware', url: null },
  { nombre: 'La Ofi', url: 'https://ofi.paisanos.io/' },
];
