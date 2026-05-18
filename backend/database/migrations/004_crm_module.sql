-- CRM Module: customers, contacts, opportunities, activities

CREATE TABLE IF NOT EXISTS customers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome         VARCHAR(150) NOT NULL,
  email        VARCHAR(150),
  telefone     VARCHAR(20),
  cpf_cnpj     VARCHAR(18),
  tipo         VARCHAR(2)  NOT NULL DEFAULT 'pf' CHECK (tipo IN ('pf','pj')),
  segmento     VARCHAR(80),
  ativo        BOOLEAN NOT NULL DEFAULT true,
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contacts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  nome         VARCHAR(150) NOT NULL,
  email        VARCHAR(150),
  telefone     VARCHAR(20),
  cargo        VARCHAR(100),
  principal    BOOLEAN NOT NULL DEFAULT false,
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS opportunities (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero         VARCHAR(30) NOT NULL UNIQUE,
  customer_id    UUID NOT NULL REFERENCES customers(id),
  titulo         VARCHAR(255) NOT NULL,
  descricao      TEXT,
  valor          NUMERIC(12,2) NOT NULL DEFAULT 0,
  probabilidade  INTEGER NOT NULL DEFAULT 50 CHECK (probabilidade BETWEEN 0 AND 100),
  status         VARCHAR(20) NOT NULL DEFAULT 'prospeccao'
                   CHECK (status IN ('prospeccao','negociacao','proposta','fechado_ganho','fechado_perdido','cancelado')),
  data_prevista  DATE,
  responsavel_id INTEGER REFERENCES users(id),
  criado_por     INTEGER REFERENCES users(id),
  criado_em      TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID REFERENCES customers(id) ON DELETE SET NULL,
  opportunity_id  UUID REFERENCES opportunities(id) ON DELETE SET NULL,
  tipo            VARCHAR(10) NOT NULL CHECK (tipo IN ('call','email','meeting','note')),
  titulo          VARCHAR(255) NOT NULL,
  descricao       TEXT,
  data_agendada   TIMESTAMP,
  data_conclusao  TIMESTAMP,
  status          VARCHAR(10) NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','concluido','cancelado')),
  responsavel_id  INTEGER NOT NULL REFERENCES users(id),
  criado_em       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_cpf_cnpj ON customers(cpf_cnpj) WHERE cpf_cnpj IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_contacts_customer    ON contacts(customer_id);
CREATE INDEX IF NOT EXISTS idx_opp_customer         ON opportunities(customer_id);
CREATE INDEX IF NOT EXISTS idx_opp_status           ON opportunities(status);
CREATE INDEX IF NOT EXISTS idx_activities_customer  ON activities(customer_id);
CREATE INDEX IF NOT EXISTS idx_activities_opp       ON activities(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_activities_status    ON activities(status);
