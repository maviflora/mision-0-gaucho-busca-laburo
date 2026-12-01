-- Migración 001: tablas de la entrevista con Gaucho (videollamada hablada).
-- Se aplica con `node scripts/migrar.mjs` (ver README, sección "Backend de la entrevista").
-- Es idempotente: se puede correr más de una vez sin romper nada.

-- Quien contrata y llena el formulario antes de la llamada.
CREATE TABLE IF NOT EXISTS contratantes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre          TEXT        NOT NULL,
  email           TEXT        NOT NULL,
  empresa         TEXT        NOT NULL,
  puesto          TEXT        NOT NULL,
  consentimiento  BOOLEAN     NOT NULL,           -- aceptó que se guarde la conversación
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cada llamada. `fin` queda vacío hasta que se finaliza.
CREATE TABLE IF NOT EXISTS entrevistas (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contratante_id  UUID        NOT NULL REFERENCES contratantes (id) ON DELETE CASCADE,
  inicio          TIMESTAMPTZ NOT NULL DEFAULT now(),
  fin             TIMESTAMPTZ,
  duracion_segundos INTEGER,                      -- se calcula al finalizar
  modo_respaldo   BOOLEAN     NOT NULL DEFAULT FALSE  -- true si Gaucho "perdió señal" (sin cupo o Gemini caído)
);

-- Cada mensaje de la conversación, en orden.
CREATE TABLE IF NOT EXISTS mensajes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entrevista_id   UUID        NOT NULL REFERENCES entrevistas (id) ON DELETE CASCADE,
  autor           TEXT        NOT NULL CHECK (autor IN ('contratante', 'gaucho')),
  texto           TEXT        NOT NULL,
  orden           INTEGER     NOT NULL,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entrevista_id, orden)
);

-- La oferta de laburo que salió de la entrevista.
CREATE TABLE IF NOT EXISTS ofertas_laburo (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entrevista_id   UUID        NOT NULL REFERENCES entrevistas (id) ON DELETE CASCADE,
  puesto          TEXT,
  empresa         TEXT,
  sueldo          TEXT,
  modalidad       TEXT,
  resumen         TEXT,
  estado          TEXT        NOT NULL DEFAULT 'del_formulario'
                  CHECK (estado IN ('extraida', 'del_formulario'))  -- 'extraida' = la sacó Gemini de la charla
);

-- Contador de pedidos a Gemini por día, para respetar el cupo gratuito.
CREATE TABLE IF NOT EXISTS uso_diario (
  fecha           DATE PRIMARY KEY,
  pedidos_gemini  INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS indice_mensajes_por_entrevista ON mensajes (entrevista_id, orden);
