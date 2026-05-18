-- Migração 001: Tabelas base do ERP

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Usuários do sistema
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  senha_hash  TEXT NOT NULL,
  perfil      VARCHAR(20) NOT NULL DEFAULT 'operador'
                CHECK (perfil IN ('admin', 'gerente', 'operador', 'garcom')),
  ativo       BOOLEAN NOT NULL DEFAULT true,
  ultimo_login TIMESTAMP,
  criado_em   TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Categorias de produtos
CREATE TABLE IF NOT EXISTS categorias (
  id        SERIAL PRIMARY KEY,
  nome      VARCHAR(80) NOT NULL UNIQUE,
  descricao TEXT,
  ativo     BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Produtos / Cardápio
CREATE TABLE IF NOT EXISTS produtos (
  id           SERIAL PRIMARY KEY,
  codigo       VARCHAR(30) UNIQUE,
  nome         VARCHAR(150) NOT NULL,
  descricao    TEXT,
  preco        NUMERIC(10,2) NOT NULL DEFAULT 0,
  custo        NUMERIC(10,2) NOT NULL DEFAULT 0,
  estoque_atual NUMERIC(10,3) NOT NULL DEFAULT 0,
  estoque_minimo NUMERIC(10,3) NOT NULL DEFAULT 0,
  unidade      VARCHAR(10) NOT NULL DEFAULT 'un',
  categoria_id INTEGER REFERENCES categorias(id),
  ativo        BOOLEAN NOT NULL DEFAULT true,
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Mesas
CREATE TABLE IF NOT EXISTS mesas (
  id        SERIAL PRIMARY KEY,
  numero    INTEGER NOT NULL UNIQUE,
  capacidade INTEGER NOT NULL DEFAULT 4,
  status    VARCHAR(20) NOT NULL DEFAULT 'livre'
              CHECK (status IN ('livre', 'ocupada', 'reservada')),
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Pedidos
CREATE TABLE IF NOT EXISTS pedidos (
  id           SERIAL PRIMARY KEY,
  mesa_id      INTEGER REFERENCES mesas(id),
  usuario_id   INTEGER REFERENCES users(id),
  status       VARCHAR(20) NOT NULL DEFAULT 'aberto'
                 CHECK (status IN ('aberto', 'em_preparo', 'pronto', 'entregue', 'cancelado', 'fechado')),
  total        NUMERIC(10,2) NOT NULL DEFAULT 0,
  observacao   TEXT,
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Itens do pedido
CREATE TABLE IF NOT EXISTS pedido_itens (
  id           SERIAL PRIMARY KEY,
  pedido_id    INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  produto_id   INTEGER NOT NULL REFERENCES produtos(id),
  quantidade   NUMERIC(10,3) NOT NULL,
  preco_unitario NUMERIC(10,2) NOT NULL,
  subtotal     NUMERIC(10,2) GENERATED ALWAYS AS (quantidade * preco_unitario) STORED,
  observacao   TEXT,
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_produtos_categoria ON produtos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_mesa ON pedidos(mesa_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON pedidos(status);
CREATE INDEX IF NOT EXISTS idx_pedido_itens_pedido ON pedido_itens(pedido_id);
