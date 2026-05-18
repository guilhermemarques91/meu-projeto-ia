-- Script para criar usuário padrão no PostgreSQL
-- Execute no psql ou via: psql -U postgres -d erp_db -f create-user.sql

-- ========================================================================
-- CRIAR TABELA DE USUARIOS (se não existir)
-- ========================================================================

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================================================
-- INSERIR USUARIO PADRAO
-- ========================================================================

-- Usuario: admin@erp.com / senha: admin123
-- Senha criptografada com bcrypt (já pré-criptografada)
-- Hash de "admin123": $2b$10$YIjlrPNoS1GkIYvvDDK1/.UJ8R1f.bGQJUvNpCEzR.9lWYOrgvJXy

INSERT INTO users (email, password, name, role)
VALUES (
    'admin@erp.com',
    '$2b$10$YIjlrPNoS1GkIYvvDDK1/.UJ8R1f.bGQJUvNpCEzR.9lWYOrgvJXy',
    'Administrador',
    'admin'
)
ON CONFLICT (email) DO NOTHING;

-- ========================================================================
-- USUARIOS ADICIONAIS (OPCIONAL)
-- ========================================================================

-- Usuario gerente
INSERT INTO users (email, password, name, role)
VALUES (
    'gerente@erp.com',
    '$2b$10$YIjlrPNoS1GkIYvvDDK1/.UJ8R1f.bGQJUvNpCEzR.9lWYOrgvJXy',
    'Gerente',
    'manager'
)
ON CONFLICT (email) DO NOTHING;

-- Usuario operador
INSERT INTO users (email, password, name, role)
VALUES (
    'operador@erp.com',
    '$2b$10$YIjlrPNoS1GkIYvvDDK1/.UJ8R1f.bGQJUvNpCEzR.9lWYOrgvJXy',
    'Operador',
    'user'
)
ON CONFLICT (email) DO NOTHING;

-- ========================================================================
-- VERIFICAR USUARIOS CRIADOS
-- ========================================================================

SELECT id, email, name, role, created_at FROM users;

-- ========================================================================
-- FIM
-- ========================================================================