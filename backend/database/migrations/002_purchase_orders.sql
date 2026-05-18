-- Migração 002: Módulo de Compras

-- Fornecedores
CREATE TABLE IF NOT EXISTS suppliers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome          VARCHAR(150) NOT NULL,
  cnpj          VARCHAR(18) UNIQUE,
  email         VARCHAR(150),
  telefone      VARCHAR(20),
  endereco      TEXT,
  ativo         BOOLEAN NOT NULL DEFAULT true,
  criado_em     TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Pedidos de compra
CREATE TABLE IF NOT EXISTS purchase_orders (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number     VARCHAR(30) NOT NULL UNIQUE,
  supplier_id   UUID NOT NULL REFERENCES suppliers(id),
  status        VARCHAR(20) NOT NULL DEFAULT 'draft'
                  CHECK (status IN ('draft','sent','confirmed','partial','received','cancelled')),
  subtotal      NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax           NUMERIC(12,2) NOT NULL DEFAULT 0,
  shipping_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount  NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_terms VARCHAR(100),
  notes         TEXT,
  created_by    INTEGER REFERENCES users(id),
  sent_at       TIMESTAMP,
  confirmed_at  TIMESTAMP,
  received_at   TIMESTAMP,
  cancelled_at  TIMESTAMP,
  criado_em     TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Itens do pedido de compra
CREATE TABLE IF NOT EXISTS purchase_order_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id   UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  description         VARCHAR(255) NOT NULL,
  quantity            NUMERIC(10,2) NOT NULL CHECK (quantity > 0),
  unit_price          NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  subtotal            NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  received_quantity   NUMERIC(10,2) NOT NULL DEFAULT 0,
  criado_em           TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Recebimentos
CREATE TABLE IF NOT EXISTS purchase_receipts (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id     UUID NOT NULL REFERENCES purchase_orders(id),
  receipt_number        VARCHAR(30) NOT NULL UNIQUE,
  receipt_date          TIMESTAMP NOT NULL DEFAULT NOW(),
  total_received_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  notes                 TEXT,
  received_by           INTEGER REFERENCES users(id),
  criado_em             TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_po_supplier    ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_po_status      ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_poi_po         ON purchase_order_items(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_receipt_po     ON purchase_receipts(purchase_order_id);
