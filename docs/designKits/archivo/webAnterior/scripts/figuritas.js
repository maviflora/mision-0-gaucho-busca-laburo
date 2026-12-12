// Mazo de figuritas de "Comunidad e historia": arrastrar para pasar, tocar para dar vuelta,
// brillo y leve inclinación con el puntero (spec: specs/figuritasComunidad.md).
const DISTANCIA_PARA_PASAR_EN_PX = 90;
const DISTANCIA_PARA_CONSIDERAR_ARRASTRE_EN_PX = 6;
const INCLINACION_MAXIMA_EN_GRADOS = 9;
const GRUPOS = ['historia', 'pelis', 'arte'];

const mazo = document.querySelector('#mazo');

if (mazo) {
  const figuritas = [...mazo.querySelectorAll('.figurita')];
  const botonAnterior = document.querySelector('#anterior');
  const botonSiguiente = document.querySelector('#siguiente');
  const contador = document.querySelector('#contador');
  const botonesDeGrupo = [...document.querySelectorAll('.filtro')];
  let figuritaDeArriba = 0;

  const grupoDe = (figurita) => GRUPOS.find((nombre) => figurita.classList.contains(`figurita-${nombre}`));
  const primeraFiguritaDeCadaGrupo = {};
  figuritas.forEach((figurita, indice) => {
    const grupo = grupoDe(figurita);
    if (!(grupo in primeraFiguritaDeCadaGrupo)) primeraFiguritaDeCadaGrupo[grupo] = indice;
  });

  /** Acomoda el mazo: la de arriba al frente, dos más asomando atrás y las ya pasadas fuera de escena. */
  function acomodarMazo() {
    figuritas.forEach((figurita, indice) => {
      const posicion = indice - figuritaDeArriba;
      figurita.classList.remove('arrastrando');
      figurita.style.zIndex = String(posicion >= 0 ? 100 - posicion : 0);
      if (posicion < 0) {
        figurita.style.transform = 'translateX(-130%) rotate(-14deg)';
        figurita.style.opacity = '0';
        figurita.style.pointerEvents = 'none';
      } else {
        const escondida = Math.min(posicion, 3);
        figurita.style.transform = `translateY(${escondida * 14}px) scale(${1 - escondida * 0.045})`;
        figurita.style.opacity = posicion > 2 ? '0' : '1';
        figurita.style.pointerEvents = posicion === 0 ? 'auto' : 'none';
      }
      // El dorso solo es alcanzable con el teclado si es la figurita de arriba y está dada vuelta
      figurita.querySelector('.cara-dorso').inert = !figurita.classList.contains('volteada') || posicion !== 0;
      figurita.tabIndex = posicion === 0 ? 0 : -1;
    });
    contador.textContent = `${figuritaDeArriba + 1} / ${figuritas.length}`;
    botonAnterior.disabled = figuritaDeArriba === 0;
    botonSiguiente.disabled = figuritaDeArriba === figuritas.length - 1;
    const grupoActual = grupoDe(figuritas[figuritaDeArriba]);
    botonesDeGrupo.forEach((boton) => boton.setAttribute('aria-pressed', String(boton.dataset.grupo === grupoActual)));
  }

  /** Pasa a la figurita pedida (todas vuelven a mostrar el frente). */
  function irAFigurita(indice) {
    figuritaDeArriba = Math.min(Math.max(indice, 0), figuritas.length - 1);
    figuritas.forEach((figurita) => figurita.classList.remove('volteada'));
    acomodarMazo();
  }

  /** Da vuelta la figurita de arriba. */
  function darVueltaLaDeArriba() {
    const figurita = figuritas[figuritaDeArriba];
    figurita.classList.toggle('volteada');
    figurita.querySelector('.cara-dorso').inert = !figurita.classList.contains('volteada');
  }

  botonAnterior.addEventListener('click', () => irAFigurita(figuritaDeArriba - 1));
  botonSiguiente.addEventListener('click', () => irAFigurita(figuritaDeArriba + 1));
  botonesDeGrupo.forEach((boton) => boton.addEventListener('click', () => irAFigurita(primeraFiguritaDeCadaGrupo[boton.dataset.grupo])));
  figuritas.forEach((figurita) => figurita.addEventListener('keydown', (evento) => {
    if (evento.target !== figurita) return;
    if (evento.key === 'Enter' || evento.key === ' ') { evento.preventDefault(); darVueltaLaDeArriba(); }
    if (evento.key === 'ArrowRight') { evento.preventDefault(); irAFigurita(figuritaDeArriba + 1); figuritas[figuritaDeArriba].focus(); }
    if (evento.key === 'ArrowLeft') { evento.preventDefault(); irAFigurita(figuritaDeArriba - 1); figuritas[figuritaDeArriba].focus(); }
  }));

  // ---- Arrastrar la de arriba: si se la suelta lejos, se va y pasa la siguiente; si no, vuelve ----
  let arrastre = null;
  mazo.addEventListener('pointerdown', (evento) => {
    const figurita = figuritas[figuritaDeArriba];
    if (!figurita.contains(evento.target) || evento.target.closest('a') || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
    arrastre = { figurita, x: evento.clientX, y: evento.clientY, empezo: false };
  });
  // El arrastre se sigue en toda la ventana: al tirar lejos, el puntero sale del mazo
  window.addEventListener('pointermove', (evento) => {
    if (!arrastre) return;
    const dx = evento.clientX - arrastre.x;
    const dy = evento.clientY - arrastre.y;
    if (!arrastre.empezo && Math.hypot(dx, dy) < DISTANCIA_PARA_CONSIDERAR_ARRASTRE_EN_PX) return;
    if (!arrastre.empezo) { arrastre.empezo = true; arrastre.figurita.classList.add('arrastrando'); }
    arrastre.figurita.style.transform = `translate(${dx}px, ${dy * 0.35}px) rotate(${dx / 16}deg)`;
  });
  // Sin arrastrar, con mouse: brillo e inclinación según dónde está el puntero
  mazo.addEventListener('pointermove', (evento) => {
    if (arrastre || evento.pointerType !== 'mouse') return;
    const figurita = figuritas[figuritaDeArriba];
    const caja = figurita.getBoundingClientRect();
    const x = (evento.clientX - caja.left) / caja.width;
    const y = (evento.clientY - caja.top) / caja.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    figurita.classList.add('inclinando');
    figurita.style.setProperty('--mx', `${x * 100}%`);
    figurita.style.setProperty('--my', `${y * 100}%`);
    figurita.style.setProperty('--ry', `${(x - 0.5) * 2 * INCLINACION_MAXIMA_EN_GRADOS}deg`);
    figurita.style.setProperty('--rx', `${-(y - 0.5) * 2 * INCLINACION_MAXIMA_EN_GRADOS}deg`);
  });
  mazo.addEventListener('pointerleave', () => {
    const figurita = figuritas[figuritaDeArriba];
    figurita.classList.remove('inclinando');
    ['--rx', '--ry'].forEach((variable) => figurita.style.removeProperty(variable));
  });
  window.addEventListener('pointerup', (evento) => {
    if (!arrastre) return;
    const { figurita, empezo } = arrastre;
    const dx = evento.clientX - arrastre.x;
    arrastre = null;
    if (!empezo) { darVueltaLaDeArriba(); return; } // un toque sin arrastre la da vuelta (salvo sobre un link)
    figurita.classList.remove('arrastrando');
    if (Math.abs(dx) >= DISTANCIA_PARA_PASAR_EN_PX && figuritaDeArriba < figuritas.length - 1) {
      figurita.style.transform = `translateX(${Math.sign(dx) * 140}%) rotate(${Math.sign(dx) * 18}deg)`;
      figurita.style.opacity = '0';
      setTimeout(() => irAFigurita(figuritaDeArriba + 1), 180);
    } else {
      acomodarMazo(); // volvió a su lugar
    }
  });
  window.addEventListener('pointercancel', () => { arrastre = null; acomodarMazo(); });

  acomodarMazo();
}
