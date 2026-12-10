-- Migración 005: agenda de Gaucho, reuniones (videollamadas) y contrataciones (spec: specs/agendaDeGaucho.md).
-- Se aplica con `node --env-file=.env scripts/migrar.mjs` ANTES de desplegar el código nuevo. Es idempotente.

CREATE TABLE IF NOT EXISTS reservas (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo            TEXT        NOT NULL CHECK (tipo IN ('reunion', 'contratacion')),
  inicio          TIMESTAMPTZ NOT NULL,
  fin             TIMESTAMPTZ NOT NULL,
  nombre          TEXT        NOT NULL,
  email           TEXT        NOT NULL,
  empresa         TEXT        NOT NULL,
  rol             TEXT,                           -- solo en las contrataciones
  consentimiento  BOOLEAN     NOT NULL CHECK (consentimiento),
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin > inicio),
  CHECK ((tipo = 'contratacion') = (rol IS NOT NULL)),
  -- Nada se superpone: lo garantiza la base, aunque dos pedidos lleguen a la vez.
  CONSTRAINT reservas_sin_superposicion EXCLUDE USING gist (tstzrange(inicio, fin) WITH &&)
);

CREATE INDEX IF NOT EXISTS indice_reservas_por_email ON reservas (lower(email));
