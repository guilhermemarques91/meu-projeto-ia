-- Migração 003: Produtos, Notas Fiscais de Compra e Forma de Pedido

-- Catálogo de produtos
CREATE TABLE IF NOT EXISTS products (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          VARCHAR(50) UNIQUE,
  ean           VARCHAR(14),
  ncm           VARCHAR(8),
  name          VARCHAR(255) NOT NULL,
  unit          VARCHAR(10)  NOT NULL DEFAULT 'UN',
  unit_price    NUMERIC(12,2) NOT NULL DEFAULT 0,
  supplier_id   UUID REFERENCES suppliers(id),
  ativo         BOOLEAN NOT NULL DEFAULT true,
  criado_em     TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Notas Fiscais de Compra (NF-e)
CREATE TABLE IF NOT EXISTS invoices (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_nf         VARCHAR(20) NOT NULL,
  serie             VARCHAR(5),
  chave_acesso      VARCHAR(44) UNIQUE,
  supplier_id       UUID NOT NULL REFERENCES suppliers(id),
  data_emissao      TIMESTAMP NOT NULL,
  data_entrada      TIMESTAMP NOT NULL DEFAULT NOW(),
  valor_produtos    NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_frete       NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_desconto    NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_ipi         NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_icms        NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_pis         NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_cofins      NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_total       NUMERIC(12,2) NOT NULL DEFAULT 0,
  natureza_operacao VARCHAR(100),
  xml_content       TEXT,
  status            VARCHAR(20) NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending','confirmed','cancelled')),
  purchase_order_id UUID REFERENCES purchase_orders(id),
  created_by        INTEGER REFERENCES users(id),
  criado_em         TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Itens das Notas Fiscais
CREATE TABLE IF NOT EXISTS invoice_items (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id     UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  product_id     UUID REFERENCES products(id),
  code_supplier  VARCHAR(50),
  ean            VARCHAR(14),
  ncm            VARCHAR(8),
  description    VARCHAR(255) NOT NULL,
  unit           VARCHAR(10),
  quantity       NUMERIC(10,4) NOT NULL,
  unit_price     NUMERIC(12,4) NOT NULL,
  total          NUMERIC(12,2) NOT NULL,
  cfop           VARCHAR(4),
  criado_em      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Forma de pedido em purchase_orders
ALTER TABLE purchase_orders
  ADD COLUMN IF NOT EXISTS order_method VARCHAR(30)
    CHECK (order_method IN ('email','whatsapp','phone','seller_visit','supplier_website','marketplace','other'));

-- Índices
CREATE INDEX IF NOT EXISTS idx_products_code      ON products(code);
CREATE INDEX IF NOT EXISTS idx_products_ean       ON products(ean);
CREATE INDEX IF NOT EXISTS idx_invoices_supplier  ON invoices(supplier_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status    ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_inv_items_inv      ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_inv_items_product  ON invoice_items(product_id);
