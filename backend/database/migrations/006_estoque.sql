-- Migração 006: Módulo de Estoque
-- Movimentações de estoque e saldo dos produtos do catálogo de compras.

-- A tabela products (catálogo de compras, PK UUID) ainda não tinha controle de
-- saldo — essas colunas existiam apenas em `produtos` (cardápio, PK SERIAL).
-- O módulo de estoque opera sobre `products`, portanto adicionamos o saldo aqui.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS estoque_atual  NUMERIC(10,3) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estoque_minimo NUMERIC(10,3);

-- Histórico imutável de movimentações de estoque
CREATE TABLE IF NOT EXISTS estoque_movimentacoes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id   UUID NOT NULL REFERENCES products(id),
  tipo         VARCHAR(10) NOT NULL CHECK (tipo IN ('entrada','saida','ajuste','perda')),
  quantidade   NUMERIC(10,3) NOT NULL,
  saldo_antes  NUMERIC(10,3) NOT NULL,
  saldo_depois NUMERIC(10,3) NOT NULL,
  origem       VARCHAR(20) CHECK (origem IN ('nfe','pedido','ajuste_manual','inventario')),
  origem_id    UUID,
  observacao   TEXT,
  criado_por   INTEGER REFERENCES users(id),
  criado_em    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_estmov_produto ON estoque_movimentacoes(produto_id);
CREATE INDEX IF NOT EXISTS idx_estmov_tipo    ON estoque_movimentacoes(tipo);
CREATE INDEX IF NOT EXISTS idx_estmov_origem  ON estoque_movimentacoes(origem, origem_id);
