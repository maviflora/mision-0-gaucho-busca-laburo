# Gaucho se pone feliz cuando lo contratan

Pedido de Mavi (10/12/2026): detectar en la llamada un "te contrato", "queremos que estés en el equipo" o parecido
y, al cerrarse la llamada, que la página cambie para reflejar la felicidad.

## Cómo funciona
- Se mira solo lo que dice la persona (voz transcripta o chat), con una lista de frases. Las preguntas, los
  condicionales ("si te contrato…") y las negaciones no cuentan; vale lo último que haya dicho sobre el tema.
- Al terminar la llamada: la despedida dice "¡Me contrataste!" y la portada muestra papelitos, a Gaucho saltando
  y un cartel con el nombre de la empresa.
- Se recuerda solo en ese navegador (`localStorage`) hasta tocar "Seguir mirando". No se guarda nada en el servidor.
- No reserva fecha: para eso sigue el formulario "Contratame para esto".

## Criterios de aceptación (`tests/felicidadDeContratacion.test.mjs`)
1. Reconoce las formas de contratarlo, con o sin tildes.
2. No se activa con negaciones, preguntas ni condicionales.
3. Vale lo último que dijo la persona; lo que dice Gaucho no cuenta.
4. La portada trae el festejo escondido.
