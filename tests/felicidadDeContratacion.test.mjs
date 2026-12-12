// Gaucho se pone feliz si en la llamada lo contratan (specs/felicidadDeContratacion.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { huboCierreDeContratacion, leerSenalDeContratacion } from '../src/scripts/felicidadDeContratacion.js';

test('reconoce las formas de contratarlo, con o sin tildes', () => {
  const frases = [
    'te contrato', 'Te contratamos!', 'Bueno, te voy a contratar.', 'Queremos contratarte', 'Estás contratado', 'quedaste contratado',
    'queremos que estés en el equipo', 'Me encantaría que te sumes al equipo', 'quiero que trabajes con nosotros',
    'te queremos en el equipo', 'bienvenido al equipo', 'ya sos parte del equipo', 'el puesto es tuyo', 'Sí, estás contratado',
    'sí te contrato', 'sumate al equipo', 'arrancás el lunes', 'queremos que estes en el equipo',
  ];
  for (const frase of frases) assert.equal(leerSenalDeContratacion(frase), 'si', frase);
});

test('no se ilusiona con negaciones, preguntas ni condicionales', () => {
  const negativas = ['no te contrato', 'todavía no te vamos a contratar', 'no queremos que estés en el equipo', 'no estás contratado'];
  for (const frase of negativas) assert.equal(leerSenalDeContratacion(frase), 'no', frase);
  const nada = ['¿Por qué te contrataría?', '¿Estás contratado en otro lado?', 'si te contrato, ¿qué harías?', 'contame de tu equipo', 'hola Gaucho', ''];
  for (const frase of nada) assert.equal(leerSenalDeContratacion(frase), null, frase);
});

test('vale lo último que dijo la persona, y lo que dice Gaucho no cuenta', () => {
  const persona = (texto) => ({ autor: 'visitante', texto });
  assert.equal(huboCierreDeContratacion([persona('te contrato'), persona('¿cuánto querés ganar?')]), true);
  assert.equal(huboCierreDeContratacion([persona('te contrato'), persona('mentira, no te contrato')]), false);
  assert.equal(huboCierreDeContratacion([{ autor: 'gaucho', texto: '¿te contrato yo a vos? estás contratado' }]), false);
  assert.equal(huboCierreDeContratacion([]), false);
});

test('la portada trae el festejo, escondido hasta que haga falta', () => {
  const html = readFileSync(join(import.meta.dirname, '..', 'dist', 'index.html'), 'utf8');
  assert.match(html, /<aside[^>]*data-festejo[^>]*hidden/);
});
