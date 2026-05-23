-- Migração 007: vincula itens de pedido de compra ao catálogo de produtos
-- Permite rastreabilidade (estoque, relatórios) preservando `description` como
-- texto livre para casos de produto não cadastrado.

ALTER TABLE purchase_order_items
  ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id);

CREATE INDEX IF NOT EXISTS idx_poi_product ON purchase_order_items(product_id);
