-- Migración 002: turnos de voz con la API de Gaucho (spec: specs/entrevistaApiGaucho.md, requisitos D1 y D2).
-- Se aplica con `node scripts/migrar.mjs`. Es idempotente: se puede correr más de una vez sin romper nada.

-- Cuántos turnos de voz se aceptaron en cada llamada (tope por llamada: GAUCHO_MAX_TURNOS_POR_LLAMADA).
ALTER TABLE entrevistas
  ADD COLUMN IF NOT EXISTS turnos_de_voz INTEGER NOT NULL DEFAULT 0;

-- Cuántos turnos de voz se gastaron en el día (tope diario: GAUCHO_LIMITE_DIARIO_DE_TURNOS).
ALTER TABLE uso_diario
  ADD COLUMN IF NOT EXISTS turnos_gaucho INTEGER NOT NULL DEFAULT 0;
