// Datos de "Contactame": los canales por los que se le escribe a Gaucho (los mismos links reales del pie).
export const canalesDeContacto = [
  { nombre: 'X', detalle: '@gauchopaisano', url: 'https://x.com/gauchopaisano' },
  { nombre: 'LinkedIn', detalle: 'gaucho-paisano', url: 'https://www.linkedin.com/in/gaucho-paisano/' },
];

// El mail va aparte de `canalesDeContacto` porque solo se muestra en "Contactame" (el pie no lo lleva)
// y porque un `mailto:` no se abre en una pestaña nueva como las redes.
export const mailDeContacto = 'gaucho@paisanos.io';
