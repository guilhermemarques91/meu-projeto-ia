-- Expansão fiscal da tabela customers: campos para emissão de documentos fiscais

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS nome_fantasia    VARCHAR(150),
  ADD COLUMN IF NOT EXISTS papel           VARCHAR(12) NOT NULL DEFAULT 'cliente'
                                             CHECK (papel IN ('cliente','fornecedor','ambos')),
  ADD COLUMN IF NOT EXISTS ie              VARCHAR(20),
  ADD COLUMN IF NOT EXISTS ie_st           VARCHAR(20),
  ADD COLUMN IF NOT EXISTS im              VARCHAR(20),
  ADD COLUMN IF NOT EXISTS suframa         VARCHAR(20),
  ADD COLUMN IF NOT EXISTS regime_tributario SMALLINT DEFAULT 3
                                             CHECK (regime_tributario IN (1,2,3)),
  -- 1=Simples Nacional, 2=Simples Nacional Excesso Sublimite, 3=Regime Normal
  ADD COLUMN IF NOT EXISTS cnae            VARCHAR(10),
  ADD COLUMN IF NOT EXISTS cnae_descricao  VARCHAR(255),
  ADD COLUMN IF NOT EXISTS natureza_juridica VARCHAR(100),
  ADD COLUMN IF NOT EXISTS celular         VARCHAR(20),
  ADD COLUMN IF NOT EXISTS website         VARCHAR(150),
  ADD COLUMN IF NOT EXISTS cep             VARCHAR(9),
  ADD COLUMN IF NOT EXISTS logradouro      VARCHAR(150),
  ADD COLUMN IF NOT EXISTS numero          VARCHAR(20),
  ADD COLUMN IF NOT EXISTS complemento     VARCHAR(60),
  ADD COLUMN IF NOT EXISTS bairro          VARCHAR(80),
  ADD COLUMN IF NOT EXISTS cidade          VARCHAR(80),
  ADD COLUMN IF NOT EXISTS estado          VARCHAR(2),
  ADD COLUMN IF NOT EXISTS codigo_ibge     VARCHAR(10),
  ADD COLUMN IF NOT EXISTS observacoes     TEXT;

CREATE INDEX IF NOT EXISTS idx_customers_papel ON customers(papel);
CREATE INDEX IF NOT EXISTS idx_customers_estado ON customers(estado);
