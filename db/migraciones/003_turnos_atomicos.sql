-- Migración 003: fecha del último turno de voz (spec: specs/entrevistaApiGaucho.md, "Migración 003").
-- Se aplica con `node scripts/migrar.mjs`. Es idempotente: se puede correr más de una vez sin romper nada.

-- Cuándo fue el último turno de voz aceptado en cada llamada. Con esto, "Gaucho está ocupado" pasa a significar
-- "otra llamada usó la voz hace menos de 2 minutos" (antes bastaba con que la hubiera usado alguna vez).
ALTER TABLE entrevistas
  ADD COLUMN IF NOT EXISTS ultimo_turno_de_voz_en TIMESTAMPTZ;
