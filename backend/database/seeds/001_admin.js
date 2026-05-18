const bcrypt = require('bcryptjs');
const pool = require('../../config/database');

async function seed() {
  const senha_hash = await bcrypt.hash('Admin2024@', 12);

  await pool.query(`
    INSERT INTO users (nome, email, senha_hash, perfil)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (email) DO NOTHING
  `, ['Administrador', 'admin@erp.local', senha_hash, 'admin']);

  await pool.query(`
    INSERT INTO categorias (nome, descricao) VALUES
      ('Bebidas', 'Refrigerantes, sucos e água'),
      ('Pratos Principais', 'Refeições principais'),
      ('Sobremesas', 'Doces e sobremesas'),
      ('Entradas', 'Petiscos e entradas')
    ON CONFLICT (nome) DO NOTHING
  `);

  await pool.query(`
    INSERT INTO mesas (numero, capacidade) VALUES
      (1, 4), (2, 4), (3, 6), (4, 6), (5, 2), (6, 2), (7, 8), (8, 8)
    ON CONFLICT (numero) DO NOTHING
  `);

  await pool.query(`
    INSERT INTO suppliers (nome, cnpj, email, telefone, ativo) VALUES
      ('Distribuidora Alfa Ltda',   '11.222.333/0001-44', 'compras@alfa.com.br',    '(11) 98765-1234', true),
      ('Atacado Beta Comércio',     '55.666.777/0001-88', 'vendas@atacadobeta.com', '(21) 97654-5678', true),
      ('Fornecedora Gama S.A.',     '99.000.111/0001-22', 'pedidos@gama.ind.br',    '(31) 96543-9012', true)
    ON CONFLICT (cnpj) DO NOTHING
  `);

  console.log('✓ Seeds aplicados.');
}

module.exports = seed;
