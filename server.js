const express = require('express');
const { Client } = require('pg');

const app = express();
const port = 3000;

// Configuração do cliente PostgreSQL
const client = new Client({
    host: 'localhost',
    user: 'postgres',
    password: 'admin',
    database: 'seu_banco_de_dados', // Substitua pelo nome do seu banco de dados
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
