-- Migración 004: fondo de videollamada de cada entrevista (spec: specs/contextoYFondosDeGaucho.md, F2).
-- Se aplica con `node scripts/migrar.mjs` ANTES de desplegar el código nuevo. Es idempotente.

-- Qué fondo eligió el navegador al abrir la llamada ('uruguay', 'oficina', 'sierras' o 'campera').
-- Las entrevistas anteriores a esta migración quedan en 'oficina', el fondo por defecto del servidor.
ALTER TABLE entrevistas
  ADD COLUMN IF NOT EXISTS fondo_id TEXT NOT NULL DEFAULT 'oficina';
