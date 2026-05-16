const express = require('express');
require('dotenv').config();
const { Client } = require('pg');

const app = express();
const port = 3000;

// Configuração do cliente PostgreSQL usando variáveis de ambiente
const client = new Client({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: 5432,
});

// Conectar ao banco de dados
client.connect()
    .then(() => {
        console.log('Conexão com o PostgreSQL estabelecida.');
    })
    .catch(err => {
        console.error('Erro ao conectar com o PostgreSQL:', err.stack);
    });

// Rota GET /status-banco
app.get('/status-banco', async (req, res) => {
    try {
        const result = await client.query('SELECT NOW()');
        res.json({ status: 'sucesso', data: result.rows[0] });
    } catch (err) {
        res.status(500).json({ status: 'erro', message: err.message });
    }
});

// Iniciar o servidor
app.listen(port, () => {
    console.log(`Servidor rodando na porta ${port}`);
});
